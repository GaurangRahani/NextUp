const express = require('express');
const router = express.Router();
const {
  createBusiness,
  getCurrentBusiness,
  getPublicBusinesses,
  getDefaultBusiness,
  getBusinessById,
  updateBusiness,
  getBusinessDashboard,
} = require('../controllers/business.controller');
const authenticate = require('../middleware/auth');
const authorize = require('../middleware/authorize');

// Public routes for kiosks & customers
router.get('/public', getPublicBusinesses);
router.get('/default', getDefaultBusiness);

// M11: Business Dashboard (admin only) — registered before '/:id'
router.get('/dashboard/summary', authenticate, authorize('admin'), getBusinessDashboard);

router.get('/:id', getBusinessById);

// Protected routes
router.use(authenticate);
router.get('/', getCurrentBusiness);
router.post('/', authorize('admin'), createBusiness);
router.put('/:id', authorize('admin'), updateBusiness);

module.exports = router;
