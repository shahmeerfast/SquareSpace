const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../utils/errorHandler');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Magazine = require('../models/Magazine');
const Photo = require('../models/Photo');
const User = require('../models/User');
const paymentService = require('../services/paymentService');
const luluService = require('../services/luluService');
const constants = require('../config/constants');

/**
 * @desc    Create order from cart
 * @route   POST /api/orders
 * @access  Public
 */
exports.createOrder = asyncHandler(async (req, res, next) => {
  const { sessionId, userId, shippingAddress, customerEmail } = req.body;

  if (!sessionId) {
    return next(new AppError('Session ID is required', 400));
  }

  if (!customerEmail) {
    return next(new AppError('Customer email is required', 400));
  }

  // Get cart
  const cart = await Cart.findOne({ sessionId });
  if (!cart || cart.items.length === 0) {
    return next(new AppError('Cart is empty', 400));
  }

  // Prepare order items
  const orderItems = [];
  for (const item of cart.items) {
    let productName = '';
    
    if (item.productType === constants.PRODUCT_TYPE.MAGAZINE) {
      const magazine = await Magazine.findById(item.productId);
      productName = magazine?.title || 'Magazine';
    } else {
      productName = item.productType === constants.PRODUCT_TYPE.PHOTO_PRINT ? 'Photo Print' : 'Photo Book';
    }

    orderItems.push({
      productType: item.productType,
      productId: item.productId,
      productName,
      quantity: item.quantity,
      price: item.price,
      photoIds: item.photoIds || [],
      magazineId: item.productType === constants.PRODUCT_TYPE.MAGAZINE ? item.productId : undefined,
    });
  }

  // Calculate totals
  const subtotal = cart.total;
  const tax = subtotal * 0.1; // 10% tax (adjust as needed)
  const shipping = 5.99; // Fixed shipping (adjust as needed)
  const total = subtotal + tax + shipping;

  // Create order
  const order = await Order.create({
    userId: userId || undefined,
    sessionId,
    items: orderItems,
    subtotal,
    tax,
    shipping,
    total,
    shippingAddress,
    customerEmail,
  });

  res.status(201).json({
    success: true,
    data: order,
  });
});

/**
 * @desc    Get order by ID
 * @route   GET /api/orders/:id
 * @access  Public
 */
exports.getOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate('items.magazineId', 'title coverImage')
    .populate('items.photoIds', 'originalName filename');

  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  res.status(200).json({
    success: true,
    data: order,
  });
});

/**
 * @desc    Get orders by session or user
 * @route   GET /api/orders
 * @access  Public
 */
exports.getOrders = asyncHandler(async (req, res, next) => {
  const { sessionId, userId } = req.query;

  const query = {};
  if (sessionId) query.sessionId = sessionId;
  if (userId) query.userId = userId;

  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .populate('items.magazineId', 'title coverImage')
    .populate('items.photoIds', 'originalName filename');

  res.status(200).json({
    success: true,
    count: orders.length,
    data: orders,
  });
});

/**
 * @desc    Process payment and fulfill order
 * @route   POST /api/orders/:id/pay
 * @access  Public
 */
