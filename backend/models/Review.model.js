const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  booking:  { type: mongoose.Schema.Types.ObjectId, ref: 'Booking',  required: true },
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User',     required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },

  rating:  { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, maxlength: 1000 },

}, { timestamps: true });

// One review per booking only
reviewSchema.index({ booking: 1 }, { unique: true });

// After saving a review → auto-update provider's average rating
reviewSchema.post('save', async function () {
  const Provider = require('./Provider.model');
  const Review   = mongoose.model('Review');

  const stats = await Review.aggregate([
    { $match: { provider: this.provider } },
    { $group: { _id: '$provider', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);

  if (stats.length > 0) {
    await Provider.findByIdAndUpdate(this.provider, {
      rating:       Math.round(stats[0].avgRating * 10) / 10, // round to 1 decimal
      totalReviews: stats[0].count
    });
  }
});

module.exports = mongoose.model('Review', reviewSchema);
