const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../utils/errorHandler');
const flipbookService = require('../services/flipbookService');
const Magazine = require('../models/Magazine');
const User = require('../models/User');
const constants = require('../config/constants');

/**
 * @desc    Sync magazines from Flipbook API
 * @route   POST /api/flipbook/sync
 * @access  Admin
 */
exports.syncMagazines = asyncHandler(async (req, res, next) => {
  const raw = await flipbookService.getMagazines();
  console.log('Raw Heyzine response:', JSON.stringify(raw, null, 2));
  const flipbookMagazines = Array.isArray(raw) ? raw : [];
  console.log('Processed magazines list:', flipbookMagazines);
  
  const syncedMagazines = [];
  for (const mag of flipbookMagazines) {
    const magazine = await Magazine.findOneAndUpdate(
      { flipbookId: mag.id },
      {
        flipbookId: mag.id,
        title: mag.title || 'Untitled Magazine',
        description: mag.description,
        coverImage: mag.links?.thumbnail,
        embedUrl: mag.links?.base,
        price: mag.price || 0,
        isPaid: mag.isPaid || false,
        metadata: {
            pages: mag.pages,
            size: mag.size,
            date: mag.date,
            ...mag.metadata
        },
      },
      { upsert: true, new: true }
    );
    syncedMagazines.push(magazine);
  }

  res.status(200).json({
    success: true,
    count: syncedMagazines.length,
    data: syncedMagazines,
  });
});

/**
 * @desc    Get all available magazines
 * @route   GET /api/flipbook/magazines
 * @access  Public
 */
exports.getMagazines = asyncHandler(async (req, res, next) => {
  const magazines = await Magazine.find({ isActive: true }).select('-secureEmbedUrl');

  res.status(200).json({
    success: true,
    count: magazines.length,
    data: magazines,
  });
});

/**
 * @desc    Get single magazine
 * @route   GET /api/flipbook/magazines/:id
 * @access  Public
 */
exports.getMagazine = asyncHandler(async (req, res, next) => {
  const magazine = await Magazine.findById(req.params.id);

  if (!magazine || !magazine.isActive) {
    return next(new AppError('Magazine not found', 404));
  }

  // Don't return secure URL unless user has access
  const response = magazine.toObject();
  delete response.secureEmbedUrl;

  res.status(200).json({
    success: true,
    data: response,
  });
});

/**
 * @desc    Get embed URL for purchased magazine
 * @route   GET /api/flipbook/magazines/:id/embed
 * @access  Public (but requires valid session/user)
 */
exports.getEmbedUrl = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { sessionId, userId } = req.query;

  const magazine = await Magazine.findById(id);
  if (!magazine || !magazine.isActive) {
    return next(new AppError('Magazine not found', 404));
  }

  // Check if magazine requires payment
  if (magazine.isPaid) {
    // Verify user has purchased this magazine
    if (userId) {
      const user = await User.findById(userId);
      const purchased = user?.purchasedMagazines?.some(
        (pm) => pm.magazineId.toString() === id
      );

      if (!purchased) {
        return next(new AppError('Access denied. Please purchase this magazine first.', 403));
      }

      // Get secure embed URL
      const embedUrl = magazine.secureEmbedUrl || await flipbookService.getEmbedUrl(magazine.flipbookId, true);
      return res.status(200).json({
        success: true,
        data: { embedUrl },
      });
    }

    // Check order history for session
    const Order = require('../models/Order');
    const order = await Order.findOne({
      sessionId,
      'items.magazineId': id,
      paymentStatus: constants.PAYMENT_STATUS.COMPLETED,
    });

    if (!order) {
      return next(new AppError('Access denied. Please purchase this magazine first.', 403));
    }
  }

  // Free magazine or user has access
  const embedUrl = magazine.embedUrl || await flipbookService.getEmbedUrl(magazine.flipbookId, false);

  res.status(200).json({
    success: true,
    data: { embedUrl },
  });
});

/**
 * @desc    Verify magazine access
 * @route   POST /api/flipbook/magazines/:id/verify
 * @access  Public
 */
exports.verifyAccess = asyncHandler(async (req, res, next) => {
  const { id } = req.params;
  const { userId, sessionId } = req.body;

  const magazine = await Magazine.findById(id);
  if (!magazine) {
    return next(new AppError('Magazine not found', 404));
  }

  let hasAccess = !magazine.isPaid; // Free magazines have access

  if (magazine.isPaid) {
    if (userId) {
      const user = await User.findById(userId);
      hasAccess = user?.purchasedMagazines?.some(
        (pm) => pm.magazineId.toString() === id
      ) || false;
    } else if (sessionId) {
      const Order = require('../models/Order');
      const order = await Order.findOne({
        sessionId,
        'items.magazineId': id,
        paymentStatus: constants.PAYMENT_STATUS.COMPLETED,
      });
      hasAccess = !!order;
    }
  }

  res.status(200).json({
    success: true,
    data: { hasAccess },
  });
});
