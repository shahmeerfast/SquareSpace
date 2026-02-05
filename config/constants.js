/**
 * Application constants
 */

module.exports = {
  // Order statuses
  ORDER_STATUS: {
    PENDING: 'pending',
    PAID: 'paid',
    PROCESSING: 'processing',
    FULFILLED: 'fulfilled',
    SHIPPED: 'shipped',
    CANCELLED: 'cancelled',
  },

  // Product types
  PRODUCT_TYPE: {
    MAGAZINE: 'magazine',
    PHOTO_PRINT: 'photo_print',
    PHOTO_BOOK: 'photo_book',
  },

  // Payment statuses
  PAYMENT_STATUS: {
    PENDING: 'pending',
    COMPLETED: 'completed',
    FAILED: 'failed',
    REFUNDED: 'refunded',
  },

  // Fulfillment statuses
  FULFILLMENT_STATUS: {
    PENDING: 'pending',
    SENT_TO_PRINTER: 'sent_to_printer',
    IN_PRODUCTION: 'in_production',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
  },

  // File upload limits
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE) || 10485760, // 10MB default
  ALLOWED_IMAGE_TYPES: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'],
};
