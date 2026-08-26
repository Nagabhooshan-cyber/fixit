const express  = require('express');
const router   = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const {
  createBooking, getMyBookings, getProviderBookings, getBooking, updateStatus, cancelBooking, requestEndOtp, rescheduleBooking, autoMatchProvider, markBookingPaid
} = require('../controllers/booking.controller');

router.post('/',               protect, authorize('customer'), createBooking);
router.post('/auto-match',     protect, authorize('customer'), autoMatchProvider);
router.get('/my',              protect, authorize('customer'), getMyBookings);
router.get('/provider',        protect, authorize('provider'), getProviderBookings);
router.get('/:id',             protect, getBooking);
router.put('/:id/status',      protect, authorize('provider'), updateStatus);
router.post('/:id/request-end-otp', protect, authorize('provider'), requestEndOtp);
router.put('/:id/mark-paid',   protect, authorize('provider'), markBookingPaid);
router.put('/:id/cancel',      protect, authorize('customer'), cancelBooking);
router.put('/:id/reschedule',  protect, authorize('customer'), rescheduleBooking);

module.exports = router;
