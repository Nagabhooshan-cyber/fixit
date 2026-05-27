const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const { getServices, createService, updateService, deleteService } = require('../controllers/services.controller');

router.get('/', getServices);

// Admin only routes
router.use(protect, authorize('admin'));
router.post('/', createService);
router.put('/:id', updateService);
router.delete('/:id', deleteService);

module.exports = router;
