import asyncHandler from 'express-async-handler';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { BadRequestError, NotFoundError } from '../utils/customErrors.js';
import { getImageUrl } from '../config/cloudinary.js';

// @desc    Get reviews for a product
// @route   GET /api/reviews/:productId
// @access  Public
export const getProductReviews = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;

  const reviews = await Review.find({ productId, reported: false })
    .sort({ createdAt: -1 })
    .populate('customerId', 'name profilePhoto');

  res.status(200).json({
    success: true,
    reviews,
  });
});

// @desc    Create a product review
// @route   POST /api/reviews
// @access  Private (Customer Only)
export const createProductReview = asyncHandler(async (req, res, next) => {
  const { productId, rating, comment } = req.body;

  if (!productId || !rating || !comment) {
    return next(new BadRequestError('Please provide productId, rating, and comment.'));
  }

  // Check if customer already reviewed this product
  const existingReview = await Review.findOne({ productId, customerId: req.user._id });
  if (existingReview) {
    return next(new BadRequestError('You have already submitted a review for this product.'));
  }

  // Verify if purchase is verified
  // Search for delivered orders containing this product under customerId
  const deliveredOrder = await Order.findOne({
    customerId: req.user._id,
    orderStatus: 'Delivered',
    'items.productId': productId,
  });

  const isVerifiedPurchase = !!deliveredOrder;

  // Handle photos uploads
  let photos = [];
  if (req.files) {
    photos = req.files.map(file => getImageUrl(req, file));
  }

  const review = await Review.create({
    productId,
    customerId: req.user._id,
    rating: Number(rating),
    comment,
    photos,
    isVerifiedPurchase,
  });

  // Recalculate Product average rating
  const productReviews = await Review.find({ productId });
  const avgRating = productReviews.reduce((sum, rev) => sum + rev.rating, 0) / productReviews.length;

  await Product.findByIdAndUpdate(productId, {
    rating: Math.round(avgRating * 10) / 10,
    ratingCount: productReviews.length,
  });

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully.',
    review,
  });
});

// @desc    Vote helpful / unhelpful on review
// @route   POST /api/reviews/:id/vote
// @access  Private
export const voteReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { voteType } = req.body; // voteType: 'helpful' | 'unhelpful'

  if (!['helpful', 'unhelpful'].includes(voteType)) {
    return next(new BadRequestError('Invalid vote type. Use helpful or unhelpful.'));
  }

  const incField = voteType === 'helpful' ? 'helpfulVotes' : 'unhelpfulVotes';

  const review = await Review.findByIdAndUpdate(
    id,
    { $inc: { [incField]: 1 } },
    { new: true }
  );

  if (!review) {
    return next(new NotFoundError('Review not found.'));
  }

  res.status(200).json({
    success: true,
    review,
  });
});

// @desc    Report review for moderation
// @route   POST /api/reviews/:id/report
// @access  Private
export const reportReview = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const review = await Review.findByIdAndUpdate(id, { reported: true }, { new: true });

  if (!review) {
    return next(new NotFoundError('Review not found.'));
  }

  res.status(200).json({
    success: true,
    message: 'Review has been flagged and sent for moderation.',
  });
});
