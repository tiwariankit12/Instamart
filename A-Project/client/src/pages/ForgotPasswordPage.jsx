import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, HelpCircle } from 'lucide-react';
import { useForgotPasswordMutation } from '../features/auth/authApiSlice.js';
import { useToast } from '../components/Toast.jsx';
import { Link } from 'react-router-dom';

const ForgotPasswordPage = () => {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [forgotPassword, { isLoading }] = useForgotPasswordMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) return showToast('Please enter your email.', 'warning');

    try {
      await forgotPassword({ email }).unwrap();
      showToast('If an account exists, a reset link has been sent to your email.');
      setEmail('');
    } catch (err) {
      showToast(err?.data?.message || 'Error processing request.', 'error');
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
          <HelpCircle className="w-12 h-12 text-emerald-400 mx-auto animate-bounce" />
          <h3 className="text-lg font-bold text-zinc-200 mt-3">Reset Password</h3>
          <p className="text-xs text-zinc-400 mt-1">Enter your registered email to request a reset link.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-wide">Email Address</label>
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

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all mt-6 text-sm disabled:opacity-50"
          >
            <span>{isLoading ? 'Sending Request...' : 'Send Reset Link'}</span>
          </button>
        </form>

        <p className="text-center text-xs text-zinc-400 mt-2">
          Back to{' '}
          <Link to="/login" className="text-emerald-400 hover:text-emerald-300 font-semibold">
            Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default ForgotPasswordPage;
