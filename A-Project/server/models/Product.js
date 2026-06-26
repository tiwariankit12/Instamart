import mongoose from 'mongoose';

const variantSchema = new mongoose.Schema({
  size: { type: String }, // e.g. 'M', 'L', 'XL' or '8GB', '16GB'
  color: { type: String }, // e.g. 'Silver', 'Black'
  stock: { type: Number, required: true, default: 0 },
  SKU: { type: String, trim: true },
  additionalPrice: { type: Number, default: 0 }, // price adjustments
});

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    brand: { type: String, required: true, trim: true },
    images: [{ type: String, required: true }],
    category: { type: String, required: true, index: true },
    subcategory: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    discountPrice: { type: Number, min: 0 },
    stockQuantity: { type: Number, required: true, min: 0, default: 0 },
    variants: [variantSchema],
    rating: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    isPublished: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

// Compound and Text indexes for performance under load
productSchema.index({ category: 1, price: 1 });
productSchema.index({ vendorId: 1, isPublished: 1 });
productSchema.index(
  { title: 'text', description: 'text', brand: 'text' },
  { weights: { title: 10, brand: 5, description: 1 } }
);

// Middleware to auto-slugify title
productSchema.pre('validate', function (next) {
  if (this.title && !this.slug) {
    this.slug = this.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
  }
  next();
});

const Product = mongoose.model('Product', productSchema);
export default Product;
