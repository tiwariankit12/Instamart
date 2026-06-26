# Vertex: Premium Multi-Vendor E-Commerce Marketplace

Vertex is a portfolio-grade, production-designed multi-vendor e-commerce marketplace built using the **MERN Stack** (MongoDB, Express, React, Node.js). 

It features a dark-mode-first premium layout interface (inspired by Vercel and Linear) and integrates real-time delivery GPS coordinates maps (Leaflet + OpenStreetMap + Socket.io), payment captures (Razorpay Test Mode), and cached listings (Upstash Redis).

---

## 🚀 Quick Start & Local Setup

### Prerequisites
Make sure you have Node.js (v18+) and npm installed.

### 1. Database & Server Setup
1. Open the `/server` directory:
   ```bash
   cd server
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```
4. Seed the database with mock accounts (Customer, Vendor, Delivery Partner, Admin) and products:
   ```bash
   npm run seed
   ```
5. Start the backend development server:
   ```bash
   npm run dev
   ```

### 2. Frontend client Setup
1. Open the `/client` directory:
   ```bash
   cd ../client
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
4. Access the web app at `http://localhost:5173`.

---

## 🔑 Mock Credentials for Testing

Run `npm run seed` first to initialize these accounts. The default password for all mock users is **`password123`**:

| Role | Email | Purpose |
| :--- | :--- | :--- |
| **Customer** | `customer@gmail.com` | Search catalogs, add to cart, check out with Razorpay/COD, track courier live map. |
| **Vendor** | `vendor@gmail.com` | List products, check incoming orders, update status to Packed, request simulated payouts. |
| **Delivery Partner** | `driver@gmail.com` | Toggle online/offline status, accept proximity assignments, update delivery statuses, OTP confirmation. |
| **Admin** | `admin@gmail.com` | Moderate users (suspend/activate), approve unverified sellers/drivers, mediate return refunds. |

---

## ⚙️ External Integration Services (Free Tiers)

To launch this application in a staging or production environment, register for the following free tiers and update your `server/.env` file:

1. **MongoDB Atlas (Free M0 Cluster)**: Provides a 512MB hosted sandbox cluster.
2. **Cloudinary (Free Tier)**: 25GB monthly media storage and bandwidth. Auto-converts images to WebP format.
3. **Razorpay (Test Mode)**: Obtain a Key ID and Secret from your Razorpay Dashboard settings. Auto-simulates credit card and UPI captures.
4. **Upstash Redis (Free Tier)**: Serverless Redis cluster offering 10,000 commands daily, used for rate limits and catalog caching.
5. **Nodemailer SMTP (Brevo or Gmail App Passwords)**: Brevo provides 300 free transactional emails daily.

---

## 📐 Architecture & Scale Blueprint (NFR Documentation)

Vertex is engineered to scale from a portfolio demonstration to a production marketplace:

```mermaid
graph TD
    Client[Vite React client] -->|HTTPS Requests| LoadBalancer[Nginx Load Balancer]
    Client -->|WebSockets| SocketServer[Socket.io cluster]
    LoadBalancer -->|Sticky Sessions| AppCluster[Node.js Express App Instances]
    AppCluster -->|Session/Rate Limit/Caching| Redis[Redis Upstash Cluster]
    AppCluster -->|Write Log Streams| Winston[Pino/Winston ElasticSearch]
    AppCluster -->|Database Queries| MongoDB[MongoDB Sharded Cluster]
    AppCluster -->|Background Tasks| MQ[RabbitMQ / BullMQ Message Queue]
    MQ --> WorkerPool[Worker Instances]
```

### Production Scaling Pathways:

1. **Caching Hierarchy**:
   - We currently cache product details and catalogs in Redis for 60-120 seconds to prevent Mongoose database locks during traffic spikes.
   - For high scale, implement **Redis Sentinel** for high-availability reads, and utilize client-side service worker cache headers for static image caching.

2. **Message Queuing**:
   - Offload heavy tasks (email invoice processing, driver assignment matching, image transformations) to a background message queue queue system like **BullMQ** or **RabbitMQ**.

3. **Horizontal Application Scaling**:
   - Run Node.js processes behind an **Nginx Load Balancer** or inside AWS ECS containers.
   - Bind Socket.io connections using a **Redis Adapter** so events broadcast seamlessly across separate container instances.

4. **Database Sharding**:
   - Partition MongoDB collections by `vendorId` or `parentOrderId` to optimize shard lookups when collections exceed 100GB.
