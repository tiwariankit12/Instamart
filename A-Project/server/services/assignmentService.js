import DeliveryPartnerProfile from '../models/DeliveryPartnerProfile.js';
import Order from '../models/Order.js';
import Notification from '../models/Notification.js';
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.json(),
  transports: [new winston.transports.Console({ format: winston.format.simple() })],
});

// Proximity calculation (straight line distance for portfolio demo)
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  // Simple Euclidean distance in coordinates (degrees) converted roughly to km
  const dLat = lat1 - lat2;
  const dLon = lon1 - lon2;
  // 1 degree is roughly 111 km
  return Math.sqrt(dLat * dLat + dLon * dLon) * 111;
};

export const assignNearestDriver = async (orderId, io) => {
  try {
    const order = await Order.findById(orderId).populate({
      path: 'vendorId',
      select: 'name savedAddresses',
    });

    if (!order) {
      logger.error(`Order ${orderId} not found for driver assignment.`);
      return null;
    }

    // Retrieve vendor coordinates
    // We assume the first saved address is the store location for coordinates lookup
    const vendorUser = order.vendorId;
    const vendorAddress = vendorUser.savedAddresses && vendorUser.savedAddresses[0];
    if (!vendorAddress || !vendorAddress.coordinates) {
      logger.error(`Vendor ${vendorUser._id} has no registered store coordinates.`);
      return null;
    }

    const { lat: vendorLat, lng: vendorLng } = vendorAddress.coordinates;

    // Find all online, approved drivers who are currently idle (status = 'online')
    const activeDrivers = await DeliveryPartnerProfile.find({
      isApproved: true,
      isOnline: true,
      status: 'online',
    }).populate('userId', 'name email phone');

    if (activeDrivers.length === 0) {
      logger.warn(`No online and idle delivery partners available for order ${orderId}. Will keep order in queue.`);
      return null;
    }

    // Sort drivers by proximity to vendor
    let closestDriver = null;
    let minDistance = Infinity;

    for (const driver of activeDrivers) {
      const dist = calculateDistance(
        vendorLat,
        vendorLng,
        driver.currentCoordinates.lat,
        driver.currentCoordinates.lng
      );
      if (dist < minDistance) {
        minDistance = dist;
        closestDriver = driver;
      }
    }

    if (closestDriver) {
      logger.info(`Assigning order ${orderId} to driver ${closestDriver.userId.name} (Distance: ${minDistance.toFixed(2)} km)`);

      // Update Order Details
      order.deliveryPartnerId = closestDriver.userId._id;
      order.orderStatus = 'Assigned';
      order.trackingTimeline.push({
        status: 'Assigned',
        note: `Order assigned to courier ${closestDriver.userId.name}`,
      });
      await order.save();

      // Update Driver status to prevent double-assignments
      closestDriver.status = 'on-delivery';
      await closestDriver.save();

      // Create persistent Notification for Driver
      await Notification.create({
        recipientId: closestDriver.userId._id,
        title: 'New Delivery Assignment',
        message: `You have been assigned order #${order.parentOrderId.substring(0, 8)}. Please accept or reject within 60s.`,
        type: 'NewAssignment',
      });

      // Emit real-time socket events if Socket.io is running
      if (io) {
        // Notify driver
        io.to(closestDriver.userId._id.toString()).emit('new_assignment', {
          orderId: order._id,
          parentOrderId: order.parentOrderId,
          pickupAddress: vendorAddress,
          dropAddress: order.shippingAddress,
          itemsCount: order.items.length,
          total: order.totals.total,
          codAmount: order.paymentMethod === 'COD' ? order.totals.total : 0,
        });

        // Notify customer
        io.to(order.customerId.toString()).emit('order_status_update', {
          orderId: order._id,
          status: 'Assigned',
          note: `Courier ${closestDriver.userId.name} has been assigned to your order.`,
        });
      }

      return closestDriver;
    }
  } catch (err) {
    logger.error(`Error in driver auto-assignment: ${err.message}`);
  }
  return null;
};
