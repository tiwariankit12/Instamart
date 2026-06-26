import asyncHandler from 'express-async-handler';
import DeliveryPartnerProfile from '../models/DeliveryPartnerProfile.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import { assignNearestDriver } from '../services/assignmentService.js';
import { BadRequestError, NotFoundError } from '../utils/customErrors.js';

// @desc    Toggle delivery partner availability (Online / Offline)
// @route   PUT /api/delivery/availability
// @access  Private (Delivery Partner)
export const toggleAvailability = asyncHandler(async (req, res, next) => {
  const { isOnline } = req.body;

  if (isOnline === undefined) {
    return next(new BadRequestError('Please provide availability toggle value (isOnline).'));
  }

  const profile = await DeliveryPartnerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return next(new NotFoundError('Delivery partner profile not found.'));
  }

  if (!profile.isApproved) {
    return next(new BadRequestError('Your profile is pending admin verification. You cannot go online.'));
  }

  profile.isOnline = isOnline;
  profile.status = isOnline ? 'online' : 'offline';
  await profile.save();

  res.status(200).json({
    success: true,
    message: `You are now ${isOnline ? 'online' : 'offline'}.`,
    profile,
  });
});

// @desc    Update delivery partner live coordinates
// @route   PUT /api/delivery/coordinates
// @access  Private (Delivery Partner)
export const updateCoordinates = asyncHandler(async (req, res, next) => {
  const { lat, lng } = req.body;

  if (lat === undefined || lng === undefined) {
    return next(new BadRequestError('Please provide lat and lng coordinates.'));
  }

  const profile = await DeliveryPartnerProfile.findOneAndUpdate(
    { userId: req.user._id },
    { 'currentCoordinates.lat': Number(lat), 'currentCoordinates.lng': Number(lng) },
    { new: true }
  );

  if (!profile) {
    return next(new NotFoundError('Delivery partner profile not found.'));
  }

  // Broadcast coordinates via Socket.io to the customer tracking page
  const io = req.app.get('socketio');
  if (io) {
    // Find active order driver is currently working on
    const activeOrder = await Order.findOne({
      deliveryPartnerId: req.user._id,
      orderStatus: 'OutForDelivery',
    });

    if (activeOrder) {
      io.to(activeOrder._id.toString()).emit('driver_location_update', {
        lat: Number(lat),
        lng: Number(lng),
      });
    }
  }

  res.status(200).json({
    success: true,
    coordinates: profile.currentCoordinates,
  });
});

// @desc    Respond to new order assignment (Accept / Reject)
// @route   POST /api/delivery/respond-assignment
// @access  Private (Delivery Partner)
export const respondAssignment = asyncHandler(async (req, res, next) => {
  const { orderId, action } = req.body; // action: 'accept' | 'reject'

  if (!orderId || !action) {
    return next(new BadRequestError('Please provide orderId and action (accept/reject).'));
  }

  const order = await Order.findById(orderId);
  if (!order) {
    return next(new NotFoundError('Order not found.'));
  }

  if (order.deliveryPartnerId.toString() !== req.user._id.toString()) {
    return next(new ForbiddenError('You are not assigned to this order.'));
  }

  const profile = await DeliveryPartnerProfile.findOne({ userId: req.user._id });

  if (action === 'accept') {
    order.orderStatus = 'Assigned';
    order.trackingTimeline.push({
      status: 'Assigned',
      note: 'Driver accepted order assignment and is heading to store.',
    });
    await order.save();

    profile.status = 'on-delivery';
    await profile.save();

    // Notify customer
    const io = req.app.get('socketio');
    if (io) {
      io.to(order.customerId.toString()).emit('order_status_update', {
        orderId: order._id,
        status: 'Assigned',
        note: 'Courier has accepted your order and is moving to pickup.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order assignment accepted.',
      order,
    });
  } else {
    // Reject: unassign the driver, mark order back as Packed, trigger auto-assign again
    order.deliveryPartnerId = undefined;
    order.orderStatus = 'Packed';
    order.trackingTimeline.push({
      status: 'Packed',
      note: 'Driver declined assignment. Searching for another courier...',
    });
    await order.save();

    profile.status = 'online'; // driver goes back online/idle
    await profile.save();

    // Re-trigger auto-assign to other drivers
    const io = req.app.get('socketio');
    await assignNearestDriver(order._id, io);

    res.status(200).json({
      success: true,
      message: 'Order assignment declined. Order re-entered assignment pool.',
    });
  }
});

// @desc    Get delivery partner earnings and statistics
// @route   GET /api/delivery/earnings
// @access  Private (Delivery Partner)
export const getEarningsSummary = asyncHandler(async (req, res, next) => {
  const profile = await DeliveryPartnerProfile.findOne({ userId: req.user._id });
  if (!profile) {
    return next(new NotFoundError('Delivery partner profile not found.'));
  }

  const orders = await Order.find({
    deliveryPartnerId: req.user._id,
    orderStatus: 'Delivered',
  }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    summary: {
      totalDeliveries: profile.totalDeliveries,
      totalEarnings: profile.totalEarnings,
      codCollections: profile.codCollections,
      status: profile.status,
      isOnline: profile.isOnline,
    },
    deliveries: orders,
  });
});
