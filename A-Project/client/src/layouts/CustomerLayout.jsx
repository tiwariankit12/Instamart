import React, { useState, useEffect } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag,
  Search,
  Heart,
  User,
  Bell,
  Sun,
  Moon,
  LogOut,
  ChevronDown,
  Menu,
  X,
  Compass,
} from 'lucide-react';
import { selectCurrentUser, logout } from '../features/auth/authSlice.js';
import { useGetCartQuery } from '../features/cart/cartApiSlice.js';
import { useGetNotificationsQuery, useMarkNotificationReadMutation } from '../features/notifications/notificationApiSlice.js';
import { useLogoutUserMutation } from '../features/auth/authApiSlice.js';
import { useSocket } from '../components/SocketContext.jsx';
import { useToast } from '../components/Toast.jsx';

const CustomerLayout = () => {
  const user = useSelector(selectCurrentUser);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const socket = useSocket();

  // Dark/Light Mode state
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('theme') !== 'light';
  });

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // API calls
  const { data: cartData } = useGetCartQuery(undefined, { skip: !user });
  const { data: notificationData, refetch: refetchNotifications } = useGetNotificationsQuery(undefined, { skip: !user });
  const [markRead] = useMarkNotificationReadMutation();
  const [logoutUser] = useLogoutUserMutation();

  const cartCount = cartData?.cart?.reduce((acc, item) => acc + item.quantity, 0) || 0;
  const unreadNotifications = notificationData?.notifications?.filter(n => !n.read) || [];

  // Toggle theme class
  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [darkMode]);

  // Socket listener for notifications & order updates
  useEffect(() => {
    if (socket && user) {
      socket.on('order_status_update', (data) => {
        showToast(data.note || `Order status updated to ${data.status}`, 'info');
        refetchNotifications();
      });

      socket.on('new_chat_message', (data) => {
        showToast('New message received.', 'info');
      });

      return () => {
        socket.off('order_status_update');
        socket.off('new_chat_message');
      };
    }
  }, [socket, user, refetchNotifications, showToast]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/products?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser().unwrap();
      dispatch(logout());
      showToast('Logged out successfully.');
      navigate('/login');
    } catch (e) {
      dispatch(logout());
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans">
      {/* Sticky Glassmorphic Header */}
      <header className="sticky top-0 z-40 w-full glass dark:glass border-b border-zinc-200 dark:border-zinc-800 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Logo & Mega-Menu */}
          <div className="flex items-center gap-8">
            <Link to="/" className="text-xl font-bold tracking-tight text-emerald-500 dark:text-emerald-400">
              VERTEX<span className="text-zinc-400 dark:text-zinc-600 font-light">.</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
              <Link to="/products" className="hover:text-emerald-500 transition-colors">Shop All</Link>
              <Link to="/products?category=Electronics" className="hover:text-emerald-500 transition-colors">Electronics</Link>
              <Link to="/products?category=Fashion" className="hover:text-emerald-500 transition-colors">Fashion</Link>
              <Link to="/faq" className="hover:text-emerald-500 transition-colors">Help</Link>
            </nav>
          </div>

          {/* Search Box */}
          <form onSubmit={handleSearchSubmit} className="hidden sm:flex items-center relative max-w-md w-full mx-8">
            <input
              type="text"
              placeholder="Search products, brands..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm rounded-full py-2 pl-4 pr-10 focus:outline-none focus:border-emerald-500 dark:focus:border-emerald-400 transition-colors"
            />
            <button type="submit" className="absolute right-3 text-zinc-400 hover:text-emerald-500 dark:hover:text-emerald-400">
              <Search className="w-4 h-4" />
            </button>
          </form>

          {/* Controls Bar */}
          <div className="flex items-center gap-4">
            {/* Theme Toggle */}
            <button
              onClick={() => setDarkMode(!darkMode)}
              className="p-2 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-full transition-all"
            >
              {darkMode ? <Sun className="w-5 h-5 text-emerald-400" /> : <Moon className="w-5 h-5 text-zinc-600" />}
            </button>

            {/* Wishlist */}
            <Link
              to="/wishlist"
              className="p-2 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-full relative transition-all"
            >
              <Heart className="w-5 h-5" />
            </Link>

            {/* Cart Icon */}
            <Link
              to="/cart"
              className="p-2 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-full relative transition-all"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <motion.span
                  initial={{ scale: 0.5 }}
                  animate={{ scale: 1 }}
                  className="absolute top-0 right-0 bg-emerald-500 text-white font-bold text-xs rounded-full w-4 h-4 flex items-center justify-center"
                >
                  {cartCount}
                </motion.span>
              )}
            </Link>

            {/* Notifications panel */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 rounded-full relative transition-all"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-red-500 rounded-full border border-white dark:border-zinc-950" />
                )}
              </button>

              <AnimatePresence>
                {notificationsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2 w-80 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl py-2 z-50 text-sm max-h-96 overflow-y-auto"
                  >
                    <div className="px-4 py-2 font-bold border-b border-zinc-200 dark:border-zinc-800 flex justify-between items-center text-zinc-900 dark:text-zinc-100">
                      <span>Notifications</span>
                      {unreadNotifications.length > 0 && <span className="text-xs text-red-500">{unreadNotifications.length} New</span>}
                    </div>
                    {notificationData?.notifications?.length === 0 ? (
                      <div className="px-4 py-6 text-center text-zinc-400">No notifications.</div>
                    ) : (
                      notificationData?.notifications?.map((notif) => (
                        <div
                          key={notif._id}
                          onClick={() => {
                            if (!notif.read) markRead(notif._id);
                            setNotificationsOpen(false);
                            if (notif.type === 'OrderUpdate') navigate('/orders');
                          }}
                          className={`px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors ${
                            !notif.read ? 'bg-zinc-50/50 dark:bg-zinc-800/20 font-medium' : ''
                          }`}
                        >
                          <div className="text-xs text-zinc-500 dark:text-zinc-400 flex justify-between">
                            <span>{notif.type}</span>
                            <span>{new Date(notif.createdAt).toLocaleDateString()}</span>
                          </div>
                          <div className="text-zinc-800 dark:text-zinc-200 mt-0.5">{notif.message}</div>
                        </div>
                      ))
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Dropdown */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                  className="flex items-center gap-1.5 focus:outline-none"
                >
                  <div className="w-8 h-8 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden">
                    {user.profilePhoto ? (
                      <img src={user.profilePhoto} alt="user" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-zinc-400" />
                    )}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400 hidden sm:block" />
                </button>

                <AnimatePresence>
                  {userDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute right-0 mt-2 w-48 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-lg shadow-xl py-2 z-50 text-sm"
                    >
                      <div className="px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 text-xs font-semibold text-zinc-400">
                        Logged in as: <div className="text-zinc-900 dark:text-zinc-200 font-medium truncate mt-0.5">{user.email}</div>
                      </div>
                      
                      <Link to="/profile" className="px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                        <User className="w-4 h-4" /> Profile
                      </Link>
                      
                      <Link to="/orders" className="px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 text-zinc-700 dark:text-zinc-300">
                        <ShoppingBag className="w-4 h-4" /> My Orders
                      </Link>
                      
                      {user.role === 'Vendor' && (
                        <Link to="/vendor" className="px-4 py-2 hover:bg-emerald-500/10 dark:hover:bg-emerald-500/10 hover:text-emerald-500 px-4 py-2 flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-semibold">
                          Seller Dashboard
                        </Link>
                      )}
                      {user.role === 'DeliveryPartner' && (
                        <Link to="/delivery" className="px-4 py-2 hover:bg-emerald-500/10 dark:hover:bg-emerald-500/10 hover:text-emerald-500 px-4 py-2 flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-semibold">
                          Driver Dashboard
                        </Link>
                      )}
                      {user.role === 'Admin' && (
                        <Link to="/admin" className="px-4 py-2 hover:bg-emerald-500/10 dark:hover:bg-emerald-500/10 hover:text-emerald-500 px-4 py-2 flex items-center gap-2 text-zinc-700 dark:text-zinc-300 font-semibold">
                          Admin Panel
                        </Link>
                      )}

                      <button
                        onClick={handleLogout}
                        className="w-full text-left px-4 py-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-2 text-red-500 mt-1 border-t border-zinc-100 dark:border-zinc-800/50"
                      >
                        <LogOut className="w-4 h-4" /> Log Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <Link
                to="/login"
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm px-4 py-1.5 rounded-full shadow transition-all duration-200"
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-20 sm:pb-8">
        <Outlet />
      </main>

      {/* Static Footer */}
      <footer className="w-full bg-zinc-50 dark:bg-zinc-950 border-t border-zinc-200 dark:border-zinc-900 py-10 text-xs text-zinc-500 dark:text-zinc-400 mt-auto transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-2 md:grid-cols-4 gap-8">
          <div>
            <h4 className="font-bold text-zinc-900 dark:text-zinc-200 mb-3">VERTEX MARKETPLACE</h4>
            <p className="max-w-[200px]">Premium multi-vendor e-commerce portfolio demonstration. Dark design system.</p>
          </div>
          <div>
            <h4 className="font-bold text-zinc-900 dark:text-zinc-200 mb-3">POLICIES</h4>
            <ul className="space-y-2">
              <li><Link to="/terms" className="hover:text-emerald-500">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:text-emerald-500">Privacy Policy</Link></li>
              <li><Link to="/returns" className="hover:text-emerald-500">Returns & Cancellations</Link></li>
              <li><Link to="/shipping" className="hover:text-emerald-500">Shipping Policy</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-zinc-900 dark:text-zinc-200 mb-3">COMPANY</h4>
            <ul className="space-y-2">
              <li><Link to="/about" className="hover:text-emerald-500">About Us</Link></li>
              <li><Link to="/contact" className="hover:text-emerald-500">Contact Us</Link></li>
              <li><span className="text-zinc-600 dark:text-zinc-700">Careers (Placeholder)</span></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-zinc-900 dark:text-zinc-200 mb-3">COMPLIANCE</h4>
            <p>GSTIN billing active on checkout invoices. Flat GST rates displayed per item details.</p>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar (Visible only on mobile views) */}
      <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/80 dark:bg-zinc-950/80 backdrop-blur border-t border-zinc-200 dark:border-zinc-900 h-14 flex items-center justify-around">
        <Link to="/" className={`flex flex-col items-center gap-0.5 text-zinc-500 dark:text-zinc-400 ${location.pathname === '/' ? 'text-emerald-500 dark:text-emerald-400' : ''}`}>
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-medium">Explore</span>
        </Link>
        <Link to="/products" className={`flex flex-col items-center gap-0.5 text-zinc-500 dark:text-zinc-400 ${location.pathname === '/products' ? 'text-emerald-500 dark:text-emerald-400' : ''}`}>
          <Search className="w-5 h-5" />
          <span className="text-[10px] font-medium">Search</span>
        </Link>
        <Link to="/cart" className={`flex flex-col items-center gap-0.5 text-zinc-500 dark:text-zinc-400 relative ${location.pathname === '/cart' ? 'text-emerald-500 dark:text-emerald-400' : ''}`}>
          <ShoppingBag className="w-5 h-5" />
          {cartCount > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 bg-emerald-500 text-white font-bold text-[9px] rounded-full flex items-center justify-center">{cartCount}</span>}
          <span className="text-[10px] font-medium">Cart</span>
        </Link>
        <Link to="/wishlist" className={`flex flex-col items-center gap-0.5 text-zinc-500 dark:text-zinc-400 ${location.pathname === '/wishlist' ? 'text-emerald-500 dark:text-emerald-400' : ''}`}>
          <Heart className="w-5 h-5" />
          <span className="text-[10px] font-medium">Wishlist</span>
        </Link>
        <Link to="/profile" className={`flex flex-col items-center gap-0.5 text-zinc-500 dark:text-zinc-400 ${location.pathname === '/profile' ? 'text-emerald-500 dark:text-emerald-400' : ''}`}>
          <User className="w-5 h-5" />
          <span className="text-[10px] font-medium">Profile</span>
        </Link>
      </div>
    </div>
  );
};

export default CustomerLayout;
