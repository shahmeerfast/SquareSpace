const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../utils/errorHandler');
const Order = require('../models/Order');
const Photo = require('../models/Photo');
const Magazine = require('../models/Magazine');
const User = require('../models/User');
const flipbookService = require('../services/flipbookService');
const luluService = require('../services/luluService');

/**
 * @desc    Get admin dashboard stats
 * @route   GET /api/admin/dashboard
 * @access  Admin
 */
exports.getDashboard = asyncHandler(async (req, res, next) => {
  const [
    totalOrders,
    pendingOrders,
    totalPhotos,
    totalMagazines,
    recentOrders,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ status: 'pending' }),
    Photo.countDocuments(),
    Magazine.countDocuments({ isActive: true }),
    Order.find().sort({ createdAt: -1 }).limit(10).populate('items.magazineId', 'title'),
  ]);

  // Calculate revenue
  const revenueResult = await Order.aggregate([
    { $match: { paymentStatus: 'completed' } },
    { $group: { _id: null, total: { $sum: '$total' } } },
  ]);
  const totalRevenue = revenueResult[0]?.total || 0;

  res.status(200).json({
    success: true,
    data: {
      stats: {
        totalOrders,
        pendingOrders,
        totalPhotos,
        totalMagazines,
        totalRevenue,
      },
      recentOrders,
    },
  });
});

/**
 * @desc    Get all orders (admin)
 * @route   GET /api/admin/orders
 * @access  Admin
 */
exports.getAllOrders = asyncHandler(async (req, res, next) => {
  const { status, paymentStatus, fulfillmentStatus, page = 1, limit = 20 } = req.query;

  const query = {};
  if (status) query.status = status;
  if (paymentStatus) query.paymentStatus = paymentStatus;
  if (fulfillmentStatus) query.fulfillmentStatus = fulfillmentStatus;

  const orders = await Order.find(query)
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .populate('items.magazineId', 'title coverImage')
    .populate('items.photoIds', 'originalName filename');

  const total = await Order.countDocuments(query);

  res.status(200).json({
    success: true,
    count: orders.length,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / limit),
    data: orders,
  });
});

/**
 * @desc    Get single order (admin)
 * @route   GET /api/admin/orders/:id
 * @access  Admin
 */
exports.getOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id)
    .populate('items.magazineId', 'title coverImage price')
    .populate('items.photoIds', 'originalName filename size');

  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  res.status(200).json({
    success: true,
    data: order,
  });
});

/**
 * @desc    Get all photos (admin)
 * @route   GET /api/admin/photos
 * @access  Admin
 */
exports.getAllPhotos = asyncHandler(async (req, res, next) => {
  const { status, page = 1, limit = 50 } = req.query;

  const query = {};
  if (status) query.status = status;

  const photos = await Photo.find(query)
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit)
    .populate('orderId', 'orderNumber status');

  const total = await Photo.countDocuments(query);

  res.status(200).json({
    success: true,
    count: photos.length,
    total,
    page: parseInt(page),
    pages: Math.ceil(total / limit),
    data: photos,
  });
});

/**
 * @desc    Get all magazines (admin)
 * @route   GET /api/admin/magazines
 * @access  Admin
 */
exports.getAllMagazines = asyncHandler(async (req, res, next) => {
  const magazines = await Magazine.find().sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: magazines.length,
    data: magazines,
  });
});

/**
 * @desc    Sync Lulu fulfillment status
 * @route   POST /api/admin/orders/:id/sync-fulfillment
 * @access  Admin
 */
exports.syncFulfillmentStatus = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new AppError('Order not found', 404));
  }

  if (!order.luluOrderId) {
    return next(new AppError('Order does not have Lulu order ID', 400));
  }

  try {
    const fulfillmentStatus = await luluService.getFulfillmentStatus(order.luluOrderId);
    
    // Update order based on Lulu status
    if (fulfillmentStatus.status) {
      order.fulfillmentStatus = fulfillmentStatus.status;
      
      if (fulfillmentStatus.status === 'shipped') {
        order.status = 'shipped';
      } else if (fulfillmentStatus.status === 'delivered') {
        order.status = 'fulfilled';
      }
    }

    await order.save();

    res.status(200).json({
      success: true,
      data: {
        order,
        fulfillmentStatus,
      },
    });
  } catch (error) {
    return next(new AppError('Failed to sync fulfillment status', 500));
  }
});

/**
 * @desc    Get API health status
 * @route   GET /api/admin/health
 * @access  Admin
 */
exports.getApiHealth = asyncHandler(async (req, res, next) => {
  const health = {
    database: 'unknown',
    flipbook: 'unknown',
    lulu: 'unknown',
    timestamp: new Date().toISOString(),
  };

  // Check database
  try {
    const mongoose = require('mongoose');
    health.database = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  } catch (error) {
    health.database = 'error';
  }

  // Check Flipbook (Heyzine) API
  try {
    await flipbookService.getMagazines();
    health.flipbook = 'operational';
  } catch (error) {
    health.flipbook = 'error';
  }

  // Check Lulu API (lightweight check)
  health.lulu = process.env.LULU_API_KEY ? 'configured' : 'not_configured';

  res.status(200).json({
    success: true,
    data: health,
  });
});
