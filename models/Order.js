const mongoose = require('mongoose');
const constants = require('../config/constants');

const orderItemSchema = new mongoose.Schema({
  productType: {
    type: String,
    enum: Object.values(constants.PRODUCT_TYPE),
    required: true,
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },
  productName: {
    type: String,
    required: true,
  },
  quantity: {
    type: Number,
    required: true,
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
});

const orderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    unique: true,
    required: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  sessionId: {
    type: String,
    required: true,
  },
  items: [orderItemSchema],
  subtotal: {
    type: Number,
    required: true,
  },
  tax: {
    type: Number,
    default: 0,
  },
  shipping: {
    type: Number,
    default: 0,
  },
  total: {
    type: Number,
    required: true,
  },
  status: {
    type: String,
    enum: Object.values(constants.ORDER_STATUS),
    default: constants.ORDER_STATUS.PENDING,
  },
  paymentStatus: {
    type: String,
    enum: Object.values(constants.PAYMENT_STATUS),
    default: constants.PAYMENT_STATUS.PENDING,
  },
  paymentId: {
    type: String, // Payment gateway transaction ID
  },
  fulfillmentStatus: {
    type: String,
    enum: Object.values(constants.FULFILLMENT_STATUS),
    default: constants.FULFILLMENT_STATUS.PENDING,
  },
  luluOrderId: {
    type: String, // Lulu order ID
  },
  shippingAddress: {
    name: String,
    street: String,
    city: String,
    state: String,
    zip: String,
    country: String,
  },
  customerEmail: {
    type: String,
    required: true,
  },
}, {
  timestamps: true,
});

// Generate order number before saving
orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    this.orderNumber = `ORD-${timestamp}-${random}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
