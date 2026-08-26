const mongoose = require('mongoose');

const settingsSchema = new mongoose.Schema({
  aim: {
    type: String,
    default: 'FixIt is dedicated to revolutionizing the home services industry in India by connecting customers with trusted, verified professionals instantly. Quality, trust, and speed are at the core of what we do.',
  },
  supportEmail: { type: String, default: process.env.ADMIN_EMAIL || '' },
  contactEmail: { type: String, default: process.env.ADMIN_EMAIL || '' },
  phone: { type: String, default: '+91 1800 123 4567' },
  address: { type: String, default: '123 Startup Hub, Koramangala\nBengaluru, Karnataka 560034' },
  linkedin: { type: String, default: 'https://linkedin.com' },
  facebook: { type: String, default: 'https://facebook.com' },
  twitter: { type: String, default: 'https://twitter.com' },
  mapIframe: {
    type: String,
    default: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3888.481489437946!2d77.618683!3d12.934645!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae144e056c07a9%3A0x6b876404285e6878!2sKoramangala%2C%20Bengaluru%2C%20Karnataka!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
  }
}, { timestamps: true });

module.exports = mongoose.model('Settings', settingsSchema);
