const express  = require('express');
const router   = express.Router();
const { protect, authorize } = require('../middleware/auth.middleware');
const {
  adminLogin, getStats, getUsers, getUserDetails, deleteUser,
  getProviders, getProviderDetails, verifyProvider, rejectProvider, deleteProvider,
  getBookings, getBookingById, adminUpdateBookingStatus, deleteBooking,
  settleProviderEarnings, getAppRevenue,
  getCancellationPolicy, updateCancellationPolicy,
} = require('../controllers/admin.controller');

router.post('/login', adminLogin); // No auth needed

router.use(protect, authorize('admin')); // All below require admin JWT

router.get('/stats',                       getStats);
router.get('/users',                       getUsers);
router.get('/users/:id',                   getUserDetails);
router.delete('/users/:id',                deleteUser);
router.get('/providers',                   getProviders);
router.get('/providers/:id',               getProviderDetails);
router.put('/providers/:id/verify',        verifyProvider);
router.put('/providers/:id/reject',        rejectProvider);
router.delete('/providers/:id',            deleteProvider);
router.post('/providers/:id/settle',       settleProviderEarnings);
router.get('/bookings',                    getBookings);
router.get('/bookings/:id',                getBookingById);
router.put('/bookings/:id/status',         adminUpdateBookingStatus);
router.delete('/bookings/:id',             deleteBooking);
router.get('/app-revenue',                 getAppRevenue);
router.get('/cancellation-policy',         getCancellationPolicy);
router.put('/cancellation-policy',         updateCancellationPolicy);

module.exports = router;
