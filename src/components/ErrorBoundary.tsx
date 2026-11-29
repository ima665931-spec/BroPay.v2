import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected application error.',
    };
  }

  override componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App ErrorBoundary caught error:', error, info);
  }

  override render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let parsedError: { error?: string; operationType?: string; path?: string | null } | null = null;
    try {
      const candidate = JSON.parse(this.state.message) as {
        error?: string;
        operationType?: string;
        path?: string | null;
      };
      if (candidate && typeof candidate === 'object' && candidate.error) {
        parsedError = candidate;
      }
    } catch {
      parsedError = null;
    }

    const displayMessage = parsedError?.error || this.state.message;
    const isQuotaError = displayMessage.toLowerCase().includes('quota exceeded');

    return (
      <div className="min-h-screen bg-[#F7F8FA] text-neutral-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl bg-white border border-red-200 shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600">
              <AlertTriangle size={20} />
            </div>
            <div>
              <h1 className="text-base font-bold text-neutral-950">Something went wrong</h1>
              <p className="text-xs text-neutral-500">
                {parsedError?.operationType
                  ? `Database ${parsedError.operationType} check failed`
                  : 'BroPay encountered a runtime issue'}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-neutral-50 border border-neutral-200 p-3 text-xs text-neutral-700 break-words">
            {isQuotaError
              ? 'Daily Firestore quota has been reached. Quota resets tomorrow, or upgrade the Firebase plan in the Firebase Console.'
              : displayMessage}
          </div>

          {parsedError?.path && (
            <p className="text-[11px] font-mono text-neutral-500 break-all">
              Path: {parsedError.path}
            </p>
          )}

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="w-full py-3 rounded-xl bg-[#FFD600] text-[#0A0A0A] text-sm font-bold flex items-center justify-center gap-2 hover:bg-[#FFC107] transition-colors"
          >
            <RefreshCw size={16} />
            Reload BroPay
          </button>
        </div>
      </div>
    );
  }
}
