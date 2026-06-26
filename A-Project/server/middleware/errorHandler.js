import winston from 'winston';

const logger = winston.createLogger({
  level: 'error',
  format: winston.format.json(),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
  ],
});

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Log details on internal errors (500)
  if (err.statusCode === 500) {
    logger.error(`[500 Internal Error] ${err.message} - Path: ${req.path} - Stack: ${err.stack}`);
  }

  // Handle Mongoose duplicate key errors
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    const message = `Duplicate value for field: ${field}. Please use another value.`;
    return res.status(409).json({
      success: false,
      message,
      errorType: 'DuplicateKeyError',
    });
  }

  // Handle Mongoose validation errors
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((el) => el.message);
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors,
      errorType: 'ValidationError',
    });
  }

  // Handle Mongoose cast errors (invalid ObjectIds)
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid format for field ${err.path}: ${err.value}`,
      errorType: 'CastError',
    });
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    return res.status(401).json({
      success: false,
      message: 'Invalid session token. Please log in again.',
      errorType: 'JsonWebTokenError',
    });
  }

  if (err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Your session has expired. Please log in again.',
      errorType: 'TokenExpiredError',
    });
  }

  // Default response structure
  res.status(err.statusCode).json({
    success: false,
    message: err.message || 'An unexpected error occurred.',
    errors: err.errors || undefined,
    errorType: err.constructor.name === 'Error' ? 'InternalError' : err.constructor.name,
  });
};

export default errorHandler;
