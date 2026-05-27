const mongoose = require('mongoose');

const cancellationPolicySchema = new mongoose.Schema({
  freeCancelHours:    { type: Number, default: 24 },  // cancel free if > X hrs before job
  penaltyPercent:     { type: Number, default: 50 },  // % of base amount charged if within window
}, { timestamps: true });

// Singleton - only one policy document ever exists
module.exports = mongoose.model('CancellationPolicy', cancellationPolicySchema);
