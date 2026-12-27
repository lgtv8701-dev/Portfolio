import { useParams, Link, Navigate } from 'react-router';
import { usePageTitle } from '../usePageTitle';
import { projects, projectBySlug } from '../data/projects';
import { IconTile } from '../components/Icon';
import { ArrowLeft, ArrowRight } from '../components/Arrow';

export function WorkDetail() {
  const { slug } = useParams();
  const project = slug ? projectBySlug(slug) : undefined;

  usePageTitle(project ? project.client : 'Work', project?.summary);

  if (!project) return <Navigate to="/work" replace />;

  const i = projects.findIndex(p => p.slug === project.slug);
  const prev = projects[i - 1];
  const next = projects[i + 1];

  return (
    <section className="page-top">
      <Link className="tlink" to="/work"><ArrowLeft /> All work</Link>

      <div style={{ margin: '22px 0 32px' }}>
        <div className="dom" style={{ marginBottom: 12 }}>{project.domain}</div>
        <h1 style={{ fontSize: 'clamp(30px,3.8vw,44px)', letterSpacing: '-.035em' }}>
          {project.client}
        </h1>
        <p className="lede" style={{ marginTop: 14 }}>{project.summary}</p>

        <div className="cs-meta">
          <span className="chip">{project.role}</span>
          <span className="chip">{project.period}</span>
          {project.meta.map(m => (
            <span className="chip" key={m.label}>{m.value} {m.label}</span>
          ))}
        </div>

        <div className="heroicons" style={{ marginTop: 20 }}>
          {project.icons.map(id => <IconTile key={id} id={id} small />)}
        </div>
      </div>

      <div className="cs-body">
        <div className="mat cs-block">
          <h2>Context</h2>
          <p>{project.context}</p>
        </div>

        <div className="mat cs-block">
          <h2>The constraint</h2>
          <p>{project.challenge}</p>
        </div>

        <div className="mat cs-block">
          <h2>What I did</h2>
          <ul>{project.approach.map(a => <li key={a}>{a}</li>)}</ul>
        </div>

        <div className="mat cs-block">
          <h2>What changed</h2>
          <ul>{project.outcome.map(o => <li key={o}>{o}</li>)}</ul>
        </div>

        <div className="mat cs-block">
          <h2>Stack</h2>
          <div className="cs-meta" style={{ margin: 0 }}>
            {project.stack.map(s => <span className="chip" key={s}>{s}</span>)}
          </div>
        </div>
      </div>

      <div className="cs-nav">
        {prev ? <Link className="tlink" to={`/work/${prev.slug}`}><ArrowLeft /> {prev.client}</Link> : <span />}
        {next ? <Link className="tlink" to={`/work/${next.slug}`}>{next.client} <ArrowRight /></Link> : <span />}
      </div>
    </section>
  );
}
