const Booking  = require('../models/Booking.model');
const Provider = require('../models/Provider.model');
const AppRevenue = require('../models/AppRevenue.model');
const CancellationPolicy = require('../models/CancellationPolicy.model');
const razorpay = require('../config/razorpay');
const { calculateBookingPricing, toPaise } = require('../utils/pricing');

const recordCompletedBookingLedger = async (booking) => {
  const isUpfront = booking.paymentMode === 'upfront';
  const fee = booking.platformFee || 0;
  const providerUpdate = isUpfront
    ? { $inc: { upfrontEarnings: booking.amount || 0 } }
    : { $inc: { directEarnings: (booking.amount || 0) + fee, platformFeesOwed: fee } };
  const revenueField = isUpfront ? 'platformFeeUpfront' : 'platformFeeDirect';

  await Promise.all([
    Provider.findByIdAndUpdate(booking.provider._id || booking.provider, providerUpdate),
    AppRevenue.findOneAndUpdate({}, { $inc: { [revenueField]: fee } }, { upsert: true }),
  ]);
};

// POST /api/bookings — customer creates a booking
const createBooking = async (req, res) => {
  try {
    const { providerId, service, subService, subServices, hours, description, scheduledAt, address, location, amount, paymentMode } = req.body;

    const provider = await Provider.findById(providerId);
    if (!provider) return res.status(404).json({ message: 'Provider not found' });
    if (!provider.isAvailable) return res.status(400).json({ message: 'Provider is not available' });

    const startOtp = Math.floor(1000 + Math.random() * 9000).toString();
    const endOtp = Math.floor(1000 + Math.random() * 9000).toString();

    const pricing = calculateBookingPricing(amount, paymentMode || 'upfront');

    const booking = await Booking.create({
      customer:    req.user._id,
      provider:    providerId,
      service,
      subService:  subService || (subServices && subServices[0] ? subServices[0].name : ''),
      subServices: subServices || (subService ? [{ name: subService, price: amount, qty: 1 }] : []),
      hours:       hours || 1,
      description,
      scheduledAt,
      address,
      location,
      amount: pricing.amount,
      platformFee: pricing.platformFee,
      amountToReceive: pricing.amountToReceive,
      paymentProcessingFee: pricing.paymentProcessingFee,
      finalPaidAmount: paymentMode === 'upfront' ? pricing.finalPaidAmount : 0,
      tokenPaidAmount: paymentMode === 'token_deposit' ? pricing.finalPaidAmount : 0,
      balanceDue: pricing.balanceDue || 0,
      paymentMode: paymentMode || 'upfront',
      startOtp,
      endOtp,
    });

    await booking.populate([
      { path: 'customer', select: 'name email phone' },
      { path: 'provider', populate: { path: 'user', select: 'name email phone' } }
    ]);

    // Only send confirmation emails for post_service mode (no payment required)
    // For upfront and token_deposit, emails will be sent after successful payment verification
    if (paymentMode === 'post_service') {
      const { sendBookingConfirmationEmail, sendProviderInvitationEmail } = require('../utils/email');
      if (booking.customer) sendBookingConfirmationEmail(booking.customer, booking).catch(console.error);
      if (booking.provider && booking.provider.user) sendProviderInvitationEmail(booking.provider.user, booking).catch(console.error);
    }

    res.status(201).json({ booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/bookings/my — customer sees their bookings
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ customer: req.user._id })
      .populate({ path: 'provider', populate: { path: 'user', select: 'name avatar phone' } })
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/bookings/provider — provider sees their bookings
const getProviderBookings = async (req, res) => {
  try {
    const provider = await Provider.findOne({ user: req.user._id });
    if (!provider) return res.status(404).json({ message: 'Provider profile not found' });

    const bookings = await Booking.find({ provider: provider._id })
      .populate('customer', 'name phone avatar')
      .sort({ createdAt: -1 });
    res.json({ bookings });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/bookings/:id — single booking details
const getBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer', 'name phone avatar')
      .populate({ path: 'provider', populate: { path: 'user', select: 'name phone avatar' } });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    res.json({ booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/bookings/:id/status — provider accepts/rejects, marks complete
const updateStatus = async (req, res) => {
  try {
    const { status, otp } = req.body;
    const booking = await Booking.findById(req.params.id)
      .populate('customer')
      .populate({ path: 'provider', populate: { path: 'user' } });
      
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const allowedTransitions = {
      pending:     ['accepted', 'rejected'],
      accepted:    ['in_progress', 'cancelled', 'rejected'],
      in_progress: ['completed'],
    };

    if (!allowedTransitions[booking.status]?.includes(status)) {
      return res.status(400).json({ message: `Cannot move from ${booking.status} to ${status}` });
    }

    // OTP Validations
    if (status === 'in_progress') {
      if (!otp || otp !== booking.startOtp) {
        return res.status(400).json({ message: 'Invalid Start OTP. Please ask the customer for the 4-digit code.' });
      }
    }
    if (status === 'completed') {
      if (!otp || otp !== booking.endOtp) {
        return res.status(400).json({ message: 'Invalid Completion OTP. Please ask the customer for the 4-digit code.' });
      }
    }

    booking.status = status;
    if (status === 'accepted')   booking.acceptedAt  = new Date();
    if (status === 'in_progress') booking.clockInTime = new Date();
    if (status === 'completed')  booking.completedAt = new Date();
    await booking.save();

    const { sendStatusUpdateEmail, sendJobAcceptedEmail, sendProviderEarningsEmail } = require('../utils/email');

    if (status === 'accepted') {
      if (booking.customer) {
        sendJobAcceptedEmail(booking.customer, booking, booking.startOtp).catch(console.error);
      }

    } else if (status === 'rejected') {
      booking.cancelledBy = 'provider';
      // If booking was previously accepted, penalise provider 2% of base amount.
      if (booking.acceptedAt) {
        const penalty = Math.round(booking.amount * 0.02);
        booking.providerPenalty = penalty;
        await booking.save();
        await Provider.findByIdAndUpdate(booking.provider._id, {
          $inc: { penaltyDeductions: penalty }
        });
        // Add penalty to app revenue
        await AppRevenue.findOneAndUpdate({}, { $inc: { penaltyRevenue: penalty } }, { upsert: true });
      }

      if (booking.paymentStatus === 'paid' && booking.razorpayPaymentId) {
        // Full refund to customer since provider rejected
        try {
          const refundVal = booking.paymentMode === 'token_deposit' ? booking.tokenPaidAmount : (booking.finalPaidAmount || booking.amountToReceive || ((booking.amount || 0) + (booking.platformFee || 0)));
          const totalRefundPaise = toPaise(refundVal);
          await razorpay.payments.refund(booking.razorpayPaymentId, { amount: totalRefundPaise });
          booking.paymentStatus = 'refunded';
          booking.refundAmount = refundVal;
          await booking.save();
          const { sendRefundEmail } = require('../utils/email');
          if (booking.customer) sendRefundEmail(booking.customer, booking).catch(console.error);
        } catch (refundErr) {
          console.error('Razorpay refund failed (provider rejection):', refundErr.message);
        }
      }

    } else if (status === 'completed') {
      await recordCompletedBookingLedger(booking);

      if (booking.customer) sendStatusUpdateEmail(booking.customer, booking, 'completed', 'customer');
      if (booking.provider && booking.provider.user) {
        sendStatusUpdateEmail(booking.provider.user, booking, 'completed', 'provider');
        sendProviderEarningsEmail(booking.provider.user, booking).catch(console.error);
      }

    } else if (status === 'in_progress') {
      if (booking.customer) sendStatusUpdateEmail(booking.customer, booking, 'in_progress', 'customer');
      if (booking.provider && booking.provider.user) sendStatusUpdateEmail(booking.provider.user, booking, 'in_progress', 'provider');
    }

    res.json({ booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/bookings/:id/request-end-otp
const requestEndOtp = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('customer');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status !== 'in_progress') return res.status(400).json({ message: 'Booking must be in progress to request completion OTP' });

    const { sendOtpEmail } = require('../utils/email');
    
    if (booking.customer) {
      sendOtpEmail(booking.customer, booking.endOtp, 'end', booking).catch(console.error);
    }
    
    res.json({ message: 'Completion OTP sent to customer successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/bookings/:id/mark-paid — provider marks a completed offline booking as paid
const markBookingPaid = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate('provider');
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (String(booking.provider._id || booking.provider) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to update this booking' });
    }
    if (booking.status !== 'completed') {
      return res.status(400).json({ message: 'Booking payment can only be marked after completion' });
    }
    if (booking.paymentStatus === 'paid') {
      return res.json({ message: 'Booking is already marked as paid', booking });
    }

    if (booking.paymentMode === 'post_service') {
      booking.finalPaidAmount = booking.amountToReceive || (booking.amount + booking.platformFee);
      booking.balanceDue = 0;
    } else if (booking.paymentMode === 'token_deposit') {
      const remaining = booking.balanceDue || ((booking.amountToReceive || 0) - (booking.tokenPaidAmount || 0));
      booking.finalPaidAmount = (booking.tokenPaidAmount || 0) + remaining;
      booking.balanceDue = 0;
    } else {
      return res.status(400).json({ message: 'Only pay-after or token deposit bookings can be marked paid manually' });
    }

    booking.paymentStatus = 'paid';
    await booking.save();
    res.json({ message: 'Booking marked as paid', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// DELETE /api/bookings/:id — customer cancels booking with cancellation policy logic
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('customer')
      .populate({ path: 'provider', populate: { path: 'user' } });
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (!['pending', 'accepted'].includes(booking.status))
      return res.status(400).json({ message: 'This booking cannot be cancelled at its current stage' });

    // Block cancellation for post-service jobs once accepted
    if (booking.status === 'accepted' && booking.paymentMode === 'post_service') {
      return res.status(400).json({ message: 'Post-service bookings cannot be cancelled after the provider has accepted. Please contact support.' });
    }

    booking.cancelledBy = 'customer';
    booking.status = 'cancelled';

    // Apply cancellation policy for accepted+upfront/token jobs
    if (booking.status === 'cancelled' && (booking.paymentMode === 'upfront' || booking.paymentMode === 'token_deposit') &&
        booking.paymentStatus === 'paid' && booking.razorpayPaymentId && booking.acceptedAt) {

      const policy = await CancellationPolicy.findOne() || { freeCancelHours: 24, penaltyPercent: 50 };

      const hoursUntilJob = (new Date(booking.scheduledAt) - new Date()) / (1000 * 60 * 60);
      const { sendRefundEmail } = require('../utils/email');
      const paidAmount = booking.paymentMode === 'token_deposit' ? booking.tokenPaidAmount : booking.finalPaidAmount;

      if (hoursUntilJob >= policy.freeCancelHours) {
        // Full refund — within free cancel window
        const totalRefundPaise = toPaise(paidAmount);
        try {
          await razorpay.payments.refund(booking.razorpayPaymentId, { amount: totalRefundPaise });
          booking.paymentStatus = 'refunded';
          booking.refundAmount = paidAmount;
          if (booking.customer) sendRefundEmail(booking.customer, booking).catch(console.error);
        } catch (e) { console.error('Refund failed:', e.message); }
      } else {
        // Partial refund — apply penalty
        const penaltyAmount = Math.round(booking.amount * (policy.penaltyPercent / 100));
        const refundAmount = Math.max(0, paidAmount - penaltyAmount);

        booking.cancellationPenalty = penaltyAmount;
        booking.refundAmount = refundAmount;

        if (refundAmount > 0) {
          try {
            await razorpay.payments.refund(booking.razorpayPaymentId, { amount: toPaise(refundAmount) });
            booking.paymentStatus = 'refunded';
          } catch (e) { console.error('Partial refund failed:', e.message); }
        } else {
          booking.paymentStatus = 'refunded';
        }

        await AppRevenue.findOneAndUpdate({}, { $inc: { cancellationRevenue: penaltyAmount } }, { upsert: true });

        if (booking.customer) sendRefundEmail(booking.customer, booking).catch(console.error);
      }
    } else if (booking.paymentStatus === 'paid' && (booking.paymentMode === 'upfront' || booking.paymentMode === 'token_deposit') && booking.razorpayPaymentId) {
      // Pending + paid — full refund, no penalty
      try {
        const paidAmount = booking.paymentMode === 'token_deposit' ? booking.tokenPaidAmount : booking.finalPaidAmount;
        const totalRefundPaise = toPaise(paidAmount);
        await razorpay.payments.refund(booking.razorpayPaymentId, { amount: totalRefundPaise });
        booking.paymentStatus = 'refunded';
        booking.refundAmount = paidAmount;
        const { sendRefundEmail } = require('../utils/email');
        if (booking.customer) sendRefundEmail(booking.customer, booking).catch(console.error);
      } catch (e) { console.error('Refund failed:', e.message); }
    }

    await booking.save();
    res.json({ message: 'Booking cancelled', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// PUT /api/bookings/:id/reschedule — customer reschedules a booking
const rescheduleBooking = async (req, res) => {
  try {
    const { newScheduledAt } = req.body;
    if (!newScheduledAt) {
      return res.status(400).json({ message: 'New schedule time is required' });
    }

    const booking = await Booking.findById(req.params.id)
      .populate('customer')
      .populate({ path: 'provider', populate: { path: 'user' } });

    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    
    // Ensure requesting user is the customer
    if (String(booking.customer._id || booking.customer) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Not authorized to reschedule this booking' });
    }

    // Allow rescheduling only for pending and accepted bookings
    if (!['pending', 'accepted'].includes(booking.status)) {
      return res.status(400).json({ message: 'Booking cannot be rescheduled at this stage' });
    }

    // Reschedule only if original job is at least 3 hours away
    const hoursUntilJob = (new Date(booking.scheduledAt) - new Date()) / (1000 * 60 * 60);
    if (hoursUntilJob < 3) {
      return res.status(400).json({ message: 'Cannot reschedule within 3 hours of the booking schedule' });
    }

    booking.scheduledAt = new Date(newScheduledAt);
    await booking.save();

    res.json({ message: 'Booking rescheduled successfully', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/bookings/auto-match — auto-assign nearest provider for a service
const autoMatchProvider = async (req, res) => {
  try {
    const { service, lat, lon } = req.body;
    if (!service || !lat || !lon) {
      return res.status(400).json({ message: 'Service type, latitude, and longitude are required' });
    }

    // Find closest online, approved, verified provider offering this service
    const provider = await Provider.findOne({
      isVerified: true,
      isAvailable: true,
      status: 'approved',
      'services.type': service,
      location: {
        $near: {
          $geometry: { type: "Point", coordinates: [parseFloat(lon), parseFloat(lat)] },
          $maxDistance: 25000 // 25 km max
        }
      }
    }).populate('user', 'name avatar phone email');

    if (!provider) {
      return res.status(404).json({ message: 'No available providers found in your area' });
    }

    res.json({ provider });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createBooking, getMyBookings, getProviderBookings, getBooking, updateStatus, cancelBooking, requestEndOtp, rescheduleBooking, autoMatchProvider, markBookingPaid };
