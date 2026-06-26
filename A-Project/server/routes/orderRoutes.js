import express from 'express';
import {
  checkout,
  verifyPayment,
  razorpayWebhook,
  getMyOrders,
  getOrderById,
  updateOrderStatus,
  requestReturn,
} from '../controllers/orderController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

// Public Webhook endpoint
router.post('/webhook', razorpayWebhook);

// Protected routes (Require JWT login sessions)
router.post('/checkout', protect, checkout);
router.post('/verify-payment', protect, verifyPayment);
router.get('/my-orders', protect, getMyOrders);
router.get('/:id', protect, getOrderById);
router.put('/:id/status', protect, updateOrderStatus);
router.post('/:id/return', protect, requestReturn);

export default router;
