import express from 'express';
import {
  getProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  bulkImportProducts,
} from '../controllers/productController.js';
import protect from '../middleware/auth.js';
import restrictTo from '../middleware/roleCheck.js';
import { upload } from '../config/cloudinary.js';

const router = express.Router();

router.get('/', getProducts);
router.get('/:slug', getProductBySlug);

// Protected routes (Vendor/Admin Only)
router.post(
  '/',
  protect,
  restrictTo('Vendor', 'Admin'),
  upload.array('images', 5),
  createProduct
);
router.put(
  '/:id',
  protect,
  restrictTo('Vendor', 'Admin'),
  upload.array('images', 5),
  updateProduct
);
router.delete('/:id', protect, restrictTo('Vendor', 'Admin'), deleteProduct);
router.post('/bulk', protect, restrictTo('Vendor'), bulkImportProducts);

export default router;
