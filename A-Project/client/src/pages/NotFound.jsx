import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldAlert, Home } from 'lucide-react';

const NotFound = () => {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center gap-6 px-4">
      <ShieldAlert className="w-16 h-16 text-emerald-400 animate-pulse" />
      
      <div className="space-y-2">
        <h1 className="text-5xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight">404</h1>
        <h2 className="text-lg font-bold text-zinc-800 dark:text-zinc-300">Page Not Found</h2>
        <p className="text-sm text-zinc-500 max-w-sm">
          The link you followed may be broken or the dashboard route requires elevated verification clearances.
        </p>
      </div>

      <Link
        to="/"
        className="bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-xs px-6 py-3 rounded-full flex items-center gap-2 shadow-lg shadow-emerald-500/10 transition-colors"
      >
        <Home className="w-4 h-4" />
        <span>Return to Shop Home</span>
      </Link>
    </div>
  );
};

export default NotFound;
