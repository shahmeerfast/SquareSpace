const express = require('express');
const router = express.Router();
const {
  createOrder,
  getOrder,
  getOrders,
  processPayment,
  handlePaymentWebhook,
  updateFulfillmentStatus,
} = require('../controllers/orderController');
const { protect } = require('../middleware/auth');

// Public routes
router.get('/', getOrders);
router.get('/:id', getOrder);
router.post('/', createOrder);
router.post('/:id/pay', processPayment);

// Webhook (no auth, but should verify signature)
router.post('/webhook', handlePaymentWebhook);

// Admin routes
router.put('/:id/fulfillment', protect, updateFulfillmentStatus);

module.exports = router;
