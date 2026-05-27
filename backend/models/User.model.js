const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name:     { type: String, required: true, trim: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  phone:    { type: String },
  password: { type: String },
  role:     { type: String, enum: ['customer','provider','admin'], default: 'customer' },
  location: {
    type:        { type: String, default: 'Point' },
    coordinates: { type: [Number], default: [0, 0] },
    address:     { type: String },
  },
  avatar:      { type: String, default: '' },
  firebaseUid: { type: String },
  isActive:    { type: Boolean, default: true },
  // Email verification
  isEmailVerified:      { type: Boolean, default: false },
  emailVerifyToken:     { type: String },
  emailVerifyExpires:   { type: Date },
  // Password reset
  passwordResetToken:   { type: String },
  passwordResetExpires: { type: Date },
}, { timestamps: true });

userSchema.index({ location: '2dsphere' });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model('User', userSchema);
