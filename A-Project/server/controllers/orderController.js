import asyncHandler from 'express-async-handler';
import crypto from 'crypto';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import Coupon from '../models/Coupon.js';
import VendorProfile from '../models/VendorProfile.js';
import DeliveryPartnerProfile from '../models/DeliveryPartnerProfile.js';
import Notification from '../models/Notification.js';
import { razorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { assignNearestDriver } from '../services/assignmentService.js';
import { sendInvoiceEmail } from '../services/emailService.js';
import { BadRequestError, NotFoundError, ForbiddenError } from '../utils/customErrors.js';

// Helper to calculate distance in km (similar to assignment service)
const getDistanceBetween = (lat1, lon1, lat2, lon2) => {
  const dLat = lat1 - lat2;
  const dLon = lon1 - lon2;
  return Math.sqrt(dLat * dLat + dLon * dLon) * 111;
};

// @desc    Checkout and create sub-orders
// @route   POST /api/orders/checkout
// @access  Private
export const checkout = asyncHandler(async (req, res, next) => {
  const { addressId, paymentMethod, couponCode } = req.body;

  if (!addressId || !paymentMethod) {
    return next(new BadRequestError('Please provide addressId and paymentMethod.'));
  }

  // Get user with populated cart
  const user = await User.findById(req.user._id).populate({
    path: 'cart.productId',
    populate: { path: 'vendorId', select: 'savedAddresses' }
  });

  if (!user.cart || user.cart.length === 0) {
    return next(new BadRequestError('Your cart is empty.'));
  }

  // Find shipping address
  const shippingAddress = user.savedAddresses.id(addressId);
  if (!shippingAddress) {
    return next(new NotFoundError('Selected shipping address not found.'));
  }

  // Validate coupon if provided
  let appliedCoupon = null;
  if (couponCode) {
    appliedCoupon = await Coupon.findOne({
      code: couponCode.toUpperCase(),
      isActive: true,
      startDate: { $lte: Date.now() },
      endDate: { $gte: Date.now() },
    });
    if (!appliedCoupon) {
      return next(new BadRequestError('Invalid or expired coupon code.'));
    }
  }

  // Stock check and multi-vendor grouping
  const vendorGroups = {};
  let overallCartSubtotal = 0;

  for (const item of user.cart) {
    const product = item.productId;
    let price = product.discountPrice || product.price;
    let selectedStock = product.stockQuantity;

    // Check variant adjustments
    if (item.variant && item.variant.size) {
      const match = product.variants.find((v) => v.size === item.variant.size);
      if (match) {
        selectedStock = match.stock;
        price += match.additionalPrice || 0;
      }
    }

    if (item.quantity > selectedStock) {
      return next(
        new BadRequestError(
          `Insufficient stock for "${product.title}". Available: ${selectedStock}`
        )
      );
    }

    const vendorId = product.vendorId._id.toString();
    if (!vendorGroups[vendorId]) {
      vendorGroups[vendorId] = {
        items: [],
        subtotal: 0,
        vendorDetails: product.vendorId,
      };
    }

    vendorGroups[vendorId].items.push({
      productId: product._id,
      title: product.title,
      quantity: item.quantity,
      price,
      image: product.images[0],
      variant: item.variant,
    });

    vendorGroups[vendorId].subtotal += price * item.quantity;
    overallCartSubtotal += price * item.quantity;
  }

  // Apply Coupon limits
  if (appliedCoupon && overallCartSubtotal < appliedCoupon.minCartValue) {
    return next(
      new BadRequestError(
        `Coupon requires a minimum cart value of ₹${appliedCoupon.minCartValue}`
      )
    );
  }

  const parentOrderId = `parent_${crypto.randomBytes(8).toString('hex')}`;
  const createdSubOrders = [];
  let aggregateOrderTotal = 0;

  // Process sub-order details per vendor
  for (const vendorId of Object.keys(vendorGroups)) {
    const group = vendorGroups[vendorId];
    const subtotal = group.subtotal;

    // Calculate tax (flat 18% GST for demo)
    const tax = Math.round(subtotal * 0.18);

    // Calculate shipping based on distance (₹40 flat + ₹10 per km)
    let shipping = 40;
    const vendorAddress = group.vendorDetails.savedAddresses && group.vendorDetails.savedAddresses[0];
    if (vendorAddress && vendorAddress.coordinates) {
      const dist = getDistanceBetween(
        shippingAddress.coordinates.lat,
        shippingAddress.coordinates.lng,
        vendorAddress.coordinates.lat,
        vendorAddress.coordinates.lng
      );
      shipping += Math.round(dist * 10);
    }

    // Apply Coupon discount share (pro-rata discount per vendor subtotal)
    let discount = 0;
    if (appliedCoupon) {
      if (appliedCoupon.discountType === 'Flat') {
        const share = subtotal / overallCartSubtotal;
        discount = Math.round(appliedCoupon.value * share);
      } else {
        // Percentage
        discount = Math.round(subtotal * (appliedCoupon.value / 100));
        if (appliedCoupon.maxDiscountAmount && discount > appliedCoupon.maxDiscountAmount) {
          const share = subtotal / overallCartSubtotal;
          discount = Math.round(appliedCoupon.maxDiscountAmount * share);
        }
      }
    }

    const total = subtotal + tax + shipping - discount;
    aggregateOrderTotal += total;

    // Generate Verification OTP for Delivery verification (Customer gives this to courier)
    const deliveryOtp = Math.floor(1000 + Math.random() * 9000).toString(); // 4 digit pin

    // Create the Sub-Order
    const order = new Order({
      parentOrderId,
      vendorId,
      customerId: req.user._id,
      items: group.items,
      totals: { subtotal, tax, shipping, discount, total },
      shippingAddress: {
        addressLine1: shippingAddress.addressLine1,
        addressLine2: shippingAddress.addressLine2,
        city: shippingAddress.city,
        state: shippingAddress.state,
        postalCode: shippingAddress.postalCode,
        coordinates: shippingAddress.coordinates,
      },
      paymentMethod,
      paymentStatus: paymentMethod === 'COD' ? 'pending' : 'pending',
      orderStatus: paymentMethod === 'COD' ? 'Placed' : 'Placed',
      otp: deliveryOtp,
      otpExpires: new Date(Date.now() + 24 * 60 * 60 * 1000), // Valid for 24h
      trackingTimeline: [{ status: 'Placed', note: 'Order placed by customer.' }],
    });

    createdSubOrders.push(order);
  }

  // If Cash on Delivery, save directly, deduct inventory, empty cart, email invoice
  if (paymentMethod === 'COD') {
    for (const order of createdSubOrders) {
      await order.save();
      // Deduct inventory
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stockQuantity: -item.quantity },
        });
      }
      // Notify vendor
      await Notification.create({
        recipientId: order.vendorId,
        title: 'New COD Order Received',
        message: `New order #${order.parentOrderId.substring(0, 8)} placed. Please confirm and pack.`,
        type: 'OrderUpdate',
      });
    }

    // Clear cart
    user.cart = [];
    await user.save();

    // Increment coupon used count
    if (appliedCoupon) {
      appliedCoupon.usedCount += 1;
      await appliedCoupon.save();
    }

    // Send emails
    try {
      await sendInvoiceEmail(req.user.email, createdSubOrders[0]);
    } catch (err) {}

    return res.status(201).json({
      success: true,
      message: 'Orders placed successfully via Cash on Delivery.',
      parentOrderId,
      orders: createdSubOrders,
    });
  }

  // If Razorpay, create a checkout transaction
  // Store sub-orders in DB temporarily as "payment pending" and link them via a Razorpay Order ID
  const razorpayOrder = await razorpayInstance.orders.create({
    amount: Math.round(aggregateOrderTotal * 100), // amount in paise
    currency: 'INR',
    receipt: parentOrderId,
  });

  for (const order of createdSubOrders) {
    order.paymentDetails = { razorpayOrderId: razorpayOrder.id };
    await order.save();
  }

  res.status(200).json({
    success: true,
    razorpayOrderId: razorpayOrder.id,
    amount: razorpayOrder.amount,
    currency: razorpayOrder.currency,
    parentOrderId,
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_mock_id',
    customer: {
      name: user.name,
      email: user.email,
      phone: user.phone,
    },
  });
});

