const Review  = require('../models/Review.model');
const Booking = require('../models/Booking.model');

// POST /api/reviews — customer submits review after completed booking
const createReview = async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body;
    const booking = await Booking.findById(bookingId);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    if (booking.status !== 'completed') return res.status(400).json({ message: 'Can only review completed bookings' });
    if (String(booking.customer) !== String(req.user._id)) return res.status(403).json({ message: 'Not your booking' });

    const review = await Review.create({
      booking:  bookingId,
      customer: req.user._id,
      provider: booking.provider,
      rating,
      comment,
    });
    res.status(201).json({ review });
  } catch (err) {
    if (err.code === 11000) return res.status(400).json({ message: 'You already reviewed this booking' });
    res.status(500).json({ message: err.message });
  }
};

// GET /api/reviews/provider/:providerId — get all reviews for a provider
const getProviderReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ provider: req.params.providerId })
      .populate('customer', 'name avatar')
      .sort({ createdAt: -1 })
      .limit(20);
    res.json({ reviews });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

module.exports = { createReview, getProviderReviews };
