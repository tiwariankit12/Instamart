import cron from 'node-cron';
import User from '../models/User.js';
import Product from '../models/Product.js';
import Notification from '../models/Notification.js';
import { sendEmail } from './emailService.js';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console({ format: winston.format.simple() })],
});

// Run every hour to check for low-stock products (threshold <= 5)
export const initLowStockCron = () => {
  cron.schedule('0 * * * *', async () => {
    logger.info('Running background low-stock inventory check...');
    try {
      const lowStockProducts = await Product.find({
        stockQuantity: { $lte: 5 },
        isPublished: true,
      }).populate('vendorId', 'name email');

      for (const product of lowStockProducts) {
        // Create dashboard notification for vendor
        await Notification.create({
          recipientId: product.vendorId._id,
          title: 'Low Stock Warning',
          message: `Product "${product.title}" is low on stock (${product.stockQuantity} remaining). Please restock soon!`,
          type: 'StockAlert',
        });

        // Email vendor
        try {
          await sendEmail({
            to: product.vendorId.email,
            subject: `Restock Alert: ${product.title}`,
            html: `
              <div style="font-family: Arial, sans-serif; background-color: #0F0F10; color: #FFFFFF; padding: 20px; border-radius: 8px; max-width: 600px; margin: auto;">
                <h2 style="color: #EF4444; border-bottom: 1px solid #27272A; padding-bottom: 10px;">Low Stock Alert</h2>
                <p>Hello ${product.vendorId.name},</p>
                <p>Your product <strong>${product.title}</strong> is running out of stock.</p>
                <div style="background-color: #1A1A1E; padding: 15px; border-radius: 6px; border: 1px solid #27272A; margin: 20px 0;">
                  <p style="margin: 0; font-size: 16px;">Current Stock: <span style="color: #EF4444; font-weight: bold;">${product.stockQuantity}</span></p>
                </div>
                <p style="color: #A1A1AA; font-size: 14px;">Log in to your vendor dashboard to update inventory.</p>
              </div>
            `,
          });
        } catch (e) {
          logger.error(`Failed to send low stock alert email to ${product.vendorId.email}: ${e.message}`);
        }
      }
    } catch (err) {
      logger.error(`Error in low-stock cron: ${err.message}`);
    }
  });
};

// Run every 2 hours to check for abandoned carts (last updated > 2h ago with items inside)
export const initAbandonedCartCron = () => {
  cron.schedule('0 */2 * * *', async () => {
    logger.info('Running background abandoned cart check...');
    try {
      const twoHoursAgo = new Date(Date.now() - 2 * 60 * 60 * 1000);

      // Find users with items in cart whose cart/profile hasn't been updated in 2 hours
      const users = await User.find({
        'cart.0': { $exists: true }, // cart array has at least one item
        updatedAt: { $lt: twoHoursAgo },
      });

      for (const user of users) {
        try {
          await sendEmail({
            to: user.email,
            subject: 'Did you leave something behind?',
            html: `
              <div style="font-family: Arial, sans-serif; background-color: #0F0F10; color: #FFFFFF; padding: 20px; border-radius: 8px; max-width: 600px; margin: auto;">
                <h2 style="color: #10B981; border-bottom: 1px solid #27272A; padding-bottom: 10px;">Complete Your Purchase</h2>
                <p>Hello ${user.name},</p>
                <p>You left items in your shopping cart. Don't worry, we saved them for you!</p>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}/cart" 
                     style="background-color: #10B981; color: #FFFFFF; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-weight: bold; display: inline-block;">Return to Cart</a>
                </div>
                <p style="color: #A1A1AA; font-size: 14px;">Hurry before items sell out!</p>
              </div>
            `,
          });
        } catch (e) {
          logger.error(`Failed to send abandoned cart email to ${user.email}: ${e.message}`);
        }
      }
    } catch (err) {
      logger.error(`Error in abandoned cart cron: ${err.message}`);
    }
  });
};

export const startCronJobs = () => {
  initLowStockCron();
  initAbandonedCartCron();
  logger.info('Background cron systems started successfully.');
};
