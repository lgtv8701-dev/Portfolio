import type { ReactNode } from 'react';

type Props = {
  kicker?: string;
  title: ReactNode;
  blurb?: string;
  aside?: ReactNode;
  /** The first heading on a page must be the h1; every other section is an h2. */
  as?: 'h1' | 'h2';
};

export function SectionHead({ kicker, title, blurb, aside, as: Tag = 'h2' }: Props) {
  return (
    <div className="shead">
      <div>
        {kicker && <div className="kick">{kicker}</div>}
        <Tag>{title}</Tag>
        {blurb && <p>{blurb}</p>}
      </div>
      {aside}
    </div>
  );
}
