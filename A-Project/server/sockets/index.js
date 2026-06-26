import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console({ format: winston.format.simple() })],
});

export const setupSockets = (io) => {
  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.id}`);

    // Join a private room for the user (handles user-specific events)
    socket.on('join_user_room', (userId) => {
      socket.join(userId);
      logger.info(`Socket ${socket.id} joined user room: ${userId}`);
    });

    // Join an active order tracking room
    socket.on('join_order_room', (orderId) => {
      socket.join(orderId);
      logger.info(`Socket ${socket.id} joined order room: ${orderId}`);
    });

    // Join admin feed
    socket.on('join_admin_feed', () => {
      socket.join('admin_feed');
      logger.info(`Socket ${socket.id} joined admin feed`);
    });

    // Receive live coordinates from delivery partner app
    socket.on('driver_coordinate_stream', ({ orderId, lat, lng }) => {
      // Broadcast location to all clients listening to this order tracking page
      io.to(orderId).emit('driver_location_update', { lat, lng });
    });

    // Real-time chat messages forwarding
    socket.on('send_chat_message', ({ chatId, receiverId, message }) => {
      // Emit to recipient's room
      io.to(receiverId).emit('new_chat_message', {
        chatId,
        message,
      });
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
};
