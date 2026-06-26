import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import VendorProfile from './models/VendorProfile.js';
import DeliveryPartnerProfile from './models/DeliveryPartnerProfile.js';
import Product from './models/Product.js';
import Coupon from './models/Coupon.js';
import Review from './models/Review.js';
import Order from './models/Order.js';
import Notification from './models/Notification.js';
import Chat from './models/Chat.js';

dotenv.config();

const seedData = async () => {
  try {
    console.log('Connecting to database for seeding...');
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected! Dropping existing database data...');

    // Drop all collections
    await User.deleteMany({});
    await VendorProfile.deleteMany({});
    await DeliveryPartnerProfile.deleteMany({});
    await Product.deleteMany({});
    await Coupon.deleteMany({});
    await Review.deleteMany({});
    await Order.deleteMany({});
    await Notification.deleteMany({});
    await Chat.deleteMany({});

    console.log('Database cleared. Creating user accounts...');

    // 1. Create Admin
    const admin = await User.create({
      name: 'Central Admin',
      email: 'admin@gmail.com',
      password: 'password123',
      role: 'Admin',
      phone: '9876543210',
      isVerified: true,
    });

    // 2. Create Vendor
    const vendorUser = await User.create({
      name: 'Vercel Electronics',
      email: 'vendor@gmail.com',
      password: 'password123',
      role: 'Vendor',
      phone: '9876543211',
      isVerified: true,
      savedAddresses: [
        {
          addressLine1: 'Vercel HQ, Sector 62',
          city: 'Noida',
          state: 'Uttar Pradesh',
          postalCode: '201301',
          coordinates: { lat: 28.6273, lng: 77.3725 },
          isDefault: true,
        },
      ],
    });

    const vendorProfile = await VendorProfile.create({
      userId: vendorUser._id,
      storeName: 'Vercel Electronics Store',
      description: 'Sleek dark-mode gadgets and developer accessories.',
      logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=200',
      banner: 'https://images.unsplash.com/photo-1634017839464-5c339ebe3cb4?q=80&w=800',
      gstIn: '09AAAAA1111A1Z1',
      bankDetails: {
        bankName: 'HDFC Bank',
        accountHolderName: 'Vercel Electronics Corp',
        accountNumber: '50100223344556',
        ifscCode: 'HDFC0000123',
      },
      isApproved: true,
    });

    // 3. Create Delivery Partner
    const driverUser = await User.create({
      name: 'Rohan Sharma',
      email: 'driver@gmail.com',
      password: 'password123',
      role: 'DeliveryPartner',
      phone: '9876543212',
      isVerified: true,
      profilePhoto: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200',
    });

    const driverProfile = await DeliveryPartnerProfile.create({
      userId: driverUser._id,
      vehicleType: 'Bike',
      vehicleNumber: 'DL3S-CQ-1234',
      drivingLicenseUrl: 'https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?q=80&w=400',
      isApproved: true,
      isOnline: true,
      status: 'online',
      currentCoordinates: { lat: 28.6250, lng: 77.3700 }, // Close to Noida Sector 62 vendor
    });

    // 4. Create Customer
    const customer = await User.create({
      name: 'Sumit Gupta',
      email: 'customer@gmail.com',
      password: 'password123',
      role: 'Customer',
      phone: '9876543213',
      isVerified: true,
      savedAddresses: [
        {
          addressLine1: 'Apartment 4B, Shipra Srishti',
          addressLine2: 'Indirapuram',
          city: 'Ghaziabad',
          state: 'Uttar Pradesh',
          postalCode: '201014',
          coordinates: { lat: 28.6350, lng: 77.3650 },
          isDefault: true,
        },
      ],
    });

    console.log('Users created. Inserting products catalog...');

    // 5. Create Products
    const productsList = [
      {
        title: 'Minimalist Mechanical Keyboard',
        description: 'Vibrant mechanical keyboard with hot-swappable tactile switches, off-white double-shot PBT keycaps, and a solid anodized charcoal frame. Fully custom mapping support.',
        brand: 'Keychron',
        images: [
          'https://images.unsplash.com/photo-1587829741301-dc798b83add3?q=80&w=600',
          'https://images.unsplash.com/photo-1618384887929-16ec33fab9ef?q=80&w=600',
        ],
        category: 'Electronics',
        subcategory: 'Keyboards',
        price: 7499,
        discountPrice: 6999,
        stockQuantity: 15,
        variants: [
          { size: 'Tactile Brown', color: 'Charcoal', stock: 10, SKU: 'KB-BRN-CHAR', additionalPrice: 0 },
          { size: 'Linear Red', color: 'Charcoal', stock: 5, SKU: 'KB-RED-CHAR', additionalPrice: 500 },
        ],
        vendorId: vendorUser._id,
        isPublished: true,
      },
      {
        title: 'Sleek Aluminum Laptop Stand',
        description: 'Ergonomic brushed aluminum laptop elevator. Supports up to 17-inch notebooks. Sleek cable routing holes and non-slip rubber pads.',
        brand: 'Vercel Labs',
        images: ['https://images.unsplash.com/photo-1616440347437-b1c73416efc2?q=80&w=600'],
        category: 'Electronics',
        subcategory: 'Accessories',
        price: 2499,
        discountPrice: 1999,
        stockQuantity: 20,
        variants: [
          { size: 'Standard', color: 'Silver', stock: 12, SKU: 'LS-STD-SLV', additionalPrice: 0 },
          { size: 'Standard', color: 'Space Grey', stock: 8, SKU: 'LS-STD-GRY', additionalPrice: 200 },
        ],
        vendorId: vendorUser._id,
        isPublished: true,
      },
      {
        title: 'Premium Leather Desk Mat',
        description: 'Sustainable water-resistant vegan leather desk cover. Elegant micro-stitching, cork backing, and optimal mouse sensor responsiveness.',
        brand: 'Vercel Labs',
        images: ['https://images.unsplash.com/photo-1632292224971-0d45778b3002?q=80&w=600'],
        category: 'Home & Office',
        subcategory: 'Desk Mats',
        price: 1899,
        discountPrice: 1499,
        stockQuantity: 30,
        vendorId: vendorUser._id,
        isPublished: true,
      },
    ];

    await Product.create(productsList);

    // 6. Create Coupons
    await Coupon.create([
      {
        code: 'WELCOME500',
        discountType: 'Flat',
        value: 500,
        minCartValue: 2000,
        startDate: new Date(Date.now() - 24 * 60 * 60 * 1000), // Yesterday
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        isActive: true,
      },
      {
        code: 'PROMO10',
        discountType: 'Percentage',
        value: 10,
        minCartValue: 1000,
        maxDiscountAmount: 300,
        startDate: new Date(Date.now() - 24 * 60 * 60 * 1000),
        endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
        isActive: true,
      },
    ]);

    console.log('Seeding completed successfully!');
    mongoose.connection.close();
  } catch (err) {
    console.error('Error seeding database:', err.message);
    process.exit(1);
  }
};

seedData();
