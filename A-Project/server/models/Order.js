import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  title: { type: String, required: true },
  quantity: { type: Number, required: true, min: 1 },
  price: { type: Number, required: true },
  image: { type: String, required: true },
  variant: {
    size: { type: String },
    color: { type: String },
    SKU: { type: String },
  },
});

const timelineEventSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: [
      'Placed',
      'Confirmed',
      'Packed',
      'Assigned',
      'PickedUp',
      'OutForDelivery',
      'Delivered',
      'Cancelled',
      'Returned',
    ],
    required: true,
  },
  timestamp: { type: Date, default: Date.now },
  note: { type: String },
});

const orderSchema = new mongoose.Schema(
  {
    parentOrderId: { type: String, required: true, index: true },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    deliveryPartnerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    items: [orderItemSchema],
    totals: {
      subtotal: { type: Number, required: true },
      tax: { type: Number, required: true }, // GST flat display
      shipping: { type: Number, required: true },
      discount: { type: Number, default: 0 },
      total: { type: Number, required: true },
    },
    shippingAddress: {
      addressLine1: { type: String, required: true },
      addressLine2: { type: String },
      city: { type: String, required: true },
      state: { type: String, required: true },
      postalCode: { type: String, required: true },
      country: { type: String, default: 'India' },
      coordinates: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
      },
    },
    paymentMethod: {
      type: String,
      enum: ['Razorpay', 'COD'],
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    orderStatus: {
      type: String,
      enum: [
        'Placed',
        'Confirmed',
        'Packed',
        'Assigned',
        'PickedUp',
        'OutForDelivery',
        'Delivered',
        'Cancelled',
        'Returned',
      ],
      default: 'Placed',
      index: true,
    },
    trackingTimeline: [timelineEventSchema],
    paymentDetails: {
      razorpayOrderId: { type: String },
      razorpayPaymentId: { type: String },
      razorpaySignature: { type: String },
    },
    returnDetails: {
      reason: { type: String },
      photoUrl: { type: String },
      status: {
        type: String,
        enum: ['none', 'pending', 'approved', 'rejected'],
        default: 'none',
      },
      adminNotes: { type: String },
    },
    otp: { type: String }, // OTP needed for delivery partner verification on drop-off
    otpExpires: { type: Date },
  },
  { timestamps: true }
);

// Optimize query patterns
orderSchema.index({ customerId: 1, createdAt: -1 });
orderSchema.index({ vendorId: 1, orderStatus: 1 });

const Order = mongoose.model('Order', orderSchema);
export default Order;
export { orderItemSchema };
