import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-[50vh] flex flex-col items-center justify-center text-center p-6 gap-5">
          <ShieldAlert className="w-14 h-14 text-emerald-400" />
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-zinc-800 dark:text-zinc-200">Something went wrong</h2>
            <p className="text-xs text-zinc-500 max-w-sm">
              We encountered an unexpected interface render error. Try refreshing the page.
            </p>
          </div>
          <button
            onClick={() => window.location.reload()}
            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs px-5 py-2.5 rounded-full flex items-center gap-1.5 shadow"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reload Portal</span>
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
