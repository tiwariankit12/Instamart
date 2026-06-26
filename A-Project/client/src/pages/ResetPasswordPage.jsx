import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Key, Lock } from 'lucide-react';
import { useResetPasswordMutation } from '../features/auth/authApiSlice.js';
import { useToast } from '../components/Toast.jsx';

const ResetPasswordPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const token = searchParams.get('token');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetPassword, { isLoading }] = useResetPasswordMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!token) {
      return showToast('Reset token is missing in URL.', 'error');
    }

    if (password.length < 6) {
      return showToast('Password must be at least 6 characters long.', 'warning');
    }

    if (password !== confirmPassword) {
      return showToast('Passwords do not match.', 'warning');
    }

    try {
      await resetPassword({ token, password }).unwrap();
      showToast('Password reset successfully! Please log in with your new password.');
      navigate('/login');
    } catch (err) {
      showToast(err?.data?.message || 'Failed to reset password. Token may be invalid/expired.', 'error');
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
          <Lock className="w-12 h-12 text-emerald-400 mx-auto" />
          <h3 className="text-lg font-bold text-zinc-200 mt-3">Choose New Password</h3>
          <p className="text-xs text-zinc-400 mt-1">Please enter your new password below.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">New Password</label>
            <div className="mt-1 relative">
              <Key className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
              />
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Confirm Password</label>
            <div className="mt-1 relative">
              <Key className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !password || password !== confirmPassword}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all mt-6 text-sm disabled:opacity-50"
          >
            <span>{isLoading ? 'Resetting...' : 'Change Password'}</span>
          </button>
        </form>
      </motion.div>
    </div>
  );
};

export default ResetPasswordPage;
