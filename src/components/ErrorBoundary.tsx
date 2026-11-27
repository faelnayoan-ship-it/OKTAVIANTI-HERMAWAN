import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan antarmuka yang tidak terduga.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('NexCode ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#0A0A0A] text-[#F3F4F6] p-6">
          <div className="max-w-md w-full rounded-xl border border-[#262B36] bg-[#12141A] p-6 space-y-4">
            <div className="flex items-center gap-3 text-red-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h1 className="text-lg font-semibold">Terjadi Kesalahan Aplikasi</h1>
            </div>
            <p className="text-sm text-[#9CA3AF] break-words">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 rounded-lg bg-[#06B6D4] px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Studio
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
