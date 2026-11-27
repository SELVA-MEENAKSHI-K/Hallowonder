import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: (reset: () => void, error: Error) => ReactNode;
  onError?: (error: Error) => void;
  resetKey?: string;
}
interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };
  static getDerivedStateFromError(error: Error): State {
    return { error };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.warn('Caught by ErrorBoundary:', error, info.componentStack);
    this.props.onError?.(error);
  }
  componentDidUpdate(prev: Props) {
    if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
  }
  reset = () => this.setState({ error: null });
  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback(this.reset, this.state.error);
      return (
        <div role="alert" className="panel mx-auto my-10 flex max-w-lg flex-col items-center gap-3 p-8 text-center">
          <div className="text-6xl" aria-hidden="true">🙈</div>
          <h2 className="text-2xl font-extrabold text-ink">Oh no, a sleepy gremlin tangled the wires!</h2>
          <p>Something did not load properly. Your saved things are safe.</p>
          <button className="btn btn-primary" onClick={this.reset}>Try again</button>
        </div>
      );
    }
    return this.props.children;
  }
}
