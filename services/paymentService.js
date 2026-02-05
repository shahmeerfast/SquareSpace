const axios = require('axios');
const { AppError } = require('../utils/errorHandler');

/**
 * Payment Service
 * Handles payment processing (example with Stripe - adjust for your payment provider)
 */
class PaymentService {
  constructor() {
    this.apiKey = process.env.PAYMENT_API_KEY;
    this.webhookSecret = process.env.PAYMENT_WEBHOOK_SECRET;
    // Adjust base URL for your payment provider
    this.apiUrl = process.env.PAYMENT_API_URL || 'https://api.stripe.com/v1';
    this.client = axios.create({
      baseURL: this.apiUrl,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      timeout: 10000,
    });
  }

  /**
   * Create a payment intent
   * @param {number} amount - Amount in cents
   * @param {string} currency - Currency code (default: USD)
   * @param {object} metadata - Additional metadata
   */
  async createPaymentIntent(amount, currency = 'usd', metadata = {}) {
    try {
      const params = new URLSearchParams({
        amount: amount.toString(),
        currency,
        ...Object.keys(metadata).reduce((acc, key) => {
          acc[`metadata[${key}]`] = metadata[key];
          return acc;
        }, {}),
      });

      const response = await this.client.post('/payment_intents', params.toString());
      return response.data;
    } catch (error) {
      console.error('Payment Intent Creation Error:', error.message);
      throw new AppError('Failed to create payment intent', 500);
    }
  }

  /**
   * Verify payment webhook signature
   * @param {string} signature - Webhook signature
   * @param {string} payload - Raw request body
   */
  verifyWebhookSignature(signature, payload) {
    // Implement webhook signature verification based on your payment provider
    // This is a placeholder - adjust for Stripe, PayPal, etc.
    try {
      // Example for Stripe:
      // const stripe = require('stripe')(this.apiKey);
      // return stripe.webhooks.constructEvent(payload, signature, this.webhookSecret);
      return true; // Placeholder
    } catch (error) {
      throw new AppError('Invalid webhook signature', 401);
    }
  }

  /**
   * Process payment
   * @param {string} paymentIntentId - Payment intent ID
   */
  async confirmPayment(paymentIntentId) {
    try {
      const response = await this.client.post(`/payment_intents/${paymentIntentId}/confirm`);
      return response.data;
    } catch (error) {
      throw new AppError('Payment confirmation failed', 500);
    }
  }

  /**
   * Refund a payment
   * @param {string} paymentId - Payment ID
   * @param {number} amount - Amount to refund (optional, full refund if not provided)
   */
  async refundPayment(paymentId, amount = null) {
    try {
      const params = new URLSearchParams({
        payment_intent: paymentId,
      });
      if (amount) {
        params.append('amount', amount.toString());
      }

      const response = await this.client.post('/refunds', params.toString());
      return response.data;
    } catch (error) {
      throw new AppError('Refund failed', 500);
    }
  }
}

module.exports = new PaymentService();
