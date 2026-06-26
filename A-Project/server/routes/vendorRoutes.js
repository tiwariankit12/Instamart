import express from 'express';
import {
  getVendorProfile,
  updateVendorProfile,
  getVendorOrders,
  getVendorAnalytics,
  requestPayout,
} from '../controllers/vendorController.js';
import protect from '../middleware/auth.js';
import restrictTo from '../middleware/roleCheck.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

router.use(protect);
router.use(restrictTo('Vendor'));

router.get('/profile', getVendorProfile);
router.put(
  '/profile',
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
  ]),
  updateVendorProfile
);
router.get('/orders', getVendorOrders);
router.get('/analytics', getVendorAnalytics);
router.post('/payouts', requestPayout);

export default router;
