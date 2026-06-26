import React from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Shield,
  BarChart2,
  CheckSquare,
  Users,
  Map,
  AlertOctagon,
  LogOut,
  ChevronRight,
  Home,
  Truck,
} from 'lucide-react';
import { selectCurrentUser, logout } from '../features/auth/authSlice.js';
import { useLogoutUserMutation } from '../features/auth/authApiSlice.js';
import { useToast } from '../components/Toast.jsx';

const AdminLayout = () => {
  const user = useSelector(selectCurrentUser);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showToast } = useToast();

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
    { label: 'Overview', path: '/admin', icon: BarChart2 },
    { label: 'Merchant Approvals', path: '/admin/merchants', icon: CheckSquare },
    { label: 'Courier Approvals', path: '/admin/couriers', icon: Truck },
    { label: 'Live Tracking Map', path: '/admin/tracking', icon: Map },
    { label: 'Refund Disputes', path: '/admin/disputes', icon: AlertOctagon },
    { label: 'Users Directory', path: '/admin/users', icon: Users },
  ];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col md:flex-row font-sans">
      {/* Sidebar navigation */}
      <aside className="w-full md:w-64 bg-zinc-900 border-b md:border-b-0 md:border-r border-zinc-800 flex flex-col justify-between shrink-0">
        <div>
          {/* Header branding */}
          <div className="p-6 border-b border-zinc-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" />
              <span className="font-bold text-sm tracking-wide uppercase text-zinc-200">
                Admin Console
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
                    <item.icon className="w-4.5 h-4.5" />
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
            <span>Store Home</span>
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
            {navItems.find((item) => item.path === location.pathname)?.label || 'System Admin'}
          </h2>

          <div className="flex items-center gap-2">
            <span className="text-xs px-2.5 py-1 rounded-full bg-red-500/10 text-red-400 font-semibold border border-red-500/20 uppercase tracking-wider">
              Root Level
            </span>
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

export default AdminLayout;
