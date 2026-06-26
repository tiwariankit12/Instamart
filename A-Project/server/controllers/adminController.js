import asyncHandler from 'express-async-handler';
import User from '../models/User.js';
import VendorProfile from '../models/VendorProfile.js';
import DeliveryPartnerProfile from '../models/DeliveryPartnerProfile.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { assignNearestDriver } from '../services/assignmentService.js';
import { NotFoundError, BadRequestError } from '../utils/customErrors.js';

// @desc    Get platform-wide dashboard analytics
// @route   GET /api/admin/analytics
// @access  Private (Admin Only)
export const getPlatformAnalytics = asyncHandler(async (req, res, next) => {
  const totalRevenueData = await Order.aggregate([
    { $match: { paymentStatus: 'paid' } },
    { $group: { _id: null, total: { $sum: '$totals.total' } } },
  ]);
  const totalRevenue = totalRevenueData[0] ? totalRevenueData[0].total : 0;

  const totalOrders = await Order.countDocuments();
  const activeCustomers = await User.countDocuments({ role: 'Customer', status: 'Active' });
  const activeVendors = await VendorProfile.countDocuments({ isApproved: true });
  const activeDrivers = await DeliveryPartnerProfile.countDocuments({ isApproved: true });

  // Group monthly revenue for charts
  const revenueChart = await Order.aggregate([
    { $match: { paymentStatus: 'paid' } },
    {
      $group: {
        _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
        revenue: { $sum: '$totals.total' },
        orders: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  res.status(200).json({
    success: true,
    analytics: {
      totalRevenue,
      totalOrders,
      activeCustomers,
      activeVendors,
      activeDrivers,
      revenueChart,
    },
  });
});

// @desc    Get unapproved vendors queue
// @route   GET /api/admin/vendors/queue
// @access  Private (Admin Only)
export const getVendorApprovalQueue = asyncHandler(async (req, res, next) => {
  const queue = await VendorProfile.find({ isApproved: false })
    .populate('userId', 'name email phone profilePhoto');

  res.status(200).json({
    success: true,
    queue,
  });
});

// @desc    Approve/Reject vendor profile application
// @route   PUT /api/admin/vendors/:id/approve
// @access  Private (Admin Only)
export const approveVendor = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { approve, reason } = req.body; // approve: true | false

  const vendorProfile = await VendorProfile.findById(id);
  if (!vendorProfile) {
    return next(new NotFoundError('Vendor profile not found.'));
  }

  if (approve) {
    vendorProfile.isApproved = true;
    await vendorProfile.save();

    // Verify corresponding user
    await User.findByIdAndUpdate(vendorProfile.userId, { isVerified: true });

    await Notification.create({
      recipientId: vendorProfile.userId,
      title: 'Store Approved',
      message: 'Congratulations! Your vendor store application has been approved. You can now list products.',
      type: 'SystemApproval',
    });
  } else {
    // If rejected, we delete the profile and send notification
    await Notification.create({
      recipientId: vendorProfile.userId,
      title: 'Application Rejected',
      message: `Your store application was declined. Reason: ${reason || 'Incomplete details.'}`,
      type: 'SystemApproval',
    });
    await VendorProfile.findByIdAndDelete(id);
  }

  res.status(200).json({
    success: true,
    message: `Vendor application ${approve ? 'approved' : 'rejected'}.`,
  });
});

// @desc    Get unapproved drivers queue
// @route   GET /api/admin/delivery/queue
// @access  Private (Admin Only)
export const getDriverApprovalQueue = asyncHandler(async (req, res, next) => {
  const queue = await DeliveryPartnerProfile.find({ isApproved: false })
    .populate('userId', 'name email phone profilePhoto');

  res.status(200).json({
    success: true,
    queue,
  });
});

// @desc    Approve/Reject driver application
// @route   PUT /api/admin/delivery/:id/approve
// @access  Private (Admin Only)
export const approveDriver = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { approve, reason } = req.body;

  const driverProfile = await DeliveryPartnerProfile.findById(id);
  if (!driverProfile) {
    return next(new NotFoundError('Delivery partner profile not found.'));
  }

  if (approve) {
    driverProfile.isApproved = true;
    await driverProfile.save();

    await User.findByIdAndUpdate(driverProfile.userId, { isVerified: true });

    await Notification.create({
      recipientId: driverProfile.userId,
      title: 'Driver Account Approved',
      message: 'Your courier account has been verified. You can now toggle online status and receive delivery jobs.',
      type: 'SystemApproval',
    });
  } else {
    await Notification.create({
      recipientId: driverProfile.userId,
      title: 'Courier Registration Declined',
      message: `Your courier registration was rejected. Reason: ${reason || 'Invalid license upload.'}`,
      type: 'SystemApproval',
    });
    await DeliveryPartnerProfile.findByIdAndDelete(id);
  }

  res.status(200).json({
    success: true,
    message: `Courier application ${approve ? 'approved' : 'rejected'}.`,
  });
});

// @desc    Get coordinates of all online active deliveries/drivers
// @route   GET /api/admin/deliveries/live
// @access  Private (Admin Only)
export const getLiveDeliveries = asyncHandler(async (req, res, next) => {
  const drivers = await DeliveryPartnerProfile.find({
    isOnline: true,
  }).populate('userId', 'name phone profilePhoto');

  const activeDeliveries = await Order.find({
    orderStatus: { $in: ['Assigned', 'PickedUp', 'OutForDelivery'] },
  }).populate('deliveryPartnerId', 'name phone')
    .populate('vendorId', 'storeName savedAddresses');

  res.status(200).json({
    success: true,
    drivers,
    activeDeliveries,
  });
});

