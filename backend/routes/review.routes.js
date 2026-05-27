const express = require('express');
const router  = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const { createReview, getProviderReviews } = require('../controllers/review.controller');

router.post('/',                    protect, authorize('customer'), createReview);
router.get('/provider/:providerId', getProviderReviews);

module.exports = router;
