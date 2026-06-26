import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { selectCurrentUser, setCredentials } from '../features/auth/authSlice.js';
import { MapPin, User, Mail, Phone, Shield, ShieldCheck, Home } from 'lucide-react';
import { useToast } from '../components/Toast.jsx';
import axios from 'axios';

const Profile = () => {
  const user = useSelector(selectCurrentUser);
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [isUpdating, setIsUpdating] = useState(false);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) return showToast('Name cannot be blank.', 'warning');
    setIsUpdating(true);

    try {
      const res = await axios.put('/api/auth/profile', { name, phone }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.data?.success) {
        dispatch(setCredentials({ user: res.data.user }));
        showToast('Profile details updated successfully.');
      }
    } catch (err) {
      showToast('Error updating profile settings.', 'error');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteAddress = async (addressId) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      const res = await axios.delete(`/api/auth/profile/address/${addressId}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      if (res.data?.success) {
        dispatch(setCredentials({ user: res.data.user }));
        showToast('Address deleted.');
      }
    } catch (e) {
      showToast('Error deleting address.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">Account settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Profile Card Info */}
        <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 self-start space-y-4">
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-16 h-16 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center overflow-hidden">
              {user?.profilePhoto ? (
                <img src={user.profilePhoto} alt="pic" className="w-full h-full object-cover" />
              ) : (
                <User className="w-8 h-8 text-zinc-500" />
              )}
            </div>
            <h3 className="font-bold text-zinc-800 dark:text-zinc-200">{user?.name}</h3>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              Role: {user?.role}
            </span>
          </div>

          <div className="border-t border-zinc-100 dark:border-zinc-800/60 pt-4 space-y-3 text-xs text-zinc-500">
            <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-zinc-400" /> <span>{user?.email}</span></div>
            <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-zinc-400" /> <span>{user?.phone || 'No phone added'}</span></div>
            <div className="flex items-center gap-2"><Shield className="w-4 h-4 text-zinc-400" /> <span className="capitalize">Status: {user?.status}</span></div>
          </div>
        </div>

        {/* Update Profile Settings */}
        <div className="md:col-span-2 space-y-6">
          <form onSubmit={handleUpdateProfile} className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Personal Details</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-xs text-zinc-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Phone Number</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg mt-1 py-1.5 px-3 text-xs text-zinc-200 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isUpdating}
                className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs py-2 px-6 rounded-lg shadow disabled:opacity-50"
              >
                {isUpdating ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </form>

          {/* Shipping Addresses List */}
          <div className="bg-white dark:bg-darkCard border border-zinc-200 dark:border-darkBorder rounded-2xl p-6 space-y-4">
            <h3 className="font-bold text-sm text-zinc-700 dark:text-zinc-300 uppercase tracking-wide">Shipping Destinations</h3>
            
            {user?.savedAddresses?.length === 0 ? (
              <p className="text-xs text-zinc-500 italic">No addresses saved. Add one during cart checkout.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {user?.savedAddresses?.map((addr) => (
                  <div key={addr._id} className="p-4 border border-zinc-200 dark:border-zinc-800 rounded-xl relative flex flex-col gap-2">
                    <div className="flex justify-between items-center text-xs font-bold">
                      <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-emerald-400" /> Destination</span>
                      <button
                        onClick={() => handleDeleteAddress(addr._id)}
                        className="text-red-500 hover:text-red-400 text-[10px] font-bold uppercase tracking-wider"
                      >
                        Remove
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 leading-normal mt-1">
                      {addr.addressLine1}, {addr.addressLine2 ? `${addr.addressLine2}, ` : ''}
                      {addr.city}, {addr.state} - {addr.postalCode}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