exports.processPayment = asyncHandler(async (req, res, next) => {
  const { paymentIntentId, paymentMethodId } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  if (order.paymentStatus === constants.PAYMENT_STATUS.COMPLETED) {
    return next(new AppError('Order already paid', 400));
  }

  // Process payment (adjust based on your payment provider)
  try {
    // For demo purposes - implement actual payment processing
    // const payment = await paymentService.confirmPayment(paymentIntentId);
    
    // Update order payment status
    order.paymentStatus = constants.PAYMENT_STATUS.COMPLETED;
    order.status = constants.ORDER_STATUS.PAID;
    order.paymentId = paymentIntentId || 'demo-payment-id';
    await order.save();

    // Handle fulfillment based on product types
    await fulfillOrder(order);

    // If user exists, add purchased magazines to their account
    if (order.userId) {
      const user = await User.findById(order.userId);
      if (user) {
        for (const item of order.items) {
          if (item.productType === constants.PRODUCT_TYPE.MAGAZINE && item.magazineId) {
            const magazine = await Magazine.findById(item.magazineId);
            if (magazine && !user.purchasedMagazines.some(pm => pm.magazineId.toString() === item.magazineId.toString())) {
              user.purchasedMagazines.push({
                magazineId: item.magazineId,
                purchasedAt: new Date(),
                embedUrl: magazine.secureEmbedUrl || magazine.embedUrl,
              });
            }
          }
        }
        await user.save();
      }
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    order.paymentStatus = constants.PAYMENT_STATUS.FAILED;
    await order.save();
    return next(new AppError('Payment processing failed', 500));
  }
});

/**
 * Helper function to fulfill order
 */
async function fulfillOrder(order) {
  // Separate photo products from magazines
  const photoItems = order.items.filter(
    item => item.productType === constants.PRODUCT_TYPE.PHOTO_PRINT || 
            item.productType === constants.PRODUCT_TYPE.PHOTO_BOOK
  );

  if (photoItems.length > 0) {
    // Send to Lulu for printing
    try {
      const luluOrder = await luluService.createPrintOrder({
        orderNumber: order.orderNumber,
        items: photoItems,
        shippingAddress: order.shippingAddress,
        customerEmail: order.customerEmail,
      });

      order.luluOrderId = luluOrder.id || luluOrder.order_id || luluOrder.print_job_id;
      order.fulfillmentStatus = constants.FULFILLMENT_STATUS.SENT_TO_PRINTER;
      order.status = constants.ORDER_STATUS.PROCESSING;

      // Update photo statuses
      for (const item of photoItems) {
        await Photo.updateMany(
          { _id: { $in: item.photoIds } },
          { 
            status: 'sent_to_printer',
            orderId: order._id,
            luluProductId: luluOrder.id || luluOrder.order_id || luluOrder.print_job_id,
          }
        );
      }
    } catch (error) {
      console.error('Lulu fulfillment error:', error);
      // Don't fail the order, but log the error
    }
  }

  await order.save();
}

/**
 * @desc    Handle payment webhook
 * @route   POST /api/orders/webhook
 * @access  Public (but should verify signature)
 */
exports.handlePaymentWebhook = asyncHandler(async (req, res, next) => {
  const signature = req.headers['x-signature'] || req.headers['stripe-signature'];
  const payload = JSON.stringify(req.body);

  // Verify webhook signature
  try {
    paymentService.verifyWebhookSignature(signature, payload);
  } catch (error) {
    return next(new AppError('Invalid webhook signature', 401));
  }

  const event = req.body;

  // Handle different event types
  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object;
    const order = await Order.findOne({ paymentId: paymentIntent.id });

    if (order && order.paymentStatus !== constants.PAYMENT_STATUS.COMPLETED) {
      order.paymentStatus = constants.PAYMENT_STATUS.COMPLETED;
      order.status = constants.ORDER_STATUS.PAID;
      await order.save();
      await fulfillOrder(order);
    }
  }

  res.status(200).json({ received: true });
});

/**
 * @desc    Update order fulfillment status
 * @route   PUT /api/orders/:id/fulfillment
 * @access  Admin
 */
exports.updateFulfillmentStatus = asyncHandler(async (req, res, next) => {
  const { fulfillmentStatus, luluOrderId } = req.body;

  const order = await Order.findById(req.params.id);
  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  if (fulfillmentStatus) {
    if (!Object.values(constants.FULFILLMENT_STATUS).includes(fulfillmentStatus)) {
      return next(new AppError('Invalid fulfillment status', 400));
    }
    order.fulfillmentStatus = fulfillmentStatus;

    // Update order status based on fulfillment
    if (fulfillmentStatus === constants.FULFILLMENT_STATUS.SHIPPED) {
      order.status = constants.ORDER_STATUS.SHIPPED;
    } else if (fulfillmentStatus === constants.FULFILLMENT_STATUS.DELIVERED) {
      order.status = constants.ORDER_STATUS.FULFILLED;
    }
  }

  if (luluOrderId) {
    order.luluOrderId = luluOrderId;
  }

  await order.save();

  res.status(200).json({
    success: true,
    data: order,
  });
});
