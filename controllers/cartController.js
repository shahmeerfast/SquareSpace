const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../utils/errorHandler');
const Cart = require('../models/Cart');
const Magazine = require('../models/Magazine');
const Photo = require('../models/Photo');
const constants = require('../config/constants');

/**
 * @desc    Get or create cart
 * @route   GET /api/cart
 * @access  Public
 */
exports.getCart = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.query;

  if (!sessionId) {
    return next(new AppError('Session ID is required', 400));
  }

  let cart = await Cart.findOne({ sessionId });

  if (!cart) {
    cart = await Cart.create({ sessionId, items: [] });
  }

  // Populate product details
  await cart.populate('items.magazineId', 'title coverImage price');
  await cart.populate('items.photoIds', 'originalName filename');

  res.status(200).json({
    success: true,
    data: cart,
  });
});

/**
 * @desc    Add item to cart
 * @route   POST /api/cart/items
 * @access  Public
 */
exports.addToCart = asyncHandler(async (req, res, next) => {
  const { sessionId, productType, productId, quantity = 1, photoIds = [] } = req.body;

  if (!sessionId) {
    return next(new AppError('Session ID is required', 400));
  }

  if (!Object.values(constants.PRODUCT_TYPE).includes(productType)) {
    return next(new AppError('Invalid product type', 400));
  }

  let cart = await Cart.findOne({ sessionId });
  if (!cart) {
    cart = await Cart.create({ sessionId, items: [] });
  }

  // Validate product exists and get price
  let price = 0;
  if (productType === constants.PRODUCT_TYPE.MAGAZINE) {
    const magazine = await Magazine.findById(productId);
    if (!magazine || !magazine.isActive) {
      return next(new AppError('Magazine not found', 404));
    }
    price = magazine.price;
  } else if (productType === constants.PRODUCT_TYPE.PHOTO_PRINT || productType === constants.PRODUCT_TYPE.PHOTO_BOOK) {
    // Validate photos exist
    if (photoIds.length === 0) {
      return next(new AppError('Photo IDs are required for photo products', 400));
    }
    const photos = await Photo.find({ _id: { $in: photoIds } });
    if (photos.length !== photoIds.length) {
      return next(new AppError('One or more photos not found', 404));
    }
    // Set price based on product type (adjust as needed)
    price = productType === constants.PRODUCT_TYPE.PHOTO_PRINT ? 0.99 : 19.99;
  }

  // Check if item already exists in cart
  const existingItemIndex = cart.items.findIndex(
    (item) => item.productType === productType && 
              item.productId.toString() === productId &&
              JSON.stringify(item.photoIds.map(id => id.toString()).sort()) === JSON.stringify(photoIds.map(id => id.toString()).sort())
  );

  if (existingItemIndex > -1) {
    // Update quantity
    cart.items[existingItemIndex].quantity += quantity;
  } else {
    // Add new item
    cart.items.push({
      productType,
      productId,
      quantity,
      price,
      photoIds: productType !== constants.PRODUCT_TYPE.MAGAZINE ? photoIds : undefined,
      magazineId: productType === constants.PRODUCT_TYPE.MAGAZINE ? productId : undefined,
    });
  }

  await cart.save();
  await cart.populate('items.magazineId', 'title coverImage price');
  await cart.populate('items.photoIds', 'originalName filename');

  res.status(200).json({
    success: true,
    data: cart,
  });
});

/**
 * @desc    Update cart item quantity
 * @route   PUT /api/cart/items/:itemId
 * @access  Public
 */
exports.updateCartItem = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.query;
  const { quantity } = req.body;

  if (!sessionId) {
    return next(new AppError('Session ID is required', 400));
  }

  if (quantity < 1) {
    return next(new AppError('Quantity must be at least 1', 400));
  }

  const cart = await Cart.findOne({ sessionId });
  if (!cart) {
    return next(new AppError('Cart not found', 404));
  }

  const item = cart.items.id(req.params.itemId);
  if (!item) {
    return next(new AppError('Cart item not found', 404));
  }

  item.quantity = quantity;
  await cart.save();
  await cart.populate('items.magazineId', 'title coverImage price');
  await cart.populate('items.photoIds', 'originalName filename');

  res.status(200).json({
    success: true,
    data: cart,
  });
});

/**
 * @desc    Remove item from cart
 * @route   DELETE /api/cart/items/:itemId
 * @access  Public
 */
exports.removeFromCart = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.query;

  if (!sessionId) {
    return next(new AppError('Session ID is required', 400));
  }

  const cart = await Cart.findOne({ sessionId });
  if (!cart) {
    return next(new AppError('Cart not found', 404));
  }

  cart.items.id(req.params.itemId)?.remove();
  await cart.save();
  await cart.populate('items.magazineId', 'title coverImage price');
  await cart.populate('items.photoIds', 'originalName filename');

  res.status(200).json({
    success: true,
    data: cart,
  });
});

/**
 * @desc    Clear cart
 * @route   DELETE /api/cart
 * @access  Public
 */
exports.clearCart = asyncHandler(async (req, res, next) => {
  const { sessionId } = req.query;

  if (!sessionId) {
    return next(new AppError('Session ID is required', 400));
  }

  const cart = await Cart.findOne({ sessionId });
  if (!cart) {
    return next(new AppError('Cart not found', 404));
  }

  cart.items = [];
  await cart.save();

  res.status(200).json({
    success: true,
    data: cart,
  });
});
