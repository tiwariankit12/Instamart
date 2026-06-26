import asyncHandler from 'express-async-handler';
import Product from '../models/Product.js';
import VendorProfile from '../models/VendorProfile.js';
import User from '../models/User.js';
import redisClient from '../config/redis.js';
import { getImageUrl } from '../config/cloudinary.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/customErrors.js';

// Helper to invalidate product caches
const invalidateProductCache = async (slug, vendorId) => {
  try {
    // Delete individual product cache
    if (slug) {
      await redisClient.del(`products:detail:${slug}`);
    }
    // Delete list caches (simplified by wiping or deleting main lists)
    // In production we would delete specific patterns, for this we'll clear popular queries or wipe cache keys
    const keys = ['products:homepage', 'products:categories'];
    for (const key of keys) {
      await redisClient.del(key);
    }
  } catch (err) {
    // Suppress caching errors to avoid API failures
  }
};

// @desc    Get all products (with search, filtering, sorting, pagination & caching)
// @route   GET /api/products
// @access  Public
export const getProducts = asyncHandler(async (req, res, next) => {
  const {
    page = 1,
    limit = 12,
    search,
    category,
    subcategory,
    brand,
    minPrice,
    maxPrice,
    rating,
    vendorId,
    sort,
  } = req.query;

  // Build cache key based on query parameters
  const cacheKey = `products:query:${JSON.stringify(req.query)}`;

  try {
    const cachedData = await redisClient.get(cacheKey);
    if (cachedData) {
      return res.status(200).json(JSON.parse(cachedData));
    }
  } catch (err) {
    // Ignore cache error, fallback to DB query
  }

  // Build query
  const query = { isPublished: true };

  if (search) {
    query.$text = { $search: search };
  }
  if (category) {
    query.category = category;
  }
  if (subcategory) {
    query.subcategory = subcategory;
  }
  if (brand) {
    query.brand = brand;
  }
  if (vendorId) {
    query.vendorId = vendorId;
  }

  // Price range filter
  if (minPrice || maxPrice) {
    query.price = {};
    if (minPrice) query.price.$gte = Number(minPrice);
    if (maxPrice) query.price.$lte = Number(maxPrice);
  }

  // Rating filter
  if (rating) {
    query.rating = { $gte: Number(rating) };
  }

  // Build sort options
  let sortOption = { createdAt: -1 }; // Default newest
  if (sort === 'priceAsc') sortOption = { price: 1 };
  if (sort === 'priceDesc') sortOption = { price: -1 };
  if (sort === 'rating') sortOption = { rating: -1 };
  if (sort === 'popularity') sortOption = { ratingCount: -1 };

  // Pagination parameters
  const pageNum = parseInt(page, 10);
  const limitNum = parseInt(limit, 10);
  const skip = (pageNum - 1) * limitNum;

  // Query Database
  const products = await Product.find(query)
    .sort(sortOption)
    .skip(skip)
    .limit(limitNum)
    .populate({ path: 'vendorId', select: 'name email profilePhoto' });

  const total = await Product.countDocuments(query);

  const responseBody = {
    success: true,
    count: products.length,
    total,
    pages: Math.ceil(total / limitNum),
    currentPage: pageNum,
    products,
  };

  // Cache results for 60 seconds (Short TTL)
  try {
    await redisClient.set(cacheKey, JSON.stringify(responseBody), 'EX', 60);
  } catch (err) {
    // Suppress caching errors
  }

  res.status(200).json(responseBody);
});

// @desc    Get individual product by slug
// @route   GET /api/products/:slug
// @access  Public
export const getProductBySlug = asyncHandler(async (req, res, next) => {
  const { slug } = req.params;
  const cacheKey = `products:detail:${slug}`;

  try {
    const cachedProduct = await redisClient.get(cacheKey);
    if (cachedProduct) {
      return res.status(200).json(JSON.parse(cachedProduct));
    }
  } catch (err) {
    // Ignore cache error
  }

  const product = await Product.findOne({ slug, isPublished: true })
    .populate({ path: 'vendorId', select: 'name email profilePhoto' });

  if (!product) {
    return next(new NotFoundError('Product not found.'));
  }

  // Fetch Vendor Profile metadata
  const vendorProfile = await VendorProfile.findOne({ userId: product.vendorId._id })
    .select('storeName description logo banner rating');

  const responseBody = {
    success: true,
    product,
    vendorProfile,
  };

  try {
    await redisClient.set(cacheKey, JSON.stringify(responseBody), 'EX', 60);
  } catch (err) {
    // Suppress caching errors
  }

  res.status(200).json(responseBody);
});

