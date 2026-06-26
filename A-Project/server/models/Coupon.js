import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    discountType: {
      type: String,
      enum: ['Percentage', 'Flat'],
      required: true,
    },
    value: { type: Number, required: true, min: 0 },
    minCartValue: { type: Number, default: 0, min: 0 },
    maxDiscountAmount: { type: Number, min: 0 }, // Useful for percentage discounts
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      index: true,
      default: null, // Null means it is a global platform-wide coupon
    },
    isPlatformWide: { type: Boolean, default: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    isActive: { type: Boolean, default: true },
    usageLimit: { type: Number },
    usedCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

couponSchema.pre('validate', function (next) {
  if (this.vendorId) {
    this.isPlatformWide = false;
  } else {
    this.isPlatformWide = true;
  }
  next();
});

const Coupon = mongoose.model('Coupon', couponSchema);
export default Coupon;
