const mongoose = require('mongoose');
const constants = require('../config/constants');

const cartItemSchema = new mongoose.Schema({
  productType: {
    type: String,
    enum: Object.values(constants.PRODUCT_TYPE),
    required: true,
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  quantity: {
    type: Number,
    default: 1,
    min: 1,
  },
  price: {
    type: Number,
    required: true,
  },
  // For photo products
  photoIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Photo',
  }],
  // For magazines
  magazineId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Magazine',
  },
  isDigital: {
    type: Boolean,
    default: true,
  },
  shippingFee: {
    type: Number,
    default: 0,
  },
});

const cartSchema = new mongoose.Schema({
  sessionId: {
    type: String,
    required: true,
    index: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  items: [cartItemSchema],
  total: {
    type: Number,
    default: 0,
  },
  expiresAt: {
    type: Date,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    index: { expireAfterSeconds: 0 },
  },
}, {
  timestamps: true,
});

// Calculate total before saving
cartSchema.pre('save', function (next) {
  this.total = this.items.reduce((sum, item) => sum + ((item.price + (item.shippingFee || 0)) * item.quantity), 0);
  next();
});

module.exports = mongoose.model('Cart', cartSchema);
