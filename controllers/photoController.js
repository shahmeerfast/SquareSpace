const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../utils/errorHandler');
const Photo = require('../models/Photo');
const mongoose = require('mongoose');
const path = require('path');
const fs = require('fs');

/**
 * @desc    Upload photo
 * @route   POST /api/photos/upload
 * @access  Public
 */
exports.uploadPhoto = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please upload a photo', 400));
  }

  const { sessionId, userId } = req.body;

  if (!sessionId && !userId) {
    return next(new AppError('Session ID or User ID is required', 400));
  }

  const photo = await Photo.create({
    userId: userId || sessionId,
    filename: req.file.filename,
    originalName: req.file.originalname,
    path: req.file.path,
    size: req.file.size,
    mimeType: req.file.mimetype,
    status: 'uploaded',
  });

  res.status(201).json({
    success: true,
    data: {
      id: photo._id,
      filename: photo.filename,
      originalName: photo.originalName,
      size: photo.size,
      url: `/uploads/${photo.filename}`,
    },
  });
});

/**
 * @desc    Get uploaded photos for session/user
 * @route   GET /api/photos
 * @access  Public
 */
exports.getPhotos = asyncHandler(async (req, res, next) => {
  const { sessionId, userId } = req.query;

  if (!sessionId && !userId) {
    return next(new AppError('Session ID or User ID is required', 400));
  }

  const query = userId ? { userId } : { userId: sessionId };
  const photos = await Photo.find(query).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: photos.length,
    data: photos.map(photo => ({
      id: photo._id,
      filename: photo.filename,
      originalName: photo.originalName,
      size: photo.size,
      url: `/uploads/${photo.filename}`,
      status: photo.status,
      createdAt: photo.createdAt,
    })),
  });
});

/**
 * @desc    Get single photo
 * @route   GET /api/photos/:id
 * @access  Public
 */
exports.getPhoto = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  // Validate ObjectId format
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid photo ID format', 400));
  }

  const photo = await Photo.findById(id);

  if (!photo) {
    return next(new AppError('Photo not found', 404));
  }

  res.status(200).json({
    success: true,
    data: {
      id: photo._id,
      filename: photo.filename,
      originalName: photo.originalName,
      size: photo.size,
      url: `/uploads/${photo.filename}`,
      status: photo.status,
      createdAt: photo.createdAt,
    },
  });
});

/**
 * @desc    Delete photo
 * @route   DELETE /api/photos/:id
 * @access  Public
 */
exports.deletePhoto = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  // Validate ObjectId format
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid photo ID format', 400));
  }

  const photo = await Photo.findById(id);

  if (!photo) {
    return next(new AppError('Photo not found', 404));
  }

  // Delete file from filesystem
  const filePath = path.join(process.cwd(), photo.path);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  await photo.deleteOne();

  res.status(200).json({
    success: true,
    data: {},
  });
});

/**
 * @desc    Serve photo file
 * @route   GET /api/photos/:id/file
 * @access  Public
 */
exports.getPhotoFile = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  // Validate ObjectId format
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new AppError('Invalid photo ID format', 400));
  }

  const photo = await Photo.findById(id);

  if (!photo) {
    return next(new AppError('Photo not found', 404));
  }

  const filePath = path.join(process.cwd(), photo.path);
  
  if (!fs.existsSync(filePath)) {
    return next(new AppError('Photo file not found', 404));
  }

  res.sendFile(path.resolve(filePath));
});
