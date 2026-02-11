const mongoose = require('mongoose');
const constants = require('../config/constants');

const magazineSchema = new mongoose.Schema({
  flipbookId: {
    type: String,
    required: true,
    unique: true,
  },
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
  },
  coverImage: {
    type: String,
  },
  embedUrl: {
    type: String,
    required: true,
  },
  secureEmbedUrl: {
    type: String, // URL that requires authentication
  },
  digitalPrice: {
    type: Number,
    default: 2.99,
  },
  printPrice: {
    type: Number,
    default: 14.99,
  },
  shippingFee: {
    type: Number,
    default: 4.99,
  },
  isPaid: {
    type: Boolean,
    default: true,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed,
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Magazine', magazineSchema);
