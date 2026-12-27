import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode; onReset?: () => void };
type State = { error: Error | null };

/**
 * Catches a render error in a route so it costs the visitor the page content
 * rather than the whole site. The nav and footer sit outside this boundary, so
 * they survive and there is always a way out.
 *
 * Error boundaries have to be class components; there is no hook equivalent.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // No error-reporting service is wired up, so the console is the only record.
    // Swap this for the reporter's capture() call if one is ever added.
    console.error('Route failed to render:', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <section className="page-top">
        <div className="mat cs-block" style={{ textAlign: 'center', padding: '56px 32px' }}>
          <div className="mono" style={{ color: 'var(--fnt)', marginBottom: 12 }}>Error</div>
          <h1 style={{ fontSize: 32, marginBottom: 12 }}>This page didn't load.</h1>
          <p style={{ marginBottom: 26 }}>
            Something went wrong rendering it. The rest of the site still works.
          </p>
          <button
            className="btn btn-p"
            onClick={() => { this.setState({ error: null }); this.props.onReset?.(); }}
          >
            Try again
          </button>
        </div>
      </section>
    );
  }
}
