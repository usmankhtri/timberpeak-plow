import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw, Trash2 } from 'lucide-react';
import { resetLocalSave } from '../game/rules';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected simulator error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('Timberpeak Plow ErrorBoundary:', error, info.componentStack);
    }
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndReload = () => {
    resetLocalSave();
    window.location.reload();
  };

  public render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-6 text-[#fdf8f0]"
        style={{ background: 'linear-gradient(160deg, #16202a 0%, #243344 100%)' }}
        role="alert"
      >
        <div
          className="w-full max-w-md rounded-2xl border-2 border-[#f59e0b]/40 p-6 sm:p-8 text-center shadow-2xl"
          style={{ backgroundColor: '#1f2a36' }}
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#b8372b]/25 border border-[#b8372b]/50 text-[#fca5a5]">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[#fffaf0]">
            Snowdrift Interruption
          </h1>
          <p className="mt-2 text-sm text-[#adc2d6] leading-relaxed">
            Timberpeak Plow hit an unexpected snag. Your progress is safe in your save file—try reloading or resetting local storage if the issue persists.
          </p>
          {this.state.message && (
            <div className="mt-3 rounded-xl bg-[#131b24] border border-white/10 px-3 py-2 text-left text-[11px] font-mono text-[#fca5a5] break-words">
              {this.state.message}
            </div>
          )}

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 justify-center">
            <button
              type="button"
              onClick={this.handleReload}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#b8372b] hover:bg-[#9e2b20] font-bold text-sm text-[#fdf8f0] shadow-[0_4px_0_#721c15] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Game
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#2d3b4b] hover:bg-[#3a4b5f] font-bold text-sm text-[#fde68a] cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Reset Local Save
            </button>
          </div>
        </div>
      </div>
    );
  }
}
