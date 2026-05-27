const express = require('express');
const router = express.Router();
const { getSettings, updateSettings, sendSupportMessage } = require('../controllers/settings.controller');
const { protect, authorize } = require('../middleware/auth.middleware');

// Public route to fetch settings
router.get('/', getSettings);

// Public route to send support contact email
router.post('/contact', sendSupportMessage);

// Admin-only route to update settings
router.put('/', protect, authorize('admin'), updateSettings);

module.exports = router;