// @desc    Create a product
// @route   POST /api/products
// @access  Private (Vendor / Admin)
export const createProduct = asyncHandler(async (req, res, next) => {
  const { title, description, brand, category, subcategory, price, discountPrice, stockQuantity, variants } = req.body;

  if (!title || !price || !category || !subcategory || stockQuantity === undefined) {
    return next(new BadRequestError('Please provide title, category, subcategory, price, and stockQuantity.'));
  }

  // Handle uploaded images
  let images = [];
  if (req.files && req.files.length > 0) {
    images = req.files.map(file => getImageUrl(req, file));
  } else if (req.body.images) {
    images = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
  } else {
    // Default placeholder
    images = ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=600'];
  }

  // Parse variants if they arrive as JSON string
  let parsedVariants = variants;
  if (typeof variants === 'string') {
    try {
      parsedVariants = JSON.parse(variants);
    } catch (e) {
      return next(new BadRequestError('Invalid format for variants array.'));
    }
  }

  const product = await Product.create({
    title,
    description: description || title,
    brand: brand || 'Generic',
    images,
    category,
    subcategory,
    price: Number(price),
    discountPrice: discountPrice ? Number(discountPrice) : undefined,
    stockQuantity: Number(stockQuantity),
    variants: parsedVariants,
    vendorId: req.user._id,
  });

  await invalidateProductCache(null, req.user._id);

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product,
  });
});

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Private (Vendor / Admin)
export const updateProduct = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const product = await Product.findById(id);

  if (!product) {
    return next(new NotFoundError('Product not found.'));
  }

  // Authorization check: Must be owner or admin
  if (product.vendorId.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
    return next(new ForbiddenError('You are not authorized to update this product.'));
  }

  // Handle updates
  const fieldsToUpdate = [
    'title', 'description', 'brand', 'category', 'subcategory',
    'price', 'discountPrice', 'stockQuantity', 'isPublished'
  ];

  fieldsToUpdate.forEach((field) => {
    if (req.body[field] !== undefined) {
      product[field] = req.body[field];
    }
  });

  if (req.body.variants) {
    try {
      product.variants = typeof req.body.variants === 'string' 
        ? JSON.parse(req.body.variants) 
        : req.body.variants;
    } catch (e) {
      return next(new BadRequestError('Invalid format for variants array.'));
    }
  }

  // Append new images if uploaded
  if (req.files && req.files.length > 0) {
    const newImages = req.files.map(file => getImageUrl(req, file));
    product.images = [...product.images, ...newImages];
  } else if (req.body.images) {
    product.images = Array.isArray(req.body.images) ? req.body.images : [req.body.images];
  }

  // Recalculate slug if title changes
  if (req.body.title) {
    product.slug = undefined; // Trigger pre-validation middleware hook
  }

  await product.save();
  await invalidateProductCache(product.slug, product.vendorId);

  res.status(200).json({
    success: true,
    message: 'Product updated successfully.',
    product,
  });
});

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Private (Vendor / Admin)
export const deleteProduct = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const product = await Product.findById(id);

  if (!product) {
    return next(new NotFoundError('Product not found.'));
  }

  if (product.vendorId.toString() !== req.user._id.toString() && req.user.role !== 'Admin') {
    return next(new ForbiddenError('You are not authorized to delete this product.'));
  }

  const slug = product.slug;
  const vendorId = product.vendorId;

  await Product.findByIdAndDelete(id);
  await invalidateProductCache(slug, vendorId);

  res.status(200).json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

// @desc    Bulk product import via CSV
// @route   POST /api/products/bulk
// @access  Private (Vendor Only)
export const bulkImportProducts = asyncHandler(async (req, res, next) => {
  const { products } = req.body; // Expects array of product objects

  if (!products || !Array.isArray(products) || products.length === 0) {
    return next(new BadRequestError('Please provide an array of products for bulk import.'));
  }

  const vendorId = req.user._id;

  const preparedProducts = products.map((prod) => ({
    ...prod,
    vendorId,
    // Add default placeholders for missing visual fields
    images: prod.images || ['https://images.unsplash.com/photo-1542291026-7eec264c27ff?q=80&w=600'],
  }));

  const inserted = await Product.insertMany(preparedProducts);
  await invalidateProductCache(null, vendorId);

  res.status(201).json({
    success: true,
    message: `Successfully imported ${inserted.length} products.`,
    count: inserted.length,
  });
});
