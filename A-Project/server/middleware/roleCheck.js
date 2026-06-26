import { ForbiddenError } from '../utils/customErrors.js';

const restrictTo = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return next(
        new ForbiddenError(
          `User role '${req.user ? req.user.role : 'Guest'}' is not authorized to access this route.`
        )
      );
    }
    next();
  };
};

export default restrictTo;
