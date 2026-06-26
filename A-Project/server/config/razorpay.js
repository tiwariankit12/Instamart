import Razorpay from 'razorpay';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console({ format: winston.format.simple() })],
});

const isRazorpayConfigured =
  process.env.RAZORPAY_KEY_ID &&
  process.env.RAZORPAY_KEY_ID !== 'rzp_test_mock_id' &&
  process.env.RAZORPAY_KEY_SECRET &&
  process.env.RAZORPAY_KEY_SECRET !== 'mock_secret';

let razorpayInstance = null;

if (isRazorpayConfigured) {
  try {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    logger.info('Razorpay initialized successfully in Test Mode.');
  } catch (err) {
    logger.error(`Razorpay failed to initialize: ${err.message}`);
  }
} else {
  logger.warn('Razorpay test credentials not configured. Falling back to Simulated Payment gateway.');
  
  // Mock Razorpay instance to prevent import errors and allow mock test checkout flows
  razorpayInstance = {
    orders: {
      create: async ({ amount, currency, receipt }) => {
        logger.info(`Simulating Razorpay Order creation: Amount = ${amount}, Receipt = ${receipt}`);
        return {
          id: `order_mock_${Math.random().toString(36).substring(2, 15)}`,
          entity: 'order',
          amount,
          amount_paid: 0,
          amount_due: amount,
          currency,
          receipt,
          status: 'created',
          created_at: Math.floor(Date.now() / 1000),
        };
      },
    },
    payments: {
      fetch: async (paymentId) => {
        return {
          id: paymentId,
          status: 'captured',
          amount: 10000,
          currency: 'INR',
          order_id: 'order_mock_123',
        };
      }
    }
  };
}

export { razorpayInstance, isRazorpayConfigured };
export default razorpayInstance;
