const razorpay = require('../config/razorpay');
const Booking  = require('../models/Booking.model');
const crypto   = require('crypto');
const { calculateBookingPricing, toPaise } = require('../utils/pricing');

// POST /api/payments/create-order
// Creates a Razorpay order before showing checkout
const createOrder = async (req, res) => {
  try {
    const { bookingId } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (String(booking.customer) !== String(req.user._id))
      return res.status(403).json({ message: 'Not your booking' });

    const pricing = calculateBookingPricing(booking.amount, booking.paymentMode);
    booking.platformFee = pricing.platformFee;
    booking.amountToReceive = pricing.amountToReceive;
    booking.paymentProcessingFee = pricing.paymentProcessingFee;
    if (booking.paymentMode === 'token_deposit') {
      booking.tokenPaidAmount = pricing.finalPaidAmount;
      booking.finalPaidAmount = 0;
    } else {
      booking.finalPaidAmount = pricing.finalPaidAmount;
      booking.tokenPaidAmount = 0;
    }
    booking.balanceDue = pricing.balanceDue;

    const order = await razorpay.orders.create({
      amount:   toPaise(pricing.finalPaidAmount),
      currency: 'INR',
      receipt:  `fixit_${bookingId}`,
      notes:    {
        bookingId: String(bookingId),
        baseAmount: String(pricing.amount),
        platformFee: String(pricing.platformFee),
        processingFee: String(pricing.paymentProcessingFee),
        finalPaidAmount: String(pricing.finalPaidAmount),
      },
    });

    // Save Razorpay order ID to booking
    booking.razorpayOrderId = order.id;
    await booking.save();

    res.json({
      orderId:   order.id,
      amount:    order.amount,
      currency:  order.currency,
      keyId:     process.env.RAZORPAY_KEY_ID,
      bookingId: bookingId,
      pricing,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/payments/verify
// Verifies payment signature after Razorpay checkout completes
const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, bookingId } = req.body;

    // Verify signature using HMAC SHA256
    const body      = razorpay_order_id + '|' + razorpay_payment_id;
    const expected  = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expected !== razorpay_signature)
      return res.status(400).json({ message: 'Payment verification failed — invalid signature' });

    const existingBooking = await Booking.findById(bookingId);
    if (!existingBooking) return res.status(404).json({ message: 'Booking not found' });
    if (existingBooking.razorpayOrderId !== razorpay_order_id) {
      return res.status(400).json({ message: 'Payment verification failed - order mismatch' });
    }

    // Mark booking as paid
    const booking = await Booking.findByIdAndUpdate(bookingId, {
      razorpayPaymentId: razorpay_payment_id,
      paymentStatus:     'paid',
    }, { new: true })
      .populate('customer')
      .populate({ path: 'provider', populate: { path: 'user' } });

    // Send confirmation emails (for upfront and token_deposit modes) + invoice email
    const { sendBookingConfirmationEmail, sendProviderInvitationEmail, sendInvoiceEmail, sendAdminTransactionNotification } = require('../utils/email');
    if (booking && booking.customer) {
      // Send booking confirmation to customer
      sendBookingConfirmationEmail(booking.customer, booking).catch(console.error);
      // Send provider invitation to provider
      if (booking.provider && booking.provider.user) {
        sendProviderInvitationEmail(booking.provider.user, booking).catch(console.error);
      }
      // Send invoice email
      sendInvoiceEmail(booking.customer, booking).catch(console.error);
      sendAdminTransactionNotification(booking).catch(console.error);
    }

    res.json({ message: 'Payment verified successfully', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/payments/release/:bookingId
// Admin/system releases payment to provider after service completion
const releasePayment = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status !== 'completed')
      return res.status(400).json({ message: 'Payment released only after service completion' });

    booking.paymentStatus = 'released';
    await booking.save();

    res.json({ message: 'Payment released to provider', booking });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createOrder, verifyPayment, releasePayment };
