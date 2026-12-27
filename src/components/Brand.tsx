import { Link } from 'react-router';
import { profile } from '../data/profile';

export function Brand({ to = '/' }: { to?: string }) {
  return (
    <Link className="brand" to={to}>
      <span className="sigil" aria-hidden="true">
        {profile.initials}
        <span className="shim-layer">{profile.initials}</span>
      </span>
      <span className="wm">
        {profile.name}
        <span className="shim-layer" aria-hidden="true">{profile.name}</span>
      </span>
    </Link>
  );
}