// @desc    Verify payment signature after client capture
// @route   POST /api/orders/verify-payment
// @access  Private
export const verifyPayment = asyncHandler(async (req, res, next) => {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

  if (!razorpayOrderId || !razorpayPaymentId) {
    return next(new BadRequestError('Please provide razorpayOrderId and razorpayPaymentId.'));
  }

  let isVerified = false;

  if (isRazorpayConfigured && razorpaySignature) {
    const text = `${razorpayOrderId}|${razorpayPaymentId}`;
    const generated_signature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(text)
      .digest('hex');

    isVerified = generated_signature === razorpaySignature;
  } else {
    // If running in Mock mode, skip verification check
    isVerified = true;
  }

  if (!isVerified) {
    // Mark orders as payment failed
    await Order.updateMany(
      { 'paymentDetails.razorpayOrderId': razorpayOrderId },
      { paymentStatus: 'failed', orderStatus: 'Cancelled' }
    );
    return next(new BadRequestError('Payment signature verification failed.'));
  }

  // Retrieve orders
  const orders = await Order.find({ 'paymentDetails.razorpayOrderId': razorpayOrderId });
  if (orders.length === 0) {
    return next(new NotFoundError('Associated orders not found.'));
  }

  // Update order logs, deduct stocks, notify vendors
  for (const order of orders) {
    order.paymentStatus = 'paid';
    order.orderStatus = 'Confirmed';
    order.paymentDetails.razorpayPaymentId = razorpayPaymentId;
    order.paymentDetails.razorpaySignature = razorpaySignature;
    order.trackingTimeline.push({ status: 'Confirmed', note: 'Payment verified successfully.' });
    await order.save();

    // Deduct stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stockQuantity: -item.quantity },
      });
    }

    // Notify vendor
    await Notification.create({
      recipientId: order.vendorId,
      title: 'Order Confirmed',
      message: `Payment verified for order #${order.parentOrderId.substring(0, 8)}. Ready to package.`,
      type: 'OrderUpdate',
    });
  }

  // Clear customer cart
  const user = await User.findById(req.user._id);
  user.cart = [];
  await user.save();

  // Send Invoice Email
  try {
    await sendInvoiceEmail(user.email, orders[0]);
  } catch (err) {}

  res.status(200).json({
    success: true,
    message: 'Payment verified and orders confirmed.',
    parentOrderId: orders[0].parentOrderId,
  });
});

