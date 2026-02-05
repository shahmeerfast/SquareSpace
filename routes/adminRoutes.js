const express = require('express');
const router = express.Router();
const {
  getDashboard,
  getAllOrders,
  getOrder,
  getAllPhotos,
  getAllMagazines,
  syncFulfillmentStatus,
  getApiHealth,
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');

// All admin routes require authentication
router.use(protect);

router.get('/dashboard', getDashboard);
router.get('/orders', getAllOrders);
router.get('/orders/:id', getOrder);
router.get('/photos', getAllPhotos);
router.get('/magazines', getAllMagazines);
router.post('/orders/:id/sync-fulfillment', syncFulfillmentStatus);
router.get('/health', getApiHealth);

module.exports = router;
