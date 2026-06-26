import express from 'express';
import {
  register,
  verifyOTP,
  login,
  refresh,
  forgotPassword,
  resetPassword,
  logout,
  googleLogin,
  updateProfile,
  addAddress,
  deleteAddress,
  getWishlist,
  addWishlist,
  removeWishlist,
} from '../controllers/authController.js';
import rateLimiter from '../middleware/rateLimiter.js';
import protect from '../middleware/auth.js';

const router = express.Router();

// Apply rate limits specifically on authentication/brute-force sensitive endpoints
const authRateLimit = rateLimiter({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 10, // 10 attempts
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

router.post('/register', authRateLimit, register);
router.post('/verify-otp', verifyOTP);
router.post('/login', authRateLimit, login);
router.post('/refresh', refresh);
router.post('/forgot-password', authRateLimit, forgotPassword);
router.post('/reset-password/:token', authRateLimit, resetPassword);
router.post('/logout', logout);
router.post('/google', googleLogin);

// Profile and wishlist routes under user authentication
router.put('/profile', protect, updateProfile);
router.put('/profile/address', protect, addAddress);
router.delete('/profile/address/:id', protect, deleteAddress);
router.get('/profile/wishlist', protect, getWishlist);
router.post('/profile/wishlist', protect, addWishlist);
router.delete('/profile/wishlist/:id', protect, removeWishlist);

export default router;
