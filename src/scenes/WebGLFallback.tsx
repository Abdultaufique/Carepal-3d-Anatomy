import { AlertTriangle, Cpu } from 'lucide-react';
import { Component, type ErrorInfo, type ReactNode } from 'react';

export function WebGLUnavailableCard({ title = '3D View Unavailable' }: { title?: string }) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-[#060D1F] p-6 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-amber-400/30 bg-amber-500/15 text-amber-300">
        <Cpu className="h-6 w-6" />
      </div>
      <h3 className="mt-3 text-sm font-bold text-white">{title}</h3>
      <p className="mt-1 max-w-xs text-xs text-slate-400">
        WebGL is disabled or unsupported in this browser context. Vitals, charts, and
        clinical simulations remain fully interactive.
      </p>
    </div>
  );
}

interface BoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface BoundaryState {
  hasError: boolean;
  message: string;
}

export class ModelErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[CarePal 3D] Model load error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#060D1F] p-6 text-center">
          <AlertTriangle className="h-8 w-8 text-amber-400" />
          <h3 className="mt-2 text-sm font-bold text-white">
            {this.props.fallbackTitle || '3D Anatomy Asset Failed to Load'}
          </h3>
          <p className="mt-1 max-w-xs text-xs text-slate-400">
            {this.state.message || 'Check local Z-Anatomy GLBs in /models/ and /draco/ decoder.'}
          </p>
        </div>
      );
    }
    return this.props.children;
  }
}
