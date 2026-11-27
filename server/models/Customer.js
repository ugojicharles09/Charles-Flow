import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Business',
      required: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: [true, 'Customer email is required'],
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    phone: {
      type: String,
      trim: true,
      default: '',
      maxlength: 40,
    },
    address: {
      type: String,
      trim: true,
      default: '',
      maxlength: 300,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },
    segment: {
      type: String,
      enum: ['new', 'regular', 'vip'],
      default: 'new',
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

customerSchema.index({ businessId: 1, fullName: 1 });
customerSchema.index({ businessId: 1, email: 1 });

export const Customer = mongoose.models.Customer || mongoose.model('Customer', customerSchema);
