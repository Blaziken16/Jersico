import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an unhandled render error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--bg,#111)] text-[var(--ink,#fff)] flex flex-col items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-[var(--card,#1a1a1a)] border border-[var(--line,#333)] rounded-3xl p-6 sm:p-8 shadow-2xl space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center mx-auto">
              <AlertTriangle size={28} />
            </div>

            <div>
              <h2 className="font-anton text-2xl uppercase tracking-wider">Something went wrong</h2>
              <p className="text-xs text-[var(--mut,#888)] mt-1.5 leading-relaxed">
                The store interface encountered an unexpected render issue. Your cart and stored data are safe.
              </p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={this.handleReset}
                className="flex-1 py-3 px-4 rounded-xl border border-[var(--line,#333)] hover:bg-[var(--line,#222)] text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Try Again
              </button>
              <button
                onClick={this.handleReload}
                className="flex-1 py-3 px-4 rounded-xl bg-[var(--ink,#fff)] text-[var(--bg,#000)] hover:opacity-90 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-opacity cursor-pointer shadow"
              >
                <RotateCcw size={14} />
                <span>Reload Store</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
