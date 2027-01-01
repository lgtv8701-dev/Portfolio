import { useState } from 'react';
import { usePageTitle } from '../usePageTitle';
import { projects, categories } from '../data/projects';
import { WorkCard } from '../components/WorkCard';
import { SectionHead } from '../components/SectionHead';
import { LiquidIndicator } from '../components/LiquidIndicator';

type Category = (typeof categories)[number];

export function Work() {
  usePageTitle('Work', 'Case studies across fintech, social platforms at scale, internal AI tooling, health insurance and core banking.');
  const [active, setActive] = useState<Category>('All');

  const shown = active === 'All' ? projects : projects.filter(p => p.category === active);

  return (
    <section className="page-top">
      <SectionHead
        as="h1"
        kicker="Selected work"
        title="Five engagements, five domains."
        blurb="Every engagement below is a real delivery. Open one for the context, the constraint and what changed."
      />

      <div className="filters lm-group" role="group" aria-label="Filter work by domain">
        {categories.map(c => (
          <button
            key={c}
            aria-pressed={active === c}
            data-active={active === c || undefined}
            onClick={() => setActive(c)}
          >
            {c}
          </button>
        ))}
        <LiquidIndicator deps={[active]} />
      </div>

      <div className="work two" data-testid="work-grid">
        {shown.map(p => <WorkCard key={p.slug} project={p} as="h2" />)}
      </div>

      {shown.length === 0 && <p style={{ color: 'var(--mut)' }}>Nothing in that category yet.</p>}
    </section>
  );
}
