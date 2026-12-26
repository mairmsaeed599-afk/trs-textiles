import React from 'react';

interface State {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('TRS TEXTILES UI Error:', error); 
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F6F2] flex items-center justify-center p-6 text-center">
          <div className="max-w-md bg-white border border-[#E5E0D6] p-8 space-y-4">
            <p className="text-xs uppercase tracking-widest text-[#A68218] font-semibold">TRS TEXTILES</p>
            <h1 className="font-serif text-2xl font-semibold text-[#0B1F3A]">Something went wrong</h1>
            <p className="text-sm text-[#0B1F3A]/70">
              An unexpected display issue occurred. Please reload the page to continue shopping.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-[#0B1F3A] text-white text-sm font-medium hover:bg-[#16325B] cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