// @desc    Razorpay Server Webhook receiver (resilience fallback)
// @route   POST /api/orders/webhook
// @access  Public
export const razorpayWebhook = asyncHandler(async (req, res, next) => {
  // Verify webhook signature
  if (isRazorpayConfigured) {
    const signature = req.headers['x-razorpay-signature'];
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (signature !== expectedSignature) {
      return res.status(400).send('Invalid signature');
    }
  }

  const event = req.body.event;

  if (event === 'order.paid') {
    const razorpayOrderId = req.body.payload.order.entity.id;
    const paymentId = req.body.payload.payment.entity.id;

    const orders = await Order.find({
      'paymentDetails.razorpayOrderId': razorpayOrderId,
      paymentStatus: 'pending',
    });

    for (const order of orders) {
      order.paymentStatus = 'paid';
      order.orderStatus = 'Confirmed';
      order.paymentDetails.razorpayPaymentId = paymentId;
      order.trackingTimeline.push({ status: 'Confirmed', note: 'Payment verified via webhook.' });
      await order.save();

      // Deduct stock
      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stockQuantity: -item.quantity },
        });
      }
    }
  }

  res.status(200).json({ success: true });
});

// @desc    Get customer orders
// @route   GET /api/orders/my-orders
// @access  Private
export const getMyOrders = asyncHandler(async (req, res, next) => {
  const { status } = req.query;
  const filter = { customerId: req.user._id };

  if (status) {
    filter.orderStatus = status;
  }

  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .populate({ path: 'vendorId', select: 'name storeName logo' })
    .populate({ path: 'deliveryPartnerId', select: 'name phone profilePhoto' });

  res.status(200).json({
    success: true,
    orders,
  });
});

