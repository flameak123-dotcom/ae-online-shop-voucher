import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'မမျှော်လင့်ထားသော အမှားတစ်ခု ဖြစ်ပွားခဲ့ပါသည်။',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI Error:', error, info);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyDetail = this.state.errorMessage;
    try {
      const parsed = JSON.parse(this.state.errorMessage) as { error?: string };
      if (parsed && typeof parsed.error === 'string') {
        friendlyDetail = parsed.error.includes('Missing or insufficient permissions')
          ? 'ဒေတာဝင်ရောက်ခွင့် မရှိပါ။ ခွင့်ပြုထားသော Gmail အကောင့်ဖြင့် ဝင်ရောက်ထားခြင်း ရှိမရှိ စစ်ဆေးပါ။'
          : parsed.error;
      }
    } catch {
      // Non-JSON error message, keep as-is
    }

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F9] p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="text-lg font-bold text-[#0D2B52] mb-2">စနစ်အမှား ဖြစ်ပွားခဲ့ပါသည်</h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6 break-words">
            {friendlyDetail}
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D2B52] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#163C6E] transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>ပြန်လည်ဖွင့်မည်</span>
          </button>
        </div>
      </div>
    );
  }
}
