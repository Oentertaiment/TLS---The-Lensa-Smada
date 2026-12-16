import { Component, type ErrorInfo, type ReactNode } from 'react';
import { PageContainer } from '../layout/PageContainer';
import { ErrorState } from './ErrorState';

export interface ErrorBoundaryProps {
  children: ReactNode;
  resetKey?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('TLS ErrorBoundary:', error, info.componentStack);
  }

  componentDidUpdate(prevProps: ErrorBoundaryProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <PageContainer className="py-12">
          <ErrorState
            title="Terjadi Kesalahan Tampilan"
            message="Maaf, terjadi kendala saat menampilkan halaman ini. Silakan muat ulang atau kembali ke Homepage."
            onRetry={this.handleReset}
            retryLabel="Muat Ulang Halaman"
            showHomeLink
          />
        </PageContainer>
      );
    }
    return this.props.children;
  }
}
