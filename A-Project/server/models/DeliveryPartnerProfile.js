import mongoose from 'mongoose';

const deliveryPartnerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    vehicleType: {
      type: String,
      enum: ['Bike', 'Scooter', 'Van'],
      required: true,
    },
    vehicleNumber: { type: String, required: true, uppercase: true, trim: true },
    drivingLicenseUrl: { type: String, required: true },
    isApproved: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['online', 'offline', 'on-delivery'],
      default: 'offline',
    },
    currentCoordinates: {
      lat: { type: Number, default: 28.6139 }, // Default to a central city coordinate (New Delhi)
      lng: { type: Number, default: 77.2090 },
    },
    ratings: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    totalDeliveries: { type: Number, default: 0 },
    codCollections: { type: Number, default: 0 }, // COD collected cash to remit
    totalEarnings: { type: Number, default: 0 },
  },
  { timestamps: true }
);

deliveryPartnerProfileSchema.index({ isApproved: 1 });
deliveryPartnerProfileSchema.index({ isOnline: 1, status: 1 });

const DeliveryPartnerProfile = mongoose.model(
  'DeliveryPartnerProfile',
  deliveryPartnerProfileSchema
);
export default DeliveryPartnerProfile;
