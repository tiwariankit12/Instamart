import express from 'express';
import {
  getPlatformAnalytics,
  getVendorApprovalQueue,
  approveVendor,
  getDriverApprovalQueue,
  approveDriver,
  getLiveDeliveries,
  manualReassignDriver,
  getDisputes,
  resolveDispute,
  getUsers,
  moderateUserStatus,
} from '../controllers/adminController.js';
import protect from '../middleware/auth.js';
import restrictTo from '../middleware/roleCheck.js';

const router = express.Router();

router.use(protect);
router.use(restrictTo('Admin')); // Guard everything under this routing module for Admins only

router.get('/analytics', getPlatformAnalytics);
router.get('/vendors/queue', getVendorApprovalQueue);
router.put('/vendors/:id/approve', approveVendor);
router.get('/delivery/queue', getDriverApprovalQueue);
router.put('/delivery/:id/approve', approveDriver);
router.get('/deliveries/live', getLiveDeliveries);
router.put('/orders/:id/reassign', manualReassignDriver);
router.get('/disputes', getDisputes);
router.put('/disputes/:id/resolve', resolveDispute);
router.get('/users', getUsers);
router.put('/users/:id/status', moderateUserStatus);

export default router;
