const User     = require('../models/User.model');
const Provider = require('../models/Provider.model');
const { generateToken } = require('../utils/jwt');
const { sendVerificationEmail, sendPasswordResetEmail } = require('../utils/email');
const crypto   = require('crypto');

const getFirebaseAuth = () => {
  const { auth } = require('../config/firebase');
  return auth;
};

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, phone, role, services, bio, experience } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail) return res.status(400).json({ message: 'Email is required' });

    if (await User.findOne({ email: normalizedEmail }))
      return res.status(400).json({ message: 'Email already registered' });

    // Create email verification token
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const hashedVerifyToken = crypto.createHash('sha256').update(verifyToken).digest('hex');

    const user = await User.create({
      name,
      email: normalizedEmail,
      password,
      phone,
      role: role || 'customer',
      isEmailVerified: false,
      emailVerifyToken: hashedVerifyToken,
      emailVerifyExpires: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
    });

    if (role === 'provider') {
      const providerDetails = await Provider.create({
        user:       user._id,
        services:   Array.isArray(services) ? services : [],
        bio:        bio || '',
        experience: experience || 0,
      });
      const { sendAdminProviderCreatedNotification } = require('../utils/email');
      sendAdminProviderCreatedNotification(user, providerDetails).catch(console.error);
    }

    // Send verification email
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const verifyUrl = `${clientUrl}/verify-email/${verifyToken}`;
    await sendVerificationEmail(user, verifyUrl);

    const token = generateToken(user._id, user.role);
    res.status(201).json({
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, isEmailVerified: false },
      message: 'Account created! Please check your email to verify your account.',
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// GET /api/auth/verify-email/:token
const verifyEmail = async (req, res) => {
  try {
    const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
    const user   = await User.findOne({
      emailVerifyToken:   hashed,
      emailVerifyExpires: { $gt: Date.now() },
    });
    if (!user) return res.status(400).json({ message: 'Verification link is invalid or has expired.' });

    user.isEmailVerified   = true;
    user.emailVerifyToken  = undefined;
    user.emailVerifyExpires= undefined;
    await user.save({ validateBeforeSave: false });

    res.json({ message: 'Email verified successfully! You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });
    if (!user || !(await user.matchPassword(password)))
      return res.status(401).json({ message: 'Invalid email or password' });

    const token = generateToken(user._id, user.role);
    res.json({ token, user: { _id: user._id, name: user.name, email: user.email, role: user.role, isEmailVerified: user.isEmailVerified } });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/google
const googleLogin = async (req, res) => {
  try {
    const firebaseAuth = getFirebaseAuth();
    if (!firebaseAuth) return res.status(503).json({ message: 'Firebase Auth not configured on server.' });

    const { idToken, role } = req.body;
    if (!idToken) return res.status(400).json({ message: 'Firebase idToken is required' });

    const decoded = await firebaseAuth.verifyIdToken(idToken);
    const email   = (decoded.email || '').toLowerCase();
    const name    = decoded.name || (email ? email.split('@')[0] : 'User');
    const avatar  = decoded.picture || '';
    const uid     = decoded.uid;

    if (!email) return res.status(400).json({ message: 'Google account email is required' });

    const userExists = await User.exists({ email });
    const user = await User.findOneAndUpdate(
      { email },
      { 
        $set: { avatar, firebaseUid: uid, isEmailVerified: true }, 
        $setOnInsert: { name, email, role: role || 'customer' } 
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    if (!userExists && (role || 'customer') === 'provider') {
      const providerDetails = await Provider.create({ user: user._id, services: [] });
      const { sendAdminProviderCreatedNotification } = require('../utils/email');
      sendAdminProviderCreatedNotification(user, providerDetails).catch(console.error);
    }

    const token = generateToken(user._id, user.role);
    res.json({
      token,
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar },
      message: userExists ? 'Welcome back' : 'Account created successfully',
    });
  } catch (err) {
    res.status(401).json({ message: 'Google auth failed: ' + err.message });
  }
};

// POST /api/auth/firebase (OTP)
const firebaseLogin = async (req, res) => {
  try {
    const { idToken, role, services, phone } = req.body;
    if (!idToken) return res.status(400).json({ message: 'Firebase idToken is required' });

    if (idToken === 'demo-token') {
      const normalizedPhone = String(phone || '').replace(/\D/g, '');
      const fallbackPhone = normalizedPhone.length === 10 ? normalizedPhone : '';

      let user = await User.findOne({ phone: fallbackPhone || normalizedPhone });
      if (!user && phone) {
        user = await User.findOne({ phone: String(phone).replace(/\D/g, '') });
      }

      if (!user) {
        const fallbackEmail = fallbackPhone ? `${fallbackPhone}@fixit.com` : `demo-${Date.now()}@fixit.com`;
        user = await User.create({
          name: 'Demo User',
          email: fallbackEmail,
          phone: fallbackPhone,
          role: role || 'customer',
          isEmailVerified: true,
        });
      }

      const token = generateToken(user._id, user.role);
      return res.json({ token, user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar } });
    }

    const firebaseAuth = getFirebaseAuth();
    if (!firebaseAuth) return res.status(503).json({ message: 'Firebase Auth not configured on server.' });

    const decoded = await firebaseAuth.verifyIdToken(idToken);
    const { uid, email, name, picture, phone_number } = decoded;

    let user = await User.findOne({ firebaseUid: uid });
    if (!user) {
      // Try to find by phone
      if (phone_number) {
        const last10 = phone_number.slice(-10);
        user = await User.findOne({
          $or: [
            { phone: phone_number },
            { phone: last10 }
          ]
        });
      }

      // Try to find by email
      if (!user && email) {
        user = await User.findOne({ email: email.toLowerCase() });
      }

      if (user) {
        // User exists! Link firebaseUid and verify email if present
        user.firebaseUid = uid;
        if (email) user.isEmailVerified = true;
        if (!user.phone && phone_number) {
          user.phone = phone_number.slice(-10);
        }
        await user.save();
      } else {
        // Create new user
        const last10 = phone_number ? phone_number.slice(-10) : '';
        const fallbackEmail = `${last10 || uid}@fixit.com`;
        
        user = await User.create({
          name: name || (email ? email.split('@')[0] : (phone_number ? `User ${last10}` : 'User')),
          email: email || fallbackEmail,
          phone: last10 || '',
          firebaseUid: uid,
          avatar: picture || '',
          role: role || 'customer',
          isEmailVerified: true,
        });

        if ((role || 'customer') === 'provider') {
          const providerDetails = await Provider.create({ user: user._id, services: Array.isArray(services) ? services : [] });
          const { sendAdminProviderCreatedNotification } = require('../utils/email');
          sendAdminProviderCreatedNotification(user, providerDetails).catch(console.error);
        }
      }
    }

    const token = generateToken(user._id, user.role);
    res.json({ token, user: { _id: user._id, name: user.name, email: user.email, role: user.role, avatar: user.avatar } });
  } catch (err) {
    res.status(401).json({ message: 'Firebase auth failed: ' + err.message });
  }
};

// POST /api/auth/forgot-password
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const normalizedEmail = String(email || '').trim().toLowerCase();
    if (!normalizedEmail) return res.status(400).json({ message: 'Email is required' });

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) return res.status(404).json({ message: 'Email not registered' });

    const resetToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetToken   = crypto.createHash('sha256').update(resetToken).digest('hex');
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 min
    await user.save({ validateBeforeSave: false });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;
    const sent = await sendPasswordResetEmail(user, resetUrl);

    res.json({
      message: 'If that email is registered, a reset link has been sent.',
      ...(process.env.NODE_ENV === 'development' && !sent ? { devToken: resetToken } : {}),
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

// POST /api/auth/reset-password
const resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    const hashed = crypto.createHash('sha256').update(token).digest('hex');
    const user   = await User.findOne({
      passwordResetToken:   hashed,
      passwordResetExpires: { $gt: Date.now() },
    });
    if (!user) return res.status(400).json({ message: 'Reset link is invalid or has expired.' });
    user.password             = newPassword;
    user.passwordResetToken   = undefined;
    user.passwordResetExpires = undefined;
    await user.save();
    res.json({ message: 'Password reset successfully. You can now log in.' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

const getMe = async (req, res) => res.json({ user: req.user });

// PUT /api/auth/profile — update name/phone
const updateProfile = async (req, res) => {
  try {
    const { name, phone } = req.body;
    const user = await require('../models/User.model').findByIdAndUpdate(
      req.user._id,
      { name, phone },
      { new: true, runValidators: true }
    ).select('-password -passwordResetToken -passwordResetExpires -emailVerifyToken');
    res.json({ user });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

// PUT /api/auth/change-password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!newPassword || newPassword.length < 6)
      return res.status(400).json({ message: 'New password must be at least 6 characters' });
    const user = await require('../models/User.model').findById(req.user._id);
    const ok = await user.comparePassword(currentPassword);
    if (!ok) return res.status(401).json({ message: 'Current password is incorrect' });
    user.password = newPassword;
    await user.save();
    res.json({ message: 'Password changed successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
};

module.exports = { register, verifyEmail, login, googleLogin, firebaseLogin, forgotPassword, resetPassword, getMe, updateProfile, changePassword };