// @desc    Manually reassign order driver
// @route   PUT /api/admin/orders/:id/reassign
// @access  Private (Admin Only)
export const manualReassignDriver = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { driverId } = req.body; // Manual target or empty for closest auto-assignment

  const order = await Order.findById(id);
  if (!order) {
    return next(new NotFoundError('Order not found.'));
  }

  // Release current driver if assigned
  if (order.deliveryPartnerId) {
    await DeliveryPartnerProfile.findOneAndUpdate(
      { userId: order.deliveryPartnerId },
      { status: 'online' }
    );
  }

  if (driverId) {
    const newDriver = await User.findById(driverId);
    if (!newDriver || newDriver.role !== 'DeliveryPartner') {
      return next(new BadRequestError('Invalid Delivery Partner selected.'));
    }

    order.deliveryPartnerId = driverId;
    order.orderStatus = 'Assigned';
    order.trackingTimeline.push({
      status: 'Assigned',
      note: `Order manually reassigned by Administrator to ${newDriver.name}.`,
    });
    await order.save();

    await DeliveryPartnerProfile.findOneAndUpdate(
      { userId: driverId },
      { status: 'on-delivery' }
    );

    // Socket notify
    const io = req.app.get('socketio');
    if (io) {
      io.to(driverId).emit('new_assignment', { orderId: order._id });
      io.to(order.customerId.toString()).emit('order_status_update', {
        orderId: order._id,
        status: 'Assigned',
        note: `Administrator reassigned order to ${newDriver.name}.`,
      });
    }
  } else {
    // Proximity auto reassignment
    const io = req.app.get('socketio');
    order.deliveryPartnerId = undefined;
    order.orderStatus = 'Packed';
    await order.save();
    await assignNearestDriver(order._id, io);
  }

  res.status(200).json({
    success: true,
    message: 'Order reassigned successfully.',
    order,
  });
});

// @desc    Get dispute claims list
// @route   GET /api/admin/disputes
// @access  Private (Admin Only)
export const getDisputes = asyncHandler(async (req, res, next) => {
  const disputes = await Order.find({
    orderStatus: 'Returned',
    'returnDetails.status': 'pending',
  }).populate('customerId', 'name email')
    .populate('vendorId', 'storeName');

  res.status(200).json({
    success: true,
    disputes,
  });
});

// @desc    Mediate dispute return claim
// @route   PUT /api/admin/disputes/:id/resolve
// @access  Private (Admin Only)
export const resolveDispute = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { action, adminNotes } = req.body; // action: 'approve' | 'reject'

  const order = await Order.findById(id);
  if (!order) {
    return next(new NotFoundError('Order not found.'));
  }

  if (order.returnDetails.status !== 'pending') {
    return next(new BadRequestError('This dispute has already been mediated.'));
  }

  if (action === 'approve') {
    order.returnDetails.status = 'approved';
    order.returnDetails.adminNotes = adminNotes;
    order.paymentStatus = 'refunded';
    order.trackingTimeline.push({
      status: 'Returned',
      note: `Dispute approved by administrator. Refund initiated. Notes: ${adminNotes}`,
    });
    await order.save();

    // Deduct total amount from Vendor's ledger
    const subtotal = order.totals.subtotal;
    const commission = Math.round(subtotal * 0.10);
    const vendorEarning = subtotal - commission + order.totals.tax;

    await VendorProfile.findOneAndUpdate(
      { userId: order.vendorId },
      { $inc: { payoutBalance: -vendorEarning } }
    );

    // Notify customer
    await Notification.create({
      recipientId: order.customerId,
      title: 'Dispute Approved',
      message: `Your return request for order #${order.parentOrderId.substring(0, 8)} has been approved. Refund is processed.`,
      type: 'OrderUpdate',
    });
  } else {
    order.returnDetails.status = 'rejected';
    order.returnDetails.adminNotes = adminNotes;
    order.orderStatus = 'Delivered'; // Revert back to delivered
    order.trackingTimeline.push({
      status: 'Delivered',
      note: `Dispute rejected by administrator. Order stands delivered. Notes: ${adminNotes}`,
    });
    await order.save();

    // Notify customer
    await Notification.create({
      recipientId: order.customerId,
      title: 'Dispute Rejected',
      message: `Your return request for order #${order.parentOrderId.substring(0, 8)} was rejected. Notes: ${adminNotes}`,
      type: 'OrderUpdate',
    });
  }

  res.status(200).json({
    success: true,
    message: `Dispute ${action}d successfully.`,
    order,
  });
});

// @desc    Suspend/Activate User Profile status
// @route   PUT /api/admin/users/:id/status
// @access  Private (Admin Only)
export const moderateUserStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status } = req.body; // status: 'Active' | 'Suspended'

  if (!status || !['Active', 'Suspended'].includes(status)) {
    return next(new BadRequestError('Invalid account status setting.'));
  }

  const user = await User.findById(id);
  if (!user) {
    return next(new NotFoundError('User account not found.'));
  }

  user.status = status;
  await user.save();

  res.status(200).json({
    success: true,
    message: `User profile status set to ${status}.`,
    user,
  });
});

// @desc    Get all users list
// @route   GET /api/admin/users
// @access  Private (Admin Only)
export const getUsers = asyncHandler(async (req, res, next) => {
  const { role, status } = req.query;
  const filter = {};

  if (role) filter.role = role;
  if (status) filter.status = status;

  const users = await User.find(filter).select('-password');
  res.status(200).json({
    success: true,
    users,
  });
});
