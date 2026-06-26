import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import Product from '../models/Product.js';
import { BadRequestError, NotFoundError } from '../utils/customErrors.js';

// @desc    Get user cart
// @route   GET /api/cart
// @access  Private
export const getCart = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id).populate({
    path: 'cart.productId',
    select: 'title price discountPrice images stockQuantity variants slug vendorId',
  });

  // Verify stock levels and clean cart if items were deleted
  let cartUpdated = false;
  const verifiedCart = [];

  for (const item of user.cart) {
    if (!item.productId) {
      cartUpdated = true;
      continue; // Skip if product no longer exists
    }

    const product = item.productId;
    let availableStock = product.stockQuantity;

    // Check specific variant stock if variant is set
    if (item.variant && item.variant.size) {
      const match = product.variants.find(
        (v) => v.size === item.variant.size && (!item.variant.color || v.color === item.variant.color)
      );
      if (match) {
        availableStock = match.stock;
      }
    }

    let qty = item.quantity;
    if (qty > availableStock) {
      qty = availableStock;
      item.quantity = availableStock;
      cartUpdated = true;
    }

    if (qty > 0) {
      verifiedCart.push(item);
    } else {
      cartUpdated = true;
    }
  }

  if (cartUpdated) {
    user.cart = verifiedCart;
    await user.save();
  }

  res.status(200).json({
    success: true,
    cart: user.cart,
  });
});

// @desc    Add item to cart or update quantity
// @route   POST /api/cart
// @access  Private
export const addToCart = asyncHandler(async (req, res, next) => {
  const { productId, quantity, variant } = req.body;

  if (!productId) {
    return next(new BadRequestError('Please provide productId.'));
  }

  const product = await Product.findById(productId);
  if (!product || !product.isPublished) {
    return next(new NotFoundError('Product not found or unavailable.'));
  }

  const user = await User.findById(req.user._id);

  // Check if item already exists with matching variant
  const existingItemIndex = user.cart.findIndex(
    (item) =>
      item.productId.toString() === productId &&
      (!variant ||
        (item.variant &&
          item.variant.size === variant.size &&
          item.variant.color === variant.color))
  );

  const reqQty = Number(quantity) || 1;

  if (existingItemIndex > -1) {
    user.cart[existingItemIndex].quantity += reqQty;
  } else {
    user.cart.push({
      productId,
      quantity: reqQty,
      variant,
    });
  }

  await user.save();

  // Return refreshed populated cart
  const updatedUser = await User.findById(req.user._id).populate({
    path: 'cart.productId',
    select: 'title price discountPrice images stockQuantity variants slug vendorId',
  });

  res.status(200).json({
    success: true,
    message: 'Cart updated successfully.',
    cart: updatedUser.cart,
  });
});

// @desc    Sync guest cart on login
// @route   POST /api/cart/sync
// @access  Private
export const syncCart = asyncHandler(async (req, res, next) => {
  const { guestCart } = req.body;

  if (!guestCart || !Array.isArray(guestCart)) {
    return next(new BadRequestError('Please provide a valid guestCart array.'));
  }

  const user = await User.findById(req.user._id);

  for (const guestItem of guestCart) {
    const existingIndex = user.cart.findIndex(
      (item) =>
        item.productId.toString() === guestItem.productId &&
        (!guestItem.variant ||
          (item.variant &&
            item.variant.size === guestItem.variant.size &&
            item.variant.color === guestItem.variant.color))
    );

    if (existingIndex > -1) {
      // Keep maximum or add? Usually we take the guest cart quantity as overriding, or merge. Let's merge.
      user.cart[existingIndex].quantity = guestItem.quantity;
    } else {
      user.cart.push({
        productId: guestItem.productId,
        quantity: guestItem.quantity,
        variant: guestItem.variant,
      });
    }
  }

  await user.save();

  const updatedUser = await User.findById(req.user._id).populate({
    path: 'cart.productId',
    select: 'title price discountPrice images stockQuantity variants slug vendorId',
  });

  res.status(200).json({
    success: true,
    message: 'Cart synchronized successfully.',
    cart: updatedUser.cart,
  });
});

// @desc    Remove item from cart
// @route   DELETE /api/cart/:productId
// @access  Private
export const removeFromCart = asyncHandler(async (req, res, next) => {
  const { productId } = req.params;
  const { variant } = req.query; // optional variant filter for multi-variant items

  const user = await User.findById(req.user._id);

  user.cart = user.cart.filter((item) => {
    const matchId = item.productId.toString() === productId;
    if (matchId && variant) {
      // If specific variant filter is provided, only remove that variant
      try {
        const parsedVar = JSON.parse(variant);
        return !(item.variant && item.variant.size === parsedVar.size && item.variant.color === parsedVar.color);
      } catch (e) {
        // Fallback: delete all matching product IDs
        return false;
      }
    }
    return !matchId;
  });

  await user.save();

  const updatedUser = await User.findById(req.user._id).populate({
    path: 'cart.productId',
    select: 'title price discountPrice images stockQuantity variants slug vendorId',
  });

  res.status(200).json({
    success: true,
    message: 'Item removed from cart.',
    cart: updatedUser.cart,
  });
});

// @desc    Clear entire cart
// @route   DELETE /api/cart
// @access  Private
export const clearCart = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  user.cart = [];
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Cart cleared.',
    cart: [],
  });
});
