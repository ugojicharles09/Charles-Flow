import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['product', 'service'],
      default: 'product',
    },
    name: {
      type: String,
      required: [true, 'Product or service name is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
      maxlength: 80,
    },
    stockQuantity: {
      type: Number,
      default: 0,
      min: [0, 'Stock quantity cannot be negative'],
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    durationMinutes: {
      type: Number,
      default: 60,
      min: 5,
    },
    imageUrl: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.virtual('stockStatus').get(function () {
  if (this.type === 'service') return 'service_available';
  if (this.stockQuantity <= 0) return 'out_of_stock';
  if (this.stockQuantity <= (this.lowStockThreshold ?? 5)) return 'low_stock';
  return 'in_stock';
});

productSchema.index({ businessId: 1, type: 1, category: 1 });

export const Product = mongoose.models.Product || mongoose.model('Product', productSchema);
