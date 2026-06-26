import mongoose from 'mongoose';

const bankDetailsSchema = new mongoose.Schema({
  bankName: { type: String, required: true },
  accountHolderName: { type: String, required: true },
  accountNumber: { type: String, required: true }, // Should be masked or encrypted in production
  ifscCode: { type: String, required: true },
});

const vendorProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    storeName: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    logo: { type: String, default: '' },
    banner: { type: String, default: '' },
    gstIn: { type: String, required: true, trim: true },
    bankDetails: { type: bankDetailsSchema, required: true },
    payoutBalance: { type: Number, default: 0 },
    platformCommissionRate: { type: Number, default: 0.1 }, // 10% commission flat
    policies: {
      return: { type: String, default: 'Standard 7-day return policy.' },
      shipping: { type: String, default: 'Ships within 24-48 hours.' },
    },
    isApproved: { type: Boolean, default: false }, // Moderation queue
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    totalSales: { type: Number, default: 0 },
  },
  { timestamps: true }
);

vendorProfileSchema.index({ isApproved: 1 });
vendorProfileSchema.index({ storeName: 'text' });

const VendorProfile = mongoose.model('VendorProfile', vendorProfileSchema);
export default VendorProfile;
