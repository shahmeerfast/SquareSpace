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
  price: {
    type: Number,
    required: true,
    default: 0,
  },
  isPaid: {
    type: Boolean,
    default: false,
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
