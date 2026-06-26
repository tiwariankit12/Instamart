import jwt from 'jsonwebtoken';
import { UnauthorizedError } from '../utils/customErrors.js';
import User from '../models/User.js';

const protect = async (req, res, next) => {
  let token;

  // Read Bearer token from authorization header
  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return next(new UnauthorizedError('Not authorized, token missing.'));
  }

  try {
    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Retrieve active user from database
    const user = await User.findById(decoded.id).select('-password');
    if (!user) {
      return next(new UnauthorizedError('Not authorized, user not found.'));
    }

    if (user.status === 'Suspended') {
      return next(new UnauthorizedError('Account is suspended. Contact support.'));
    }

    // Attach user to request
    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('JWT Token Expired'));
    }
    return next(new UnauthorizedError('Not authorized, invalid token.'));
  }
};

export default protect;
