const Message = require('../models/Message.model');

module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`🔌 Socket connected: ${socket.id}`);

    // User joins a booking chat room
    socket.on('join_room', (bookingId) => {
      socket.join(bookingId);
    });

    // User sends a message
    socket.on('send_message', async (data) => {
      const { bookingId, senderId, text } = data;

      // Save to MongoDB
      const message = await Message.create({
        booking: bookingId,
        sender:  senderId,
        text,
      });

      // Broadcast to everyone in the room
      io.to(bookingId).emit('receive_message', message);
    });

    // Provider location update (real-time tracking)
    socket.on('provider_location', (data) => {
      const { bookingId, coordinates } = data;
      io.to(bookingId).emit('location_update', coordinates);
    });

    socket.on('disconnect', () => {
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};