// @desc    Get order details
// @route   GET /api/orders/:id
// @access  Private
export const getOrderById = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const order = await Order.findById(id)
    .populate({ path: 'vendorId', select: 'name storeName phone savedAddresses logo' })
    .populate({ path: 'customerId', select: 'name email phone' })
    .populate({ path: 'deliveryPartnerId', select: 'name phone profilePhoto' });

  if (!order) {
    return next(new NotFoundError('Order not found.'));
  }

  // Authorization check: Customer, Vendor, Driver, Admin
  const isAuthorized =
    order.customerId._id.toString() === req.user._id.toString() ||
    order.vendorId._id.toString() === req.user._id.toString() ||
    (order.deliveryPartnerId && order.deliveryPartnerId._id.toString() === req.user._id.toString()) ||
    req.user.role === 'Admin';

  if (!isAuthorized) {
    return next(new ForbiddenError('Unauthorized access to this order.'));
  }

  // If driver assigned, fetch driver profile details (coordinates)
  let driverProfile = null;
  if (order.deliveryPartnerId) {
    driverProfile = await DeliveryPartnerProfile.findOne({ userId: order.deliveryPartnerId._id })
      .select('currentCoordinates vehicleType vehicleNumber ratings');
  }

  res.status(200).json({
    success: true,
    order,
    driverProfile,
  });
});

