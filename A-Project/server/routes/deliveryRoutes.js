import express from 'express';
import {
  toggleAvailability,
  updateCoordinates,
  respondAssignment,
  getEarningsSummary,
} from '../controllers/deliveryController.js';
import protect from '../middleware/auth.js';
import restrictTo from '../middleware/roleCheck.js';

const router = express.Router();

router.use(protect);
router.use(restrictTo('DeliveryPartner')); // Enforce Delivery Partner role for all routing here

router.put('/availability', toggleAvailability);
router.put('/coordinates', updateCoordinates);
router.post('/respond-assignment', respondAssignment);
router.get('/earnings', getEarningsSummary);

export default router;
