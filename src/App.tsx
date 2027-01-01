import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useCardCursor } from './useCardCursor';
import { Backdrop } from './components/Backdrop';
import { Nav } from './components/Nav';
import { Footer } from './components/Footer';
import { Analytics } from '@vercel/analytics/react';
import { Home } from './pages/Home';
import { Work } from './pages/Work';
import { WorkDetail } from './pages/WorkDetail';
import { Skills } from './pages/Skills';
import { Experience } from './pages/Experience';
import { About } from './pages/About';
import { Contact } from './pages/Contact';
import { Demo } from './pages/Demo';
import { NotFound } from './pages/NotFound';

/** New route, top of the page — but never fight a user who linked to an anchor. */
function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) return;
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);
  return null;
}

export function App() {
  useCardCursor();
  const { pathname } = useLocation();

  return (
    <>
      <Backdrop />
      <ScrollToTop />
      <a className="skip-link" href="#main">Skip to content</a>
      <Nav />
      <main id="main" className="wrap">
        {/* Keyed on the path so navigating away from a broken route clears it. */}
        <ErrorBoundary key={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/work" element={<Work />} />
            <Route path="/work/:slug" element={<WorkDetail />} />
            <Route path="/skills" element={<Skills />} />
            <Route path="/experience" element={<Experience />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/demo" element={<Demo />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
      {/* Page views only, and no cookie — so there is no consent banner to
          add, and nothing to declare. The script and its beacon are both
          same-origin under /_vercel/insights, which the CSP's 'self' already
          covers; a third-party analytics script would have needed the policy
          widened, which is most of why this one. It still has to be switched
          on for the project in the Vercel dashboard: until then this renders
          nothing and costs nothing. */}
      <Analytics />
    </>
  );
}
