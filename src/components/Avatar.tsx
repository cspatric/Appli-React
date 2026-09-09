/**
 * A face, or the drawing that stands in for one.
 *
 * Three states and they are deliberately in this order: the photograph, then
 * the initials of a name, then a drawn figure. Initials before the drawing
 * because "AJ" identifies somebody and a grey silhouette identifies nobody — on
 * a page listing several people the drawing would be the same picture repeated.
 *
 * **The image is tried, not asked about.** There is no "has a photo" flag on the
 * profile: the page renders the `<img>` and swaps to the fallback if it fails,
 * which is one request either way and cannot disagree with itself. A 404 in the
 * console is the honest trace of that and not an error.
 */
import { useEffect, useState } from 'react';

import { api } from '../api/client';
import { initialsOf } from '../profile';

interface Props {
  name: string;
  /** Bumped by whoever changes the photograph, to get past the cache. */
  version?: number;
  size?: number;
  className?: string;
}

export function Avatar({ name, version = 0, size = 88, className = '' }: Props) {
  const [broken, setBroken] = useState(false);
  const initials = initialsOf(name);

  // A new version is a new picture, so a previous failure says nothing about it.
  useEffect(() => setBroken(false), [version]);

  if (!broken) {
    return (
      <img
        className={`avatar avatar-photo ${className}`}
        style={{ width: size, height: size }}
        src={api.photoUrl(version)}
        alt=""
        onError={() => setBroken(true)}
      />
    );
  }

  return (
    <span className={`avatar ${className}`} style={{ width: size, height: size }} aria-hidden="true">
      {initials || <FigureIcon />}
    </span>
  );
}

/** The stand-in when there is not even a name: head and shoulders, no face. */
function FigureIcon() {
  return (
    <svg viewBox="0 0 24 24" width="58%" height="58%" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="8.2" r="4.1" />
      <path d="M3.6 21.2a8.4 8.4 0 0 1 16.8 0 .8.8 0 0 1-.8.8H4.4a.8.8 0 0 1-.8-.8z" />
    </svg>
  );
}
