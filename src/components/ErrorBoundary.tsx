import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  title?: string;
  children: React.ReactNode;
  fallbackActionLabel?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ApexTerm ErrorBoundary]', error, info.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, message: '' });
    this.props.onReset?.();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="error-boundary-box" role="alert">
        <AlertTriangle size={22} className="text-down" />
        <div className="error-boundary-title">{this.props.title ?? 'Component Error'}</div>
        <div className="error-boundary-message">{this.state.message}</div>
        <button type="button" className="btn btn-sm btn-primary" onClick={this.handleReset}>
          <RotateCcw size={13} />
          <span>{this.props.fallbackActionLabel ?? 'Reload Component'}</span>
        </button>
      </div>
    );
  }
}
