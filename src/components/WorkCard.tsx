import { Link } from 'react-router';
import type { Project } from '../data/projects';
import { IconTile } from './Icon';
import { ArrowRight } from './Arrow';

type Props = {
  project: Project;
  /**
   * The card's heading level depends on what precedes it. On the work index
   * the cards sit directly under the page h1, so they are h2; on the home page
   * they sit under a "Selected work" h2, so they stay h3. The styling hangs off
   * .wcard rather than the tag, so the level is free to change.
   */
  as?: 'h2' | 'h3';
};

export function WorkCard({ project, as: Tag = 'h3' }: Props) {
  return (
    <Link className="mat mat-lift wcard" to={`/work/${project.slug}`}>
      <div className="wtop">
        <span className="icluster">
          {project.icons.map(id => (
            <IconTile key={id} id={id} small />
          ))}
        </span>
        <span className="dom">{project.domain}</span>
      </div>
      <Tag>{project.client}</Tag>
      <p>{project.summary}</p>
      <div className="wmeta">
        {project.meta.map(m => (
          <span key={m.label}><b>{m.value}</b> {m.label}</span>
        ))}
      </div>
      <span className="more">Case study <ArrowRight /></span>
    </Link>
  );
}
