import express from 'express';
import {
  getProductReviews,
  createProductReview,
  voteReview,
  reportReview,
} from '../controllers/reviewController.js';
import protect from '../middleware/auth.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

router.get('/:productId', getProductReviews);

// Protected routes (Login required)
router.post('/', protect, upload.array('photos', 3), createProductReview);
router.post('/:id/vote', protect, voteReview);
router.post('/:id/report', protect, reportReview);

export default router;
