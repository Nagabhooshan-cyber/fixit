const mongoose = require('mongoose');

const subServiceDefSchema = new mongoose.Schema({
  name: { type: String, required: true },
  defaultPrice: { type: Number, required: true }
}, { _id: false });

const serviceCategorySchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true }, // e.g. "plumber", "electrician"
  displayName: { type: String, required: true },        // e.g. "Plumber", "Electrician"
  icon: { type: String, default: '🛠️' },
  subServices: [subServiceDefSchema]
}, { timestamps: true });

module.exports = mongoose.model('ServiceCategory', serviceCategorySchema);
