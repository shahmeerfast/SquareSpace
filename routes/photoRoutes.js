const express = require('express');
const router = express.Router();
const upload = require('../middleware/upload');
const {
  uploadPhoto,
  getPhotos,
  getPhoto,
  deletePhoto,
  getPhotoFile,
} = require('../controllers/photoController');

// Photo upload route (must be before /:id routes)
router.post('/upload', upload.single('photo'), uploadPhoto);

// Reject GET requests to /upload (should use POST)
router.get('/upload', (req, res, next) => {
  return res.status(405).json({
    success: false,
    error: 'Method not allowed. Use POST /api/photos/upload to upload photos.',
  });
});

// Get photos
router.get('/', getPhotos);
router.get('/:id/file', getPhotoFile);
router.get('/:id', getPhoto);

// Delete photo
router.delete('/:id', deletePhoto);

module.exports = router;
