import crypto from 'crypto';
import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import VendorProfile from '../models/VendorProfile.js';
import DeliveryPartnerProfile from '../models/DeliveryPartnerProfile.js';
import { sendVerificationOTP, sendPasswordReset } from '../services/emailService.js';
import { sendTokenResponse } from '../utils/jwt.js';
import { BadRequestError, NotFoundError, UnauthorizedError, ConflictError } from '../utils/customErrors.js';
import jwt from 'jsonwebtoken';

// @desc    Register a new user (Customer, Vendor, or DeliveryPartner)
// @route   POST /api/auth/register
// @access  Public
export const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, role, phone, vendorDetails, deliveryDetails } = req.body;

  // Validate request
  if (!name || !email || !password) {
    return next(new BadRequestError('Please provide name, email, and password.'));
  }

  // Check if user already exists
  const userExists = await User.findOne({ email });
  if (userExists) {
    return next(new ConflictError('User already exists with this email.'));
  }

  // Create OTP
  const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6 digit OTP
  const otpExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 mins

  // Create base user
  const user = await User.create({
    name,
    email,
    password,
    role: role || 'Customer',
    phone,
    emailVerificationToken: otp,
    emailVerificationExpires: otpExpires,
  });

  // Handle role-specific profiles
  if (role === 'Vendor') {
    if (!vendorDetails || !vendorDetails.storeName || !vendorDetails.gstIn || !vendorDetails.bankDetails) {
      // Cleanup created user
      await User.findByIdAndDelete(user._id);
      return next(new BadRequestError('Vendor registration requires storeName, gstIn, and bankDetails.'));
    }
    await VendorProfile.create({
      userId: user._id,
      storeName: vendorDetails.storeName,
      description: vendorDetails.description,
      gstIn: vendorDetails.gstIn,
      bankDetails: vendorDetails.bankDetails,
    });
  } else if (role === 'DeliveryPartner') {
    if (!deliveryDetails || !deliveryDetails.vehicleType || !deliveryDetails.vehicleNumber || !deliveryDetails.drivingLicenseUrl) {
      await User.findByIdAndDelete(user._id);
      return next(new BadRequestError('Delivery partner registration requires vehicleType, vehicleNumber, and drivingLicenseUrl.'));
    }
    await DeliveryPartnerProfile.create({
      userId: user._id,
      vehicleType: deliveryDetails.vehicleType,
      vehicleNumber: deliveryDetails.vehicleNumber,
      drivingLicenseUrl: deliveryDetails.drivingLicenseUrl,
    });
  }

  // Send OTP email
  try {
    await sendVerificationOTP(user.email, otp);
  } catch (err) {
    // Log error, don't block registration
  }

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please check your email for the verification OTP.',
    email: user.email,
  });
});

// @desc    Verify email using OTP
// @route   POST /api/auth/verify-otp
// @access  Public
export const verifyOTP = asyncHandler(async (req, res, next) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    return next(new BadRequestError('Please provide email and verification OTP code.'));
  }

  const user = await User.findOne({
    email,
    emailVerificationToken: otp,
    emailVerificationExpires: { $gt: Date.now() },
  });

  if (!user) {
    return next(new BadRequestError('Invalid or expired verification OTP code.'));
  }

  // Mark as verified
  user.isVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();

  // Send response with tokens
  sendTokenResponse(user, 200, res);
});

// @desc    Log in user
// @route   POST /api/auth/login
// @access  Public
export const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new BadRequestError('Please enter email and password.'));
  }

  const user = await User.findOne({ email });
  if (!user) {
    return next(new UnauthorizedError('Invalid credentials.'));
  }

  // Check suspended
  if (user.status === 'Suspended') {
    return next(new UnauthorizedError('Your account has been suspended. Please contact support.'));
  }

  // Match password
  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    return next(new UnauthorizedError('Invalid credentials.'));
  }

  // Verify email verification state
  if (!user.isVerified) {
    // Regenerate and send new OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    user.emailVerificationToken = otp;
    user.emailVerificationExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    try {
      await sendVerificationOTP(user.email, otp);
    } catch (e) {}

    return res.status(403).json({
      success: false,
      message: 'Account not verified. A verification OTP has been sent to your email.',
      isVerified: false,
      email: user.email,
    });
  }

  sendTokenResponse(user, 200, res);
});

