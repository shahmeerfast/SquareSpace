const express = require('express');
const router = express.Router();
const {
  syncMagazines,
  getMagazines,
  getMagazine,
  getEmbedUrl,
  verifyAccess,
} = require('../controllers/flipbookController');
const { protect } = require('../middleware/auth');

// Public routes
router.get('/magazines', getMagazines);
router.get('/magazines/:id', getMagazine);
router.get('/magazines/:id/embed', getEmbedUrl);
router.post('/magazines/:id/verify', verifyAccess);

// Admin routes
router.post('/sync', protect, syncMagazines);

module.exports = router;
