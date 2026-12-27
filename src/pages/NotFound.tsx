import { Link } from 'react-router';
import { usePageTitle } from '../usePageTitle';

export function NotFound() {
  usePageTitle('Page not found');

  return (
    <section className="page-top" style={{ paddingBottom: 140 }}>
      <div className="mat cs-block" style={{ textAlign: 'center', padding: '56px 32px' }}>
        <div className="mono" style={{ color: 'var(--fnt)', marginBottom: 12 }}>404</div>
        <h1 style={{ fontSize: 32, marginBottom: 12 }}>That page doesn't exist.</h1>
        <p style={{ marginBottom: 26 }}>It may have moved, or the link may be wrong.</p>
        <Link className="btn btn-p" to="/">Back to the home page</Link>
      </div>
    </section>
  );
}
