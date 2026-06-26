import redisClient from '../config/redis.js';

const rateLimiter = ({ windowMs = 60 * 1000, max = 60, message = 'Too many requests, please try again later.' } = {}) => {
  return async (req, res, next) => {
    // Determine client identifier
    const clientIp = req.headers['x-forwarded-for'] || req.socket.remoteAddress || req.ip;
    const path = req.path;
    const key = `ratelimit:${clientIp}:${path}`;

    try {
      const current = await redisClient.incr(key);

      // If key was just created, set its time-to-live expiration
      if (current === 1) {
        const seconds = Math.ceil(windowMs / 1000);
        await redisClient.expire(key, seconds);
      }

      // Check if threshold is crossed
      if (current > max) {
        return res.status(429).json({
          success: false,
          message,
          errorType: 'TooManyRequests',
        });
      }

      next();
    } catch (err) {
      // In case rate limiter storage fails, let request pass to keep service running (fail-open strategy)
      next();
    }
  };
};

export default rateLimiter;
