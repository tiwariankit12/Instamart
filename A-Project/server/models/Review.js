import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, required: true, trim: true },
    photos: [{ type: String }],
    helpfulVotes: { type: Number, default: 0 },
    unhelpfulVotes: { type: Number, default: 0 },
    isVerifiedPurchase: { type: Boolean, default: false },
    reported: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

// Compound index to guarantee one review per customer per product
reviewSchema.index({ productId: 1, customerId: 1 }, { unique: true });

const Review = mongoose.model('Review', reviewSchema);
export default Review;
