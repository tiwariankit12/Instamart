import Redis from 'ioredis';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console({ format: winston.format.simple() })],
});

// A simple in-memory fallback client for local development if Redis is unavailable
class MockRedis {
  constructor() {
    this.store = new Map();
    this.expiry = new Map();
    logger.warn('Redis is not running. Falling back to Mock in-memory caching/rate-limiting storage.');
  }

  async get(key) {
    if (this.expiry.has(key) && this.expiry.get(key) < Date.now()) {
      this.store.delete(key);
      this.expiry.delete(key);
      return null;
    }
    return this.store.get(key) || null;
  }

  async set(key, value, mode, duration) {
    this.store.set(key, value);
    if (mode === 'EX' && duration) {
      this.expiry.set(key, Date.now() + duration * 1000);
    }
    return 'OK';
  }

  async del(key) {
    const deleted = this.store.delete(key);
    this.expiry.delete(key);
    return deleted ? 1 : 0;
  }

  async incr(key) {
    let val = parseInt(await this.get(key), 10) || 0;
    val += 1;
    await this.set(key, val.toString());
    return val;
  }

  async expire(key, seconds) {
    if (this.store.has(key)) {
      this.expiry.set(key, Date.now() + seconds * 1000);
      return 1;
    }
    return 0;
  }

  on(event, callback) {
    // No-op for mock events
  }
}

let redisClient;

if (process.env.NODE_ENV === 'test') {
  // Always use MockRedis in tests to avoid open connections
  redisClient = new MockRedis();
} else {
  try {
    const redisUrl = process.env.UPSTASH_REDIS_URL || 'redis://127.0.0.1:6379';
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      lazyConnect: true, // Don't block startup
    });

    redisClient.on('error', (err) => {
      logger.error(`Redis connection error: ${err.message}`);
      if (!(redisClient instanceof MockRedis)) {
        logger.warn('Switching to in-memory Mock Redis due to connection failure.');
        redisClient = new MockRedis();
      }
    });

    // Attempt connection asynchronously
    redisClient.connect().then(() => {
      logger.info('Redis connection established successfully.');
    }).catch((err) => {
      logger.error(`Redis failed to connect initially: ${err.message}`);
      redisClient = new MockRedis();
    });
  } catch (err) {
    logger.error(`Failed to initialize Redis client: ${err.message}`);
    redisClient = new MockRedis();
  }
}

export default redisClient;
