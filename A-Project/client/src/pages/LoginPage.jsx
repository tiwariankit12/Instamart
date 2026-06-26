import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { motion } from 'framer-motion';
import { LogIn, Key, Mail, ShieldAlert } from 'lucide-react';
import { useLoginMutation, useGoogleLoginMutation } from '../features/auth/authApiSlice.js';
import { setCredentials } from '../features/auth/authSlice.js';
import { useToast } from '../components/Toast.jsx';

const loginSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const { showToast } = useToast();

  const [login, { isLoading }] = useLoginMutation();
  const [googleLogin] = useGoogleLoginMutation();

  // Determine redirection path (fallback to home)
  const fromPath = location.state?.from?.pathname || '/';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data) => {
    try {
      const res = await login(data).unwrap();
      dispatch(setCredentials({ user: res.user, token: res.token }));
      showToast('Logged in successfully!');
      
      // Redirect based on role
      if (res.user.role === 'Vendor') navigate('/vendor');
      else if (res.user.role === 'DeliveryPartner') navigate('/delivery');
      else if (res.user.role === 'Admin') navigate('/admin');
      else navigate(fromPath, { replace: true });
    } catch (err) {
      showToast(err?.data?.message || 'Login failed. Please check credentials.', 'error');
    }
  };

  const handleGoogleMockLogin = async () => {
    try {
      const res = await googleLogin({
        email: 'customer@gmail.com', // Mocks Google OAuth using customer details
        name: 'Sumit Gupta',
        profilePhoto: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?q=80&w=200',
      }).unwrap();
      dispatch(setCredentials({ user: res.user, token: res.token }));
      showToast('Successfully signed in with Google (Mock).');
      navigate('/');
    } catch (err) {
      showToast('Google login failed.', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md p-8 rounded-2xl glass text-zinc-100 flex flex-col gap-6"
      >
        <div className="text-center">
          <Link to="/" className="text-2xl font-bold tracking-wider text-emerald-500">
            VERTEX<span className="text-zinc-600 font-light">.</span>
          </Link>
          <p className="text-xs text-zinc-400 mt-1.5 uppercase tracking-wide">Merchant & Customer Login</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">Email Address</label>
            <div className="mt-1 relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
              <input
                type="email"
                placeholder="developer@vercel.com"
                {...register('email')}
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
              />
            </div>
            {errors.email && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> {errors.email.message}</p>}
          </div>

          <div>
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-zinc-400 uppercase tracking-wide">Password</label>
              <Link to="/forgot-password" className="text-xs text-emerald-400 hover:text-emerald-300">Forgot Password?</Link>
            </div>
            <div className="mt-1 relative">
              <Key className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
              <input
                type="password"
                placeholder="••••••••"
                {...register('password')}
                className="w-full bg-zinc-900/50 border border-zinc-800 rounded-lg py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-emerald-500 text-zinc-200"
              />
            </div>
            {errors.password && <p className="text-red-400 text-xs mt-1 flex items-center gap-1"><ShieldAlert className="w-3 h-3" /> {errors.password.message}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-semibold py-2.5 rounded-lg shadow-lg flex items-center justify-center gap-2 transition-all mt-6 text-sm disabled:opacity-55"
          >
            <LogIn className="w-4 h-4" />
            <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="relative flex py-2 items-center">
          <div className="flex-grow border-t border-zinc-800"></div>
          <span className="flex-shrink mx-4 text-zinc-500 text-xs uppercase tracking-wide font-medium">Or continue with</span>
          <div className="flex-grow border-t border-zinc-800"></div>
        </div>

        {/* Google mock sign in */}
        <button
          onClick={handleGoogleMockLogin}
          className="w-full bg-zinc-900 border border-zinc-800 hover:bg-zinc-800/80 text-zinc-200 font-semibold py-2 rounded-lg flex items-center justify-center gap-2.5 transition-all text-sm"
        >
          <svg className="w-4.5 h-4.5" viewBox="0 0 24 24">
            <path
              fill="currentColor"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="currentColor"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="currentColor"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="currentColor"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Google Accounts</span>
        </button>

        <p className="text-center text-xs text-zinc-400 mt-2">
          New to Vertex?{' '}
          <Link to="/register" className="text-emerald-400 hover:text-emerald-300 font-semibold">
            Create Account
          </Link>
        </p>
      </motion.div>
    </div>
  );
};

export default LoginPage;
