const mongoose = require('mongoose');

const photoSchema = new mongoose.Schema({
  userId: {
    type: String, // Can be session ID or user ID
    required: true,
  },
  filename: {
    type: String,
    required: true,
  },
  originalName: {
    type: String,
    required: true,
  },
  path: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  mimeType: {
    type: String,
    required: true,
  },
  width: {
    type: Number,
  },
  height: {
    type: Number,
  },
  orderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
  },
  luluProductId: {
    type: String, // Lulu product ID after submission
  },
  status: {
    type: String,
    enum: ['uploaded', 'in_cart', 'ordered', 'sent_to_printer', 'fulfilled'],
    default: 'uploaded',
  },
}, {
  timestamps: true,
});

module.exports = mongoose.model('Photo', photoSchema);
