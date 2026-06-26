import asyncHandler from 'express-async-handler';
import VendorProfile from '../models/VendorProfile.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { NotFoundError, BadRequestError } from '../utils/customErrors.js';
import { getImageUrl } from '../config/cloudinary.js';

// @desc    Get vendor store profile details
// @route   GET /api/vendor/profile
// @access  Private (Vendor Only)
export const getVendorProfile = asyncHandler(async (req, res, next) => {
  const profile = await VendorProfile.findOne({ userId: req.user._id })
    .populate('userId', 'name email phone profilePhoto');

  if (!profile) {
    return next(new NotFoundError('Vendor profile not found.'));
  }

  res.status(200).json({
    success: true,
    profile,
  });
});

// @desc    Update vendor store customizations
// @route   PUT /api/vendor/profile
// @access  Private (Vendor Only)
export const updateVendorProfile = asyncHandler(async (req, res, next) => {
  const profile = await VendorProfile.findOne({ userId: req.user._id });

  if (!profile) {
    return next(new NotFoundError('Vendor profile not found.'));
  }

  // Handle uploaded logo or banner
  if (req.files) {
    if (req.files.logo && req.files.logo[0]) {
      profile.logo = getImageUrl(req, req.files.logo[0]);
    }
    if (req.files.banner && req.files.banner[0]) {
      profile.banner = getImageUrl(req, req.files.banner[0]);
    }
  }

  const allowedFields = ['storeName', 'description', 'policies'];
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      if (field === 'policies') {
        try {
          const pol = typeof req.body.policies === 'string' ? JSON.parse(req.body.policies) : req.body.policies;
          profile.policies = { ...profile.policies, ...pol };
        } catch (e) {
          // fallback string assignment
          profile.policies.return = req.body.policies;
        }
      } else {
        profile[field] = req.body[field];
      }
    }
  });

  await profile.save();

  res.status(200).json({
    success: true,
    message: 'Store profile updated successfully.',
    profile,
  });
});

// @desc    Get vendor-specific sub-orders
// @route   GET /api/vendor/orders
// @access  Private (Vendor Only)
export const getVendorOrders = asyncHandler(async (req, res, next) => {
  const { status } = req.query;
  const query = { vendorId: req.user._id };

  if (status) {
    query.orderStatus = status;
  }

  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .populate('customerId', 'name email phone');

  res.status(200).json({
    success: true,
    orders,
  });
});

// @desc    Get vendor analytics data
// @route   GET /api/vendor/analytics
// @access  Private (Vendor Only)
export const getVendorAnalytics = asyncHandler(async (req, res, next) => {
  const vendorId = req.user._id;

  const profile = await VendorProfile.findOne({ userId: vendorId });
  if (!profile) {
    return next(new NotFoundError('Vendor profile not found.'));
  }

  // Fetch all completed sales orders
  const orders = await Order.find({
    vendorId,
    paymentStatus: 'paid',
  });

  const totalRevenue = orders.reduce((acc, order) => acc + order.totals.subtotal, 0);
  const totalUnits = orders.reduce((acc, order) => {
    return acc + order.items.reduce((sum, item) => sum + item.quantity, 0);
  }, 0);

  // Group revenue by date for charts
  const revenueByDate = {};
  orders.forEach((order) => {
    const dateStr = order.createdAt.toISOString().split('T')[0]; // YYYY-MM-DD
    revenueByDate[dateStr] = (revenueByDate[dateStr] || 0) + order.totals.subtotal;
  });

  const salesChart = Object.keys(revenueByDate).map((date) => ({
    date,
    revenue: revenueByDate[date],
  })).sort((a, b) => a.date.localeCompare(b.date));

  // Top products
  const productCount = {};
  orders.forEach((order) => {
    order.items.forEach((item) => {
      productCount[item.title] = (productCount[item.title] || 0) + item.quantity;
    });
  });

  const topProducts = Object.keys(productCount)
    .map((name) => ({ name, units: productCount[name] }))
    .sort((a, b) => b.units - a.units)
    .slice(0, 5);

  res.status(200).json({
    success: true,
    analytics: {
      totalRevenue,
      totalUnits,
      rating: profile.rating,
      payoutBalance: profile.payoutBalance,
      salesChart,
      topProducts,
    },
  });
});

// @desc    Request simulated payout
// @route   POST /api/vendor/payouts
// @access  Private (Vendor Only)
export const requestPayout = asyncHandler(async (req, res, next) => {
  const profile = await VendorProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return next(new NotFoundError('Vendor profile not found.'));
  }

  const amt = profile.payoutBalance;
  if (amt <= 0) {
    return next(new BadRequestError('Your payout balance is ₹0.00. No funds to remit.'));
  }

  // Simulate payout logic
  profile.payoutBalance = 0;
  await profile.save();

  res.status(200).json({
    success: true,
    message: `Payout request for ₹${amt.toFixed(2)} processed. Statement generated.`,
    payoutAmount: amt,
    statement: {
      payoutId: `pay_${crypto.randomBytes(8).toString('hex')}`,
      amount: amt,
      status: 'Processed',
      timestamp: new Date(),
      bankDetails: profile.bankDetails,
    },
  });
});
