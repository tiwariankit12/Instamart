import asyncHandler from 'express-async-handler';
import Notification from '../models/Notification.js';
import { NotFoundError } from '../utils/customErrors.js';

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
export const getMyNotifications = asyncHandler(async (req, res, next) => {
  const notifications = await Notification.find({ recipientId: req.user._id })
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    notifications,
  });
});

// @desc    Mark a single notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
export const markAsRead = asyncHandler(async (req, res, next) => {
  const { id } = req.params;

  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipientId: req.user._id },
    { read: true },
    { new: true }
  );

  if (!notification) {
    return next(new NotFoundError('Notification not found.'));
  }

  res.status(200).json({
    success: true,
    notification,
  });
});

// @desc    Mark all user notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
export const markAllAsRead = asyncHandler(async (req, res, next) => {
  await Notification.updateMany(
    { recipientId: req.user._id, read: false },
    { read: true }
  );

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
  });
});
