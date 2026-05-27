const express  = require('express');
const router   = express.Router();
const { protect } = require('../middleware/auth.middleware');
const Message  = require('../models/Message.model');

// GET /api/chat/:bookingId — load chat history
router.get('/:bookingId', protect, async (req, res) => {
  try {
    const messages = await Message.find({ booking: req.params.bookingId })
      .populate('sender', 'name avatar')
      .sort({ createdAt: 1 });
    res.json({ messages });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
