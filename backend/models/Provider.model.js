const mongoose = require('mongoose');

const subServiceSchema = new mongoose.Schema({
  name:  { type: String, required: true }, // e.g. "Tap repair"
  price: { type: Number, required: true }, // INR per job/hour
}, { _id: false });

const serviceSchema = new mongoose.Schema({
  type:        { type: String, required: true }, // dynamic - from ServiceCategory model
  customName:  { type: String },      // only for 'other' type
  subServices: [subServiceSchema],    // list of sub-services with prices
}, { _id: false });

const providerSchema = new mongoose.Schema({
  user:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  services:    [serviceSchema],
  bio:         { type: String, maxlength: 500 },
  experience:  { type: Number, default: 0 },
  rating:      { type: Number, default: 0, min: 0, max: 5 },
  totalReviews:{ type: Number, default: 0 },
  isVerified:  { type: Boolean, default: false },
  status:      { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
  verifiedAt:  { type: Date },
  documents: [{
    name: { type: String },
    url:  { type: String },
  }],
  isAvailable: { type: Boolean, default: true },

  // Earnings ledger (split by payment mode)
  upfrontEarnings:   { type: Number, default: 0 }, // base from upfront jobs - admin owes
  directEarnings:    { type: Number, default: 0 }, // base from post-service - provider collected
  platformFeesOwed:  { type: Number, default: 0 }, // 5% of direct earnings owed to platform
  penaltyDeductions: { type: Number, default: 0 }, // 2% rejection penalties deducted
  lastSettledAt:     { type: Date },

  location: {
    type:        { type: String, default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
    address:     { type: String, default: '' },
  },
}, { timestamps: true });

providerSchema.index({ location: '2dsphere' });
providerSchema.index({ 'services.type': 1, rating: -1 });

module.exports = mongoose.model('Provider', providerSchema);
