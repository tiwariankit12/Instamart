import asyncHandler from 'express-async-handler';
import Chat from '../models/Chat.js';
import User from '../models/User.js';
import { BadRequestError, NotFoundError } from '../utils/customErrors.js';

// @desc    Get all chat threads for the logged-in user
// @route   GET /api/chat
// @access  Private
export const getMyChats = asyncHandler(async (req, res, next) => {
  const chats = await Chat.find({ participants: req.user._id })
    .populate('participants', 'name email role profilePhoto')
    .sort({ updatedAt: -1 });

  res.status(200).json({
    success: true,
    chats,
  });
});

// @desc    Get chat message history with a specific user
// @route   GET /api/chat/:receiverId
// @access  Private
export const getChatHistory = asyncHandler(async (req, res, next) => {
  const { receiverId } = req.params;

  if (!receiverId) {
    return next(new BadRequestError('Please provide receiverId.'));
  }

  let chat = await Chat.findOne({
    participants: { $all: [req.user._id, receiverId] },
  }).populate('participants', 'name email role profilePhoto');

  if (!chat) {
    // If no chat history exists, return empty array with success
    return res.status(200).json({
      success: true,
      messages: [],
      chatId: null,
    });
  }

  res.status(200).json({
    success: true,
    messages: chat.messages,
    chatId: chat._id,
  });
});

// @desc    Send a message (Create thread if first contact)
// @route   POST /api/chat
// @access  Private
export const sendMessage = asyncHandler(async (req, res, next) => {
  const { receiverId, text } = req.body;

  if (!receiverId || !text) {
    return next(new BadRequestError('Please provide receiverId and message text.'));
  }

  const receiver = await User.findById(receiverId);
  if (!receiver) {
    return next(new NotFoundError('Recipient not found.'));
  }

  // Find or create chat thread
  let chat = await Chat.findOne({
    participants: { $all: [req.user._id, receiverId] },
  });

  const newMessage = {
    senderId: req.user._id,
    text,
    timestamp: new Date(),
    read: false,
  };

  if (!chat) {
    chat = await Chat.create({
      participants: [req.user._id, receiverId],
      messages: [newMessage],
    });
  } else {
    chat.messages.push(newMessage);
    await chat.save();
  }

  // Emit real-time Socket event if running
  const io = req.app.get('socketio');
  if (io) {
    io.to(receiverId.toString()).emit('new_chat_message', {
      chatId: chat._id,
      message: newMessage,
    });
  }

  res.status(201).json({
    success: true,
    message: 'Message sent successfully.',
    chatMessage: newMessage,
    chatId: chat._id,
  });
});
