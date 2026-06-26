import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { UserPlus, User, Mail, Key, Phone, Store, CreditCard, ShieldAlert, Truck } from 'lucide-react';
import { useRegisterMutation } from '../features/auth/authApiSlice.js';
import { useToast } from '../components/Toast.jsx';

const RegisterPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [registerUser, { isLoading }] = useRegisterMutation();
  const [selectedRole, setSelectedRole] = useState('Customer');

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    // Structure payload based on roles
    const payload = {
      name: data.name,
      email: data.email,
      password: data.password,
      role: selectedRole,
      phone: data.phone,
    };

    if (selectedRole === 'Vendor') {
      payload.vendorDetails = {
        storeName: data.storeName,
        description: data.storeDescription,
        gstIn: data.gstIn,
        bankDetails: {
          bankName: data.bankName,
          accountHolderName: data.accountHolderName,
          accountNumber: data.accountNumber,
          ifscCode: data.ifscCode,
        },
      };
    } else if (selectedRole === 'DeliveryPartner') {
      payload.deliveryDetails = {
        vehicleType: data.vehicleType,
        vehicleNumber: data.vehicleNumber,
        drivingLicenseUrl: data.drivingLicenseUrl || 'https://images.unsplash.com/photo-1554774853-aae0a22c8aa4?q=80&w=400',
      };
    }

    try {
      await registerUser(payload).unwrap();
      showToast('Registration successful! Check your email for OTP verification.', 'success');
      navigate('/verify-otp', { state: { email: data.email } });
    } catch (err) {
      showToast(err?.data?.message || 'Registration failed. Try again.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg p-8 rounded-2xl glass text-zinc-100 flex flex-col gap-6"
      >
        <div className="text-center">
          <Link to="/" className="text-2xl font-bold tracking-wider text-emerald-500">
            VERTEX<span className="text-zinc-600 font-light">.</span>
          </Link>
          <h3 className="text-sm font-semibold text-zinc-400 mt-1.5 uppercase tracking-wide">Create New Account</h3>
        </div>

        {/* Role Picker Buttons */}
        <div className="grid grid-cols-3 gap-2 bg-zinc-900/60 p-1 rounded-xl border border-zinc-800">
          {['Customer', 'Vendor', 'DeliveryPartner'].map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setSelectedRole(role)}
              className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                selectedRole === role
                  ? 'bg-emerald-500 text-white shadow'
                  : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              {role === 'DeliveryPartner' ? 'Driver' : role}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Common fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Full Name</label>
              <div className="mt-1 relative">
                <User className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Sumit Gupta"
                  required
                  {...register('name')}
                  className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Email Address</label>
              <div className="mt-1 relative">
                <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                <input
                  type="email"
                  placeholder="sumit@gmail.com"
                  required
                  {...register('email')}
                  className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Password</label>
              <div className="mt-1 relative">
                <Key className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                <input
                  type="password"
                  placeholder="••••••••"
                  required
                  {...register('password')}
                  className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Phone Number</label>
              <div className="mt-1 relative">
                <Phone className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                <input
                  type="tel"
                  placeholder="9876543210"
                  required
                  {...register('phone')}
                  className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                />
              </div>
            </div>
          </div>

          {/* Dynamic Vendor Sub-Form */}
          <AnimatePresence mode="wait">
            {selectedRole === 'Vendor' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="space-y-4 border-t border-zinc-800 pt-4 overflow-hidden"
              >
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <Store className="w-4 h-4" /> Store Details
                </h4>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Store Name</label>
                    <input
                      type="text"
                      placeholder="My Premium Electronics"
                      required
                      {...register('storeName')}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">GSTIN</label>
                    <input
                      type="text"
                      placeholder="09AAAAA1111A1Z1"
                      required
                      {...register('gstIn')}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Store Description</label>
                  <textarea
                    placeholder="Brief details about what your store sells..."
                    {...register('storeDescription')}
                    rows={2}
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200 resize-none"
                  />
                </div>

                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2 pt-2 border-t border-zinc-800/40">
                  <CreditCard className="w-4 h-4" /> Bank Account Settings
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Bank Name</label>
                    <input
                      type="text"
                      placeholder="HDFC Bank"
                      required
                      {...register('bankName')}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Account Holder</label>
                    <input
                      type="text"
                      placeholder="Merchant Enterprises"
                      required
                      {...register('accountHolderName')}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Account Number</label>
                    <input
                      type="text"
                      placeholder="5010022334455"
                      required
                      {...register('accountNumber')}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">IFSC Code</label>
                    <input
                      type="text"
                      placeholder="HDFC0000123"
                      required
                      {...register('ifscCode')}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {/* Dynamic Delivery Partner Sub-Form */}
            {selectedRole === 'DeliveryPartner' && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="space-y-4 border-t border-zinc-800 pt-4 overflow-hidden"
              >
                <h4 className="text-xs font-bold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <Truck className="w-4 h-4" /> Courier Vehicle Details
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Vehicle Type</label>
                    <select
                      {...register('vehicleType')}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                    >
                      <option value="Bike">Motorbike</option>
                      <option value="Scooter">Scooter</option>
                      <option value="Van">Delivery Van</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Vehicle Number</label>
                    <input
                      type="text"
                      placeholder="DL3S-CQ-1234"
                      required
                      {...register('vehicleNumber')}
                      className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Driving License Link (Photo URL)</label>
                  <input
                    type="text"
                    placeholder="https://images.unsplash.com/..."
                    {...register('drivingLicenseUrl')}
                    className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
                  />
                  <p className="text-[10px] text-zinc-500 mt-1">Submit a valid driver license photo URL for admin vetting approvals.</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all mt-6 text-sm disabled:opacity-55"
          >
            <UserPlus className="w-4 h-4" />
            <span>{isLoading ? 'Creating Account...' : 'Register'}</span>
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400 mt-2">
          Already have an account?{' '}
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold">
            Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default RegisterPage;