// @desc    Update order fulfillment status (Vendor / Driver)
// @route   PUT /api/orders/:id/status
// @access  Private
export const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { status, note, otp, failReason } = req.body;

  const order = await Order.findById(id);
  if (!order) {
    return next(new NotFoundError('Order not found.'));
  }

  const role = req.user.role;

  // Authorization checks per status transition
  if (status === 'Confirmed' || status === 'Packed') {
    if (role !== 'Vendor' && role !== 'Admin') {
      return next(new ForbiddenError('Only the vendor or admin can update to Packed.'));
    }
  } else if (['PickedUp', 'OutForDelivery', 'Delivered', 'Cancelled'].includes(status)) {
    if (role !== 'DeliveryPartner' && role !== 'Admin' && role !== 'Vendor') {
      return next(new ForbiddenError('Unauthorized status change.'));
    }
  }

  // Business flow logic validations
  if (status === 'Packed') {
    order.orderStatus = 'Packed';
    order.trackingTimeline.push({ status: 'Packed', note: note || 'Order has been packaged and is ready for pickup.' });
    await order.save();

    // Trigger auto-assignment of nearest delivery partner
    // Pass socket server down via app settings if available
    const io = req.app.get('socketio');
    await assignNearestDriver(order._id, io);
  } else if (status === 'PickedUp') {
    order.orderStatus = 'PickedUp';
    order.trackingTimeline.push({ status: 'PickedUp', note: note || 'Order picked up from vendor address.' });
    await order.save();
  } else if (status === 'OutForDelivery') {
    order.orderStatus = 'OutForDelivery';
    order.trackingTimeline.push({ status: 'OutForDelivery', note: note || 'Courier is out for delivery.' });
    await order.save();
  } else if (status === 'Delivered') {
    // Delivery partners must enter the correct OTP code
    if (order.otp && order.otp !== otp) {
      return next(new BadRequestError('Invalid OTP code. Please verify code with the customer.'));
    }

    order.orderStatus = 'Delivered';
    order.paymentStatus = 'paid'; // Delivered orders are paid (COD cash is now collected)
    order.trackingTimeline.push({ status: 'Delivered', note: note || 'Order delivered successfully.' });
    await order.save();

    // Settle Ledger Earnings
    // Vendor gets: total - platform commission
    // Flat 10% commission
    const subtotal = order.totals.subtotal;
    const commission = Math.round(subtotal * 0.10);
    const vendorEarning = subtotal - commission + order.totals.tax; // GST goes to vendor payouts

    await VendorProfile.findOneAndUpdate(
      { userId: order.vendorId },
      { $inc: { payoutBalance: vendorEarning, totalSales: subtotal } }
    );

    // Driver gets: ₹40 flat + ₹10 per km from pickup to drop
    let deliveryEarning = 40;
    const driverProfile = await DeliveryPartnerProfile.findOne({ userId: order.deliveryPartnerId });
    if (driverProfile) {
      const vendorUser = await User.findById(order.vendorId).select('savedAddresses');
      const vendorAddr = vendorUser.savedAddresses && vendorUser.savedAddresses[0];
      if (vendorAddr && vendorAddr.coordinates) {
        const distance = getDistanceBetween(
          order.shippingAddress.coordinates.lat,
          order.shippingAddress.coordinates.lng,
          vendorAddr.coordinates.lat,
          vendorAddr.coordinates.lng
        );
        deliveryEarning += Math.round(distance * 10);
      }

      driverProfile.status = 'online'; // Idle again
      driverProfile.totalEarnings += deliveryEarning;
      driverProfile.totalDeliveries += 1;
      
      if (order.paymentMethod === 'COD') {
        // Driver collects the cash, needs to remit to platform later
        driverProfile.codCollections += order.totals.total;
      }
      await driverProfile.save();
    }

    // Send notifications
    await Notification.create({
      recipientId: order.customerId,
      title: 'Order Delivered',
      message: `Your order #${order.parentOrderId.substring(0, 8)} has been delivered!`,
      type: 'OrderUpdate',
    });
  } else if (status === 'Cancelled') {
    // Cancel action: release stock back
    order.orderStatus = 'Cancelled';
    order.trackingTimeline.push({ status: 'Cancelled', note: failReason || 'Order was cancelled.' });
    await order.save();

    // Release stock
    for (const item of order.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stockQuantity: item.quantity },
      });
    }

    // Set Driver status back to online if driver was on-delivery
    if (order.deliveryPartnerId) {
      await DeliveryPartnerProfile.findOneAndUpdate(
        { userId: order.deliveryPartnerId },
        { status: 'online' }
      );
    }
  }

  // Push live socket status update
  const io = req.app.get('socketio');
  if (io) {
    io.to(order.customerId.toString()).emit('order_status_update', {
      orderId: order._id,
      status: order.orderStatus,
      note: note || `Order updated to ${order.orderStatus}`,
    });
    
    io.to(order.vendorId.toString()).emit('vendor_order_update', {
      orderId: order._id,
      status: order.orderStatus,
    });
  }

  res.status(200).json({
    success: true,
    message: `Order status updated to ${order.orderStatus}`,
    order,
  });
});

// @desc    Customer returns dispute request
// @route   POST /api/orders/:id/return
// @access  Private
export const requestReturn = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { reason, photoUrl } = req.body;

  if (!reason) {
    return next(new BadRequestError('Please provide a reason for the return.'));
  }

  const order = await Order.findById(id);

  if (!order || order.customerId.toString() !== req.user._id.toString()) {
    return next(new ForbiddenError('Unauthorized to request returns on this order.'));
  }

  if (order.orderStatus !== 'Delivered') {
    return next(new BadRequestError('Only delivered orders can be returned.'));
  }

  order.returnDetails = {
    reason,
    photoUrl: photoUrl || '',
    status: 'pending',
  };
  order.orderStatus = 'Returned';
  order.trackingTimeline.push({
    status: 'Returned',
    note: `Customer requested a return. Reason: ${reason}`,
  });

  await order.save();

  // Notify admin
  await Notification.create({
    recipientId: await User.findOne({ role: 'Admin' }).select('_id'),
    title: 'Return Request Filed',
    message: `Dispute requested on order #${order.parentOrderId.substring(0, 8)}`,
    type: 'SystemApproval',
  });

  res.status(200).json({
    success: true,
    message: 'Return request submitted successfully.',
    order,
  });
});
