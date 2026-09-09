/**
 * Where you are, as a trail.
 *
 * It replaced the page's title and one-line description, which sat above every
 * screen and said what the sidebar item that was already highlighted had just
 * said. A trail costs one line, says the same thing, and can say one more: what
 * the page is currently showing — a person's name, a résumé, a plan.
 *
 * **The heading did not disappear, it went quiet.** Every page still has an
 * `h1`; it is `visually-hidden`, because a screen reader's "list the headings"
 * is how somebody who cannot see the sidebar knows which page they landed on,
 * and a breadcrumb is not a heading. The one page that shows a real title —
 * "Sobre mim", where the person's own name is the title — draws its own.
 */
import { Fragment, type ReactNode } from 'react';

import { ChevronLeftIcon } from './icons';

//: The first crumb on every trail. The product, not a section: a trail whose
//: root is a section is not a trail, it is a label with a chevron in it.
const ROOT = 'Appli';

interface Props {
  /** The trail after the root, outermost first. The last one is where you are. */
  path: ReactNode[];
  /** Read out as the navigation's name. */
  label: string;
  /**
   * The way back to whatever this was opened from.
   *
   * Only where there is one. Most pages are reached from the sidebar, which is
   * on screen the whole time, and a back button there would point at whatever
   * happened to come before it.
   */
  onBack?: () => void;
  backLabel?: string;
}

export function Crumbs({ path, label, onBack, backLabel }: Props) {
  return (
    <nav className="crumbs" aria-label={label}>
      {onBack && (
        <button type="button" className="crumb-back" onClick={onBack}>
          <ChevronLeftIcon />
          {backLabel}
        </button>
      )}

      <span className="crumb-trail">
        <span>{ROOT}</span>
        {path.map((step, at) => (
          <Fragment key={at}>
            <span aria-hidden="true">›</span>
            {at === path.length - 1 ? (
              // `aria-current="page"` is what makes the last one the place
              // rather than one more link-shaped thing in a row.
              <b aria-current="page">{step}</b>
            ) : (
              <span>{step}</span>
            )}
          </Fragment>
        ))}
      </span>
    </nav>
  );
}
