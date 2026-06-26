import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { ShieldCheck, Mail, ShieldAlert } from 'lucide-react';
import { useVerifyOtpMutation } from '../features/auth/authApiSlice.js';
import { setCredentials } from '../features/auth/authSlice.js';
import { useToast } from '../components/Toast.jsx';

const VerifyOTPPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const [otp, setOtp] = useState('');
  const [email, setEmail] = useState(location.state?.email || '');
  const [verifyOtp, { isLoading }] = useVerifyOtpMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !otp) {
      return showToast('Please enter both email and OTP code.', 'warning');
    }

    try {
      const res = await verifyOtp({ email, otp }).unwrap();
      dispatch(setCredentials({ user: res.user, token: res.token }));
      showToast('Account verified successfully! Welcome to Vertex.');
      
      if (res.user.role === 'Vendor') navigate('/vendor');
      else if (res.user.role === 'DeliveryPartner') navigate('/delivery');
      else if (res.user.role === 'Admin') navigate('/admin');
      else navigate('/');
    } catch (err) {
      showToast(err?.data?.message || 'Verification failed. Try again.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm p-8 rounded-2xl glass text-zinc-100 flex flex-col gap-6"
      >
        <div className="text-center">
          <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto" />
          <h3 className="text-lg font-bold text-zinc-200 mt-3">Account Verification</h3>
          <p className="text-xs text-zinc-400 mt-1">Please enter the 6-digit code sent to your email.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Registered Email</label>
            <div className="mt-1 relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="sumit@gmail.com"
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Verification OTP Code</label>
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} // numbers only
              placeholder="123456"
              className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg mt-1 py-2 px-3 text-center text-xl font-bold tracking-[8px] focus:outline-none focus:border-emerald-500 text-zinc-200"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || otp.length < 6}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all mt-6 text-sm disabled:opacity-50"
          >
            <span>{isLoading ? 'Verifying...' : 'Verify Email'}</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default VerifyOTPPage;
