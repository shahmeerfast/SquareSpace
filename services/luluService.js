const axios = require('axios');
const { AppError } = require('../utils/errorHandler');

/**
 * Lulu API Service
 * Handles all interactions with Lulu API for printing and fulfillment
 */
class LuluService {
  constructor() {
    this.apiKey = process.env.LULU_API_KEY;
    this.apiUrl = process.env.LULU_API_URL || 'https://api.lulu.com';
    this.client = axios.create({
      baseURL: this.apiUrl,
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000, // Longer timeout for file uploads
    });
  }

  /**
   * Upload a photo to Lulu
   * @param {string} photoPath - Local path to the photo file
   * @param {object} metadata - Photo metadata
   */
  async uploadPhoto(photoPath, metadata = {}) {
    try {
      const FormData = require('form-data');
      const fs = require('fs');
      const form = new FormData();

      form.append('file', fs.createReadStream(photoPath));
      if (Object.keys(metadata).length > 0) {
        form.append('metadata', JSON.stringify(metadata));
      }

      const response = await this.client.post('/print-jobs/files', form, {
        headers: form.getHeaders(),
      });

      return response.data;
    } catch (error) {
      console.error('Lulu Upload Error:', error.response?.data || error.message);
      throw new AppError('Failed to upload photo to Lulu', 500);
    }
  }

  /**
   * Create a print order in Lulu
   * @param {object} orderData - Order details
   */
  async createPrintOrder(orderData) {
    try {
      const payload = {
        line_items: orderData.items.map(item => {
          let podPackageId = item.specifications?.packageId || 'standard';
          let productType = item.productType;

          if (item.productType === 'magazine') {
            productType = 'magazine';
            podPackageId = 'US_MAG_850X1100_BW_STANDARD_60_GLOSS_COVER'; // Standard Lulu Magazine Spec
          } else if (item.productType === 'photo_print') {
            productType = 'photo_print';
          } else {
            productType = 'photo_book';
          }

          return {
            product_type: productType,
            page_count: item.pageCount || (item.photoIds?.length || 1),
            quantity: item.quantity,
            pod_package_id: podPackageId,
          };
        }),
        shipping_address: {
          name: orderData.shippingAddress.name,
          street1: orderData.shippingAddress.street,
          city: orderData.shippingAddress.city,
          state_code: orderData.shippingAddress.state,
          postal_code: orderData.shippingAddress.zip,
          country_code: orderData.shippingAddress.country || 'US',
        },
        contact_email: orderData.customerEmail,
        external_order_id: orderData.orderNumber,
      };

      const response = await this.client.post('/print-jobs', payload);
      return response.data;
    } catch (error) {
      console.error('Lulu Order Creation Error:', error.response?.data || error.message);
      throw new AppError('Failed to create order in Lulu', 500);
    }
  }

  /**
   * Get order status from Lulu
   * @param {string} luluOrderId - Lulu order ID
   */
  async getOrderStatus(luluOrderId) {
    try {
      const response = await this.client.get(`/print-jobs/${luluOrderId}`);
      return response.data;
    } catch (error) {
      if (error.response?.status === 404) {
        throw new AppError('Order not found in Lulu', 404);
      }
      console.error('Lulu Order Status Error:', error.response?.data || error.message);
      throw new AppError('Failed to get order status from Lulu', 500);
    }
  }

  /**
   * Get fulfillment status
   * @param {string} luluOrderId - Lulu order ID
   */
  async getFulfillmentStatus(luluOrderId) {
    try {
      const response = await this.client.get(`/print-jobs/${luluOrderId}/status`);
      return response.data;
    } catch (error) {
      console.error('Lulu Fulfillment Status Error:', error.response?.data || error.message);
      throw new AppError('Failed to get fulfillment status', 500);
    }
  }

  /**
   * Cancel an order
   * @param {string} luluOrderId - Lulu order ID
   */
  async cancelOrder(luluOrderId) {
    try {
      const response = await this.client.post(`/print-jobs/${luluOrderId}/cancel`);
      return response.data;
    } catch (error) {
      console.error('Lulu Cancel Order Error:', error.response?.data || error.message);
      throw new AppError('Failed to cancel order in Lulu', 500);
    }
  }
}

module.exports = new LuluService();
