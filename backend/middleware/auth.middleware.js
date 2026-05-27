const { verifyToken } = require('../utils/jwt');
const User = require('../models/User.model');

// Protect — verifies JWT on every request
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Not authorized — no token provided' });
    }
    const token   = authHeader.split(' ')[1];
    const decoded = verifyToken(token);
    req.user = await User.findById(decoded.id).select('-password -passwordResetToken -passwordResetExpires');
    if (!req.user) return res.status(401).json({ message: 'User no longer exists' });
    if (!req.user.isActive) return res.status(401).json({ message: 'Account has been deactivated' });
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError')
      return res.status(401).json({ message: 'Session expired — please log in again' });
    return res.status(401).json({ message: 'Invalid token — please log in again' });
  }
};

// Authorize — role guard
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ message: 'Not authenticated' });
  if (!roles.includes(req.user.role))
    return res.status(403).json({ message: `Access denied for role: ${req.user.role}` });
  next();
};

module.exports = { protect, authorize };