// @desc    Refresh access token
// @route   POST /api/auth/refresh
// @access  Public
export const refresh = asyncHandler(async (req, res, next) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return next(new UnauthorizedError('No refresh token provided.'));
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user || user.status === 'Suspended') {
      return next(new UnauthorizedError('Invalid session.'));
    }

    const accessToken = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    res.status(200).json({
      success: true,
      token: accessToken,
    });
  } catch (error) {
    return next(new UnauthorizedError('Expired or invalid refresh token.'));
  }
});

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res, next) => {
  const { email } = req.body;

  const user = await User.findOne({ email });
  if (!user) {
    return next(new NotFoundError('No user found with that email.'));
  }

  // Generate reset token
  const resetToken = crypto.randomBytes(20).toString('hex');
  user.resetPasswordToken = resetToken;
  user.resetPasswordExpires = Date.now() + 60 * 60 * 1000; // 1 hour
  await user.save();

  try {
    await sendPasswordReset(user.email, resetToken);
    res.status(200).json({
      success: true,
      message: 'Password reset link sent to your email.',
    });
  } catch (err) {
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();
    return next(new AppError('Email could not be sent', 500));
  }
});

// @desc    Reset password
// @route   POST /api/auth/reset-password/:token
// @access  Public
export const resetPassword = asyncHandler(async (req, res, next) => {
  const { token } = req.params;
  const { password } = req.body;

  if (!password) {
    return next(new BadRequestError('Please provide a new password.'));
  }

  const user = await User.findOne({
    resetPasswordToken: token,
    resetPasswordExpires: { $gt: Date.now() },
  });

  if (!user) {
    return next(new BadRequestError('Invalid or expired reset token.'));
  }

  // Update password (pre-save hook hashes it)
  user.password = password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password reset successful. You can now log in.',
  });
});

// @desc    Log out user / Clear cookie
// @route   POST /api/auth/logout
// @access  Public
export const logout = asyncHandler(async (req, res, next) => {
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

// @desc    Google OAuth / Simulated login
// @route   POST /api/auth/google
// @access  Public
export const googleLogin = asyncHandler(async (req, res, next) => {
  const { tokenId, email, name, profilePhoto } = req.body;

  if (!email) {
    return next(new BadRequestError('Please provide a Google email.'));
  }

  let user = await User.findOne({ email });

  if (!user) {
    // Auto-create customer
    user = await User.create({
      name: name || email.split('@')[0],
      email,
      password: crypto.randomBytes(16).toString('hex'), // Random password since OAuth
      isVerified: true, // Google accounts are verified
      profilePhoto: profilePhoto || '',
      role: 'Customer',
    });
  }

  if (user.status === 'Suspended') {
    return next(new UnauthorizedError('Your account has been suspended.'));
  }

  sendTokenResponse(user, 200, res);
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
export const updateProfile = asyncHandler(async (req, res, next) => {
  const { name, phone } = req.body;
  const user = await User.findById(req.user._id);

  if (name) user.name = name;
  if (phone) user.phone = phone;

  await user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      profilePhoto: user.profilePhoto,
      phone: user.phone,
      savedAddresses: user.savedAddresses,
    },
  });
});

// @desc    Add shipping address
// @route   PUT /api/auth/profile/address
// @access  Private
export const addAddress = asyncHandler(async (req, res, next) => {
  const { address } = req.body;

  if (!address) {
    return next(new BadRequestError('Please provide address details.'));
  }

  const user = await User.findById(req.user._id);
  user.savedAddresses.push(address);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Address added.',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      profilePhoto: user.profilePhoto,
      phone: user.phone,
      savedAddresses: user.savedAddresses,
    },
  });
});

// @desc    Delete shipping address
// @route   DELETE /api/auth/profile/address/:id
// @access  Private
export const deleteAddress = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  user.savedAddresses = user.savedAddresses.filter(a => a._id.toString() !== req.params.id);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Address deleted.',
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      isVerified: user.isVerified,
      profilePhoto: user.profilePhoto,
      phone: user.phone,
      savedAddresses: user.savedAddresses,
    },
  });
});

// @desc    Get wishlist items
// @route   GET /api/auth/profile/wishlist
// @access  Private
export const getWishlist = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id).populate('wishlist');
  res.status(200).json({
    success: true,
    wishlist: user.wishlist,
  });
});

// @desc    Remove item from wishlist
// @route   DELETE /api/auth/profile/wishlist/:id
// @access  Private
export const removeWishlist = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  user.wishlist = user.wishlist.filter(p => p.toString() !== req.params.id);
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Wishlist item removed.',
  });
});

// @desc    Add item to wishlist
// @route   POST /api/auth/profile/wishlist
// @access  Private
export const addWishlist = asyncHandler(async (req, res, next) => {
  const { productId } = req.body;
  const user = await User.findById(req.user._id);

  if (!user.wishlist.includes(productId)) {
    user.wishlist.push(productId);
    await user.save();
  }

  res.status(200).json({
    success: true,
    message: 'Wishlist item added.',
  });
});

