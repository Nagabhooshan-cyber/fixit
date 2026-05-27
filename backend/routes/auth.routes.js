const express = require('express');
const router  = express.Router();
const { protect } = require('../middleware/auth.middleware');
const {
  register, verifyEmail, login, googleLogin, firebaseLogin,
  forgotPassword, resetPassword, getMe, updateProfile, changePassword
} = require('../controllers/auth.controller');

router.post('/register',              register);
router.get('/verify-email/:token',    verifyEmail);
router.post('/login',                 login);
router.post('/google',                googleLogin);
router.post('/firebase',              firebaseLogin);
router.post('/forgot-password',       forgotPassword);
router.post('/reset-password',        resetPassword);
router.get('/me',                     protect, getMe);
router.put('/profile',                protect, updateProfile);
router.put('/change-password',        protect, changePassword);

module.exports = router;
