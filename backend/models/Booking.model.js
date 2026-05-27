const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  customer: { type: mongoose.Schema.Types.ObjectId, ref: 'User',     required: true },
  provider: { type: mongoose.Schema.Types.ObjectId, ref: 'Provider', required: true },

  service:     { type: String, required: true }, // e.g. "plumber"
  subService:  { type: String },                 // e.g. "Tap Repair"
  subServices: [{
    name:  { type: String, required: true },
    price: { type: Number, required: true },
    qty:   { type: Number, default: 1 }
  }],
  hours:       { type: Number, default: 1 },     // estimated hours
  description: { type: String },                 // customer's problem description

  // When the service is scheduled
  scheduledAt: { type: Date, required: true },

  // Booking lifecycle
  status: {
    type:    String,
    enum:    ['pending', 'accepted', 'rejected', 'in_progress', 'completed', 'cancelled'],
    default: 'pending'
  },

  // Address where service is needed
  address: { type: String, required: true },
  location: {
    type:        { type: String, default: 'Point' },
    coordinates: { type: [Number] }
  },

  // Payment
  amount:        { type: Number, required: true }, // base amount in INR
  platformFee:   { type: Number, default: 0 },     // 5% other fees
  amountToReceive:      { type: Number, default: 0 }, // base + other fees
  paymentProcessingFee: { type: Number, default: 0 }, // estimated Razorpay deduction passed to customer
  finalPaidAmount:      { type: Number, default: 0 }, // Razorpay checkout total for upfront bookings
  tokenPaidAmount:      { type: Number, default: 0 }, // Razorpay checkout total for token bookings
  balanceDue:           { type: Number, default: 0 }, // Post-service pending balance
  paymentMode:   { type: String, enum: ['upfront', 'token_deposit', 'post_service'], default: 'upfront' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'released', 'refunded'], default: 'pending' },

  // Razorpay references
  razorpayOrderId:   { type: String },
  razorpayPaymentId: { type: String },

  // Timestamps for key events
  acceptedAt:  { type: Date },
  clockInTime: { type: Date },
  completedAt: { type: Date },

  // OTP Verification
  startOtp: { type: String },
  endOtp:   { type: String },

  // Cancellation tracking
  cancelledBy:          { type: String, enum: ['customer', 'provider'] },
  providerPenalty:      { type: Number, default: 0 }, // 2% deducted from provider when they reject
  cancellationPenalty:  { type: Number, default: 0 }, // total penalty charged to customer on cancel
  refundAmount:         { type: Number, default: 0 }, // actual amount refunded to customer

}, { timestamps: true });

bookingSchema.index({ customer: 1, status: 1 });
bookingSchema.index({ provider: 1, status: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
