import React, { useEffect, useState } from 'react';
import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Navigation,
  DollarSign,
  User,
  LogOut,
  MapPin,
  Home,
  Power,
} from 'lucide-react';
import { selectCurrentUser, logout } from '../features/auth/authSlice.js';
import { useLogoutUserMutation } from '../features/auth/authApiSlice.js';
import {
  useGetEarningsSummaryQuery,
  useToggleAvailabilityMutation,
  useUpdateCoordinatesMutation,
} from '../features/delivery/deliveryApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { useSocket } from '../components/SocketContext.jsx';

const DeliveryPartnerLayout = () => {
  const user = useSelector(selectCurrentUser);
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showToast } = useToast();
  const socket = useSocket();

  const { data: earningsData, refetch: refetchEarnings } = useGetEarningsSummaryQuery();
  const [toggleOnline] = useToggleAvailabilityMutation();
  const [updateCoords] = useUpdateCoordinatesMutation();
  const [logoutUser] = useLogoutUserMutation();

  const isOnline = earningsData?.summary?.isOnline || false;

  // Periodically send coordinates if driver is online
  useEffect(() => {
    let watchId = null;

    if (isOnline) {
      if ('geolocation' in navigator) {
        // High accuracy GPS listener
        watchId = navigator.geolocation.watchPosition(
          async (position) => {
            const { latitude, longitude } = position.coords;
            try {
              // Update database coordinates
              await updateCoords({ lat: latitude, lng: longitude }).unwrap();
              
              // Find if driver has active order and send socket coord stream
              if (socket) {
                socket.emit('driver_coordinate_stream', {
                  driverId: user.id,
                  lat: latitude,
                  lng: longitude,
                });
              }
            } catch (err) {}
          },
          (error) => {
            showToast('GPS Error: Please enable location services in your browser settings.', 'warning');
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      } else {
        showToast('Browser does not support GPS Geolocation.', 'error');
      }
    }

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };
  }, [isOnline, socket, user, updateCoords, showToast]);

  // Listen for socket delivery requests
  useEffect(() => {
    if (socket && user) {
      socket.on('new_assignment', (data) => {
        showToast('NEW ASSIGNMENT: You have received a new delivery assignment request!', 'success');
        refetchEarnings();
      });

      return () => {
        socket.off('new_assignment');
      };
    }
  }, [socket, user, refetchEarnings, showToast]);

  const handleToggleOnline = async () => {
    try {
      await toggleOnline(!isOnline).unwrap();
      showToast(`You are now ${!isOnline ? 'ONLINE' : 'OFFLINE'}.`);
      refetchEarnings();
    } catch (err) {
      showToast(err?.data?.message || 'Error toggling availability.', 'error');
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
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans max-w-md mx-auto border-x border-zinc-900 shadow-2xl relative pb-20">
      {/* Mobile Header panel */}
      <header className="bg-zinc-900 border-b border-zinc-800 p-4 sticky top-0 z-30 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full overflow-hidden bg-zinc-800 border border-zinc-700 flex items-center justify-center">
            {user?.profilePhoto ? (
              <img src={user.profilePhoto} alt="driver" className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-zinc-400" />
            )}
          </div>
          <div>
            <h4 className="font-bold text-sm text-zinc-200">{user?.name}</h4>
            <div className="flex items-center gap-1 mt-0.5">
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-500'}`} />
              <span className="text-[10px] text-zinc-400 font-medium tracking-wide uppercase">
                {isOnline ? 'Ready for Jobs' : 'Offline'}
              </span>
            </div>
          </div>
        </div>

        {/* Online / Offline Toggle Button */}
        <button
          onClick={handleToggleOnline}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold transition-all shadow-md ${
            isOnline
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          <span>{isOnline ? 'Go Offline' : 'Go Online'}</span>
        </button>
      </header>

      {/* Main View Port */}
      <main className="flex-1 p-4 overflow-y-auto">
        <Outlet />
      </main>

      {/* Mobile-Centric Bottom Navigation bar */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto z-40 bg-zinc-900 border-t border-zinc-800 h-16 flex items-center justify-around shadow-lg">
        <Link to="/delivery" className={`flex flex-col items-center gap-1 text-zinc-400 ${location.pathname === '/delivery' ? 'text-emerald-400' : ''}`}>
          <Navigation className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Delivery Jobs</span>
        </Link>
        <Link to="/delivery/earnings" className={`flex flex-col items-center gap-1 text-zinc-400 ${location.pathname === '/delivery/earnings' ? 'text-emerald-400' : ''}`}>
          <DollarSign className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Earnings logs</span>
        </Link>
        <Link to="/" className="flex flex-col items-center gap-1 text-zinc-400 hover:text-zinc-200">
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Customer Site</span>
        </Link>
        <button
          onClick={handleLogout}
          className="flex flex-col items-center gap-1 text-red-400 hover:text-red-300"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Log Out</span>
        </button>
      </nav>
    </div>
  );
};

export default DeliveryPartnerLayout;
