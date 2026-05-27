const express  = require('express');
const router   = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const { createOrder, verifyPayment, releasePayment } = require('../controllers/payment.controller');

router.post('/create-order',          protect, authorize('customer'), createOrder);
router.post('/verify',                protect, verifyPayment);
router.post('/release/:bookingId',    protect, authorize('admin'),    releasePayment);

module.exports = router;
