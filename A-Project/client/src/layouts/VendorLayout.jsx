import React from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Store,
  Box,
  ShoppingBag,
  BarChart2,
  MessageSquare,
  Settings,
  LogOut,
  ChevronRight,
  Home,
} from 'lucide-react';
import { selectCurrentUser, logout } from '../features/auth/authSlice.js';
import { useLogoutUserMutation } from '../features/auth/authApiSlice.js';
import { useGetVendorProfileQuery } from '../features/vendor/vendorApiSlice.js';
import { useToast } from '../components/Toast.jsx';

const VendorLayout = () => {
  const user = useSelector(selectCurrentUser);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const { data: profileData } = useGetVendorProfileQuery();
  const [logoutUser] = useLogoutUserMutation();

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

  const navItems = [
    { label: 'Overview', path: '/vendor', icon: BarChart2 },
    { label: 'Products Catalog', path: '/vendor/products', icon: Box },
    { label: 'Store Orders', path: '/vendor/orders', icon: ShoppingBag },
    { label: 'Client Messages', path: '/vendor/chat', icon: MessageSquare },
    { label: 'Customizations', path: '/vendor/settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row font-sans">
      {/* Sidebar navigation */}
      <aside className="w-full md:w-64 bg-zinc-900 border-b md:border-b-0 md:border-r border-zinc-800 flex flex-col justify-between shrink-0">
        <div>
          {/* Header branding */}
          <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Store className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-sm tracking-wide uppercase text-zinc-200">
                {profileData?.profile?.storeName ? profileData.profile.storeName.substring(0, 16) : 'Merchant Portal'}
              </span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all ${
                    isActive
                      ? 'bg-emerald-500 text-white font-medium shadow-md shadow-emerald-500/10'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5" />}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User control footer */}
        <div className="p-4 border-t border-zinc-800 space-y-2">
          <Link
            to="/"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800 transition-all"
          >
            <Home className="w-4 h-4" />
            <span>Customer View</span>
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-red-400 hover:text-red-300 hover:bg-red-950/20 transition-all"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main dashboard content container */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar info */}
        <header className="h-16 border-b border-zinc-800 bg-zinc-900/50 backdrop-blur px-8 flex items-center justify-between shrink-0">
          <h2 className="font-bold text-lg text-zinc-200">
            {navItems.find((item) => item.path === location.pathname)?.label || 'Seller Panel'}
          </h2>

          <div className="flex items-center gap-3">
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
              Verified Merchant
            </span>
            <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700">
              {profileData?.profile?.logo ? (
                <img src={profileData.profile.logo} alt="logo" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-bold text-zinc-400">
                  M
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content wrap */}
        <main className="flex-grow p-8 overflow-y-auto bg-zinc-950">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default VendorLayout;
