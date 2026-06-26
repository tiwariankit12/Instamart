import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/Toast.jsx';
import { SocketProvider } from './components/SocketContext.jsx';

// Route Guard
import ProtectedRoute from './routes/ProtectedRoute.jsx';

// Layouts
import CustomerLayout from './layouts/CustomerLayout.jsx';
import VendorLayout from './layouts/VendorLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import DeliveryPartnerLayout from './layouts/DeliveryPartnerLayout.jsx';

// Customer Pages
import Home from './pages/Home.jsx';
import Products from './pages/Products.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Orders from './pages/Orders.jsx';
import OrderDetail from './pages/OrderDetail.jsx';
import Profile from './pages/Profile.jsx';
import Wishlist from './pages/Wishlist.jsx';
import FAQ from './pages/FAQ.jsx';
import NotFound from './pages/NotFound.jsx';

// Auth Pages
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import VerifyOTPPage from './pages/VerifyOTPPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';

// Vendor Pages
import Vendor, { VendorOverview, VendorProducts, VendorOrders, VendorSettings } from './pages/Vendor.jsx';
import VendorChatPage from './pages/chat/VendorChatPage.jsx';

// Delivery Pages
import { DeliveryJobs, DeliveryEarnings } from './pages/Delivery.jsx';

// Admin Pages
import Admin, { AdminOverview, AdminMerchants, AdminCouriers, AdminDisputes, AdminUsers } from './pages/Admin.jsx';

// Static Pages
import { About, Terms, Privacy, Shipping, Returns, Contact } from './pages/StaticPages.jsx';

const App = () => {
  return (
    <ToastProvider>
      <SocketProvider>
        <Router>
          <Routes>
            {/* Guest / Auth Routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-otp" element={<VerifyOTPPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />

            {/* Customer Storefront Routes (wrapped in CustomerLayout) */}
            <Route path="/" element={<CustomerLayout />}>
              <Route index element={<Home />} />
              <Route path="products" element={<Products />} />
              <Route path="products/:slug" element={<ProductDetail />} />
              <Route path="cart" element={<Cart />} />
              <Route path="faq" element={<FAQ />} />
              <Route path="about" element={<About />} />
              <Route path="terms" element={<Terms />} />
              <Route path="privacy" element={<Privacy />} />
              <Route path="shipping" element={<Shipping />} />
              <Route path="returns" element={<Returns />} />
              <Route path="contact" element={<Contact />} />

              {/* Protected Customer Level Routes */}
              <Route element={<ProtectedRoute allowedRoles={['Customer', 'Vendor', 'DeliveryPartner', 'Admin']} />}>
                <Route path="checkout" element={<Checkout />} />
                <Route path="orders" element={<Orders />} />
                <Route path="orders/:id" element={<OrderDetail />} />
                <Route path="profile" element={<Profile />} />
                <Route path="wishlist" element={<Wishlist />} />
                <Route path="vendor/chat" element={<VendorChatPage />} />
              </Route>
            </Route>

            {/* Merchant Dashboard Routes (wrapped in VendorLayout) */}
            <Route path="/vendor" element={<ProtectedRoute allowedRoles={['Vendor', 'Admin']} />}>
              <Route element={<VendorLayout />}>
                <Route index element={<VendorOverview />} />
                <Route path="products" element={<VendorProducts />} />
                <Route path="orders" element={<VendorOrders />} />
                <Route path="chat" element={<VendorChatPage />} />
                <Route path="settings" element={<VendorSettings />} />
              </Route>
            </Route>

            {/* Mobile Driver Dashboard Routes (wrapped in DeliveryPartnerLayout) */}
            <Route path="/delivery" element={<ProtectedRoute allowedRoles={['DeliveryPartner', 'Admin']} />}>
              <Route element={<DeliveryPartnerLayout />}>
                <Route index element={<DeliveryJobs />} />
                <Route path="earnings" element={<DeliveryEarnings />} />
              </Route>
            </Route>

            {/* Admin Console Routes (wrapped in AdminLayout) */}
            <Route path="/admin" element={<ProtectedRoute allowedRoles={['Admin']} />}>
              <Route element={<AdminLayout />}>
                <Route index element={<AdminOverview />} />
                <Route path="merchants" element={<AdminMerchants />} />
                <Route path="couriers" element={<AdminCouriers />} />
                <Route path="tracking" element={<AdminOverview />} /> {/* fallback dashboard stats */}
                <Route path="disputes" element={<AdminDisputes />} />
                <Route path="users" element={<AdminUsers />} />
              </Route>
            </Route>

            {/* 404 Catch All */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Router>
      </SocketProvider>
    </ToastProvider>
  );
};

export default App;
