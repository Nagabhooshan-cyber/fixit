const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  sender:  { type: mongoose.Schema.Types.ObjectId, ref: 'User',    required: true },

  text:     { type: String },
  imageUrl: { type: String }, // for image messages

  isRead: { type: Boolean, default: false },

}, { timestamps: true });

messageSchema.index({ booking: 1, createdAt: 1 });

module.exports = mongoose.model('Message', messageSchema);
