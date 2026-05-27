const express  = require('express');
const router   = express.Router();
const { protect } = require('../middleware/auth.middleware');
const User     = require('../models/User.model');

router.get('/me',  protect, async (req, res) => res.json({ user: req.user }));
router.put('/me',  protect, async (req, res) => {
  try {
    const { name, phone, avatar } = req.body;
    const user = await User.findByIdAndUpdate(req.user._id, { name, phone, avatar }, { new:true, select:'-password' });
    res.json({ user });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
