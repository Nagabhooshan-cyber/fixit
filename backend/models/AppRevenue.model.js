const mongoose = require('mongoose');

const appRevenueSchema = new mongoose.Schema({
  platformFeeUpfront:   { type: Number, default: 0 }, // 5% from upfront bookings
  platformFeeDirect:    { type: Number, default: 0 }, // 5% owed by providers on post-service jobs
  penaltyRevenue:       { type: Number, default: 0 }, // 2% from provider rejections
  cancellationRevenue:  { type: Number, default: 0 }, // customer cancellation penalties kept by platform
}, { timestamps: true });

module.exports = mongoose.model('AppRevenue', appRevenueSchema);
