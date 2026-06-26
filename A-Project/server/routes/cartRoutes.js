import express from 'express';
import {
  getCart,
  addToCart,
  syncCart,
  removeFromCart,
  clearCart,
} from '../controllers/cartController.js';
import protect from '../middleware/auth.js';

const router = express.Router();

router.use(protect); // All cart routes require active login session

router.get('/', getCart);
router.post('/', addToCart);
router.post('/sync', syncCart);
router.delete('/:productId', removeFromCart);
router.delete('/', clearCart);

export default router;
