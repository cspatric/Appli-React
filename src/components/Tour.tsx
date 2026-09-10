/**
 * The walk around the application, for somebody who has just arrived.
 *
 * A ring drawn around a real control, and a card beside it. Not a slideshow of
 * screenshots: the thing being explained is on screen, in the state it is
 * normally in, and every step leaves the person on the page it talked about. A
 * tour that runs in a lightbox teaches somebody the lightbox.
 *
 * **It navigates, and it never acts.** Each step moves to its section and
 * points at something there. The generator's step is the sharp end of that
 * rule: it opens the layout picker, which is where a generation *starts*, and
 * stops. Nothing in here spends a credit, saves a profile or calls a model.
 *
 * **The ring is a hole in the scrim, not a box on top of one.** One element
 * with a very large spread shadow: everything outside the rectangle is
 * dimmed, everything inside is the page at full strength, and there is no
 * second layer to keep aligned with the first. `pointer-events: none` on it
 * so the dimming never eats a click — the scrim underneath is what closes.
 *
 * **A step whose anchor is not there yet waits for it.** Sections are lazy,
 * so the element a step points at is routinely a few frames away. It is
 * polled for, and if it never comes the card is drawn in the middle of the
 * screen and the step still reads.
 *
 * Skipping is not a failure state. It is remembered exactly the way finishing
 * is, and the floating button stays behind either way — see `TourLauncher`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import { LOCALES, useI18n } from '../i18n';
import { STEPS } from '../tour';
import type { Section } from '../sections';
import { CheckIcon, CompassIcon, GlobeIcon } from './icons';

interface Props {
  /** Moves the application to a section. The tour never touches the URL itself. */
  onGo: (section: Section) => void;
  /** Finished or skipped — the caller remembers it the same way for both. */
  onClose: () => void;
}

interface Spot {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** How wide the card is allowed to be, and the gap it keeps from the ring. */
const CARD = 340;
const GAP = 16;

/** How long to wait for a lazy section's element before giving up on it. */
const TRIES = 40;
const EVERY = 50;

/** Padding around the highlighted control, so the ring is not skin-tight. */
const HALO = 8;

export function Tour({ onGo, onClose }: Props) {
  const { t, locale, set: setLocale } = useI18n();
  const [index, setIndex] = useState(0);
  const [spot, setSpot] = useState<Spot | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const step = STEPS[index]!;
  const last = index === STEPS.length - 1;

  // The step's own section, so the page behind the card is the page being
  // described. Effect and not a click handler: the first render has to arrive
  // at the same place "next" does.
  //
  // Held in a ref and left out of the dependencies on purpose. The caller
  // rebuilds this function whenever the generation state changes, and a
  // navigation in the dependency list of an effect that causes navigations is
  // a loop that pushes a history entry per frame. What the effect is about is
  // the step changing; the function is only how it gets there.
  const go = useRef(onGo);
  go.current = onGo;

  useEffect(() => {
    if (step.section) go.current(step.section);
  }, [step.section]);

  // Where the ring goes. Re-measured on scroll and resize because both move
  // the thing under it, and polled at the start because the section it lives
  // in may still be loading.
  useEffect(() => {
    const { anchor, fallback } = step;

    if (!anchor) {
      setSpot(null);

      return undefined;
    }

    let alive = true;
    let timer = 0;

    // The fallback is a *last* resort, not an alternative: it is a sidebar
    // item, it is on screen from the first frame, and accepting it while the
    // real anchor is still loading means the ring never moves to the thing
    // the step is about. So it only counts once the waiting is over.
    const find = (spent: boolean) =>
      document.querySelector<HTMLElement>(anchor)
      ?? (spent && fallback ? document.querySelector<HTMLElement>(fallback) : null);

    const place = (target: HTMLElement) => {
      const box = target.getBoundingClientRect();

      // In the document but not on the screen. The sidebar on a phone is a
      // drawer parked off the left edge, so its items measure fine and are
      // nowhere to be seen — and a ring around something invisible points at
      // nothing. The card goes to the middle instead, over a dimmed page,
      // which is the right shape for a step on a narrow screen anyway.
      if (!box.width || !box.height || box.right <= 0 || box.left >= window.innerWidth) {
        setSpot(null);

        return;
      }

      setSpot({ top: box.top, left: box.left, width: box.width, height: box.height });
    };

    const measure = (attempt: number) => {
      if (!alive) return;

      const target = find(attempt >= TRIES);

      if (!target) {
        // Still on its way, or never coming. Either way the card falls back to
        // the middle of the screen rather than pointing at nothing.
        if (attempt <= TRIES) timer = window.setTimeout(() => measure(attempt + 1), EVERY);
        else setSpot(null);

        return;
      }

      const box = target.getBoundingClientRect();

      // Brought into view instantly, not smoothly: a smooth scroll is still
      // moving while the ring is being drawn, and the ring would land where
      // the control used to be.
      if (box.width && (box.top < 0 || box.bottom > window.innerHeight)) {
        target.scrollIntoView({ block: 'center' });
      }

      place(target);
    };

    measure(0);

    const again = () => {
      const target = find(true);
      if (target) place(target);
    };

    window.addEventListener('resize', again);
    // Captured: the page scrolls inside `.main`, not on the document.
    window.addEventListener('scroll', again, true);

    return () => {
      alive = false;
      window.clearTimeout(timer);
      window.removeEventListener('resize', again);
      window.removeEventListener('scroll', again, true);
    };
  }, [step]);

  const finish = useCallback(() => onClose(), [onClose]);

  // Escape ends it. The same key that closes every other layer in this
  // application, and the one somebody presses when they want out of a thing
  // that is following them around the screen.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') finish();
    };

    document.addEventListener('keydown', onKeyDown);
    card.current?.focus();

    return () => document.removeEventListener('keydown', onKeyDown);
  }, [finish]);

  return (
    <div className="tour-layer" role="dialog" aria-modal="true" aria-label={t('tour.label')}>
      {/* Under the ring and under the card: pressing the dimmed part of the
          screen is the third way out, after Escape and the skip button. */}
      <div className="tour-scrim" onClick={finish} aria-hidden="true" />

      {spot && (
        <div
          className="tour-ring"
          aria-hidden="true"
          style={{
            top: spot.top - HALO,
            left: spot.left - HALO,
            width: spot.width + HALO * 2,
            height: spot.height + HALO * 2,
          }}
        />
      )}

      <div
        className={`tour-card${spot ? '' : ' is-centered'}`}
        style={spot ? placeCard(spot) : undefined}
        ref={card}
        tabIndex={-1}
      >
        <span className="tour-count">{t('tour.step', { step: index + 1, total: STEPS.length })}</span>
        <h2>{t(step.title)}</h2>
        <p>{t(step.body)}</p>

        {/* Only on the welcome. Every word after this is in the language chosen
            here, so it is offered before the walk rather than buried in the
            menu somebody has not been shown yet. */}
        {index === 0 && (
          <div className="tour-languages" role="group" aria-label={t('tour.language')}>
            {LOCALES.map((option) => (
              <button
                key={option.code}
                type="button"
                className={`tour-language${locale === option.code ? ' is-on' : ''}`}
                aria-pressed={locale === option.code}
                onClick={() => setLocale(option.code)}
              >
                <GlobeIcon />
                <span>{option.label}</span>
                {locale === option.code && <CheckIcon />}
              </button>
            ))}
          </div>
        )}

        <div className="tour-actions">
          <button type="button" className="button ghost small" onClick={finish}>
            {t('tour.skip')}
          </button>

          <span className="tour-spacer" />

          {index > 0 && (
            <button type="button" className="button ghost small" onClick={() => setIndex(index - 1)}>
              {t('tour.back')}
            </button>
          )}

          <button
            type="button"
            className="button primary small"
            onClick={() => (last ? finish() : setIndex(index + 1))}
          >
            {t(last ? 'tour.finish' : 'tour.next')}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * The card beside the ring, and inside the window.
 *
 * Right of the control if it fits, because these anchors are a left-hand
 * sidebar and a top bar and the room is to their right. Below if it does not,
 * above if that does not either, and clamped to the viewport in both axes
 * afterwards — an off-screen explanation explains nothing.
 */
function placeCard(spot: Spot): { top: number; left: number } {
  const room = window.innerWidth - (spot.left + spot.width + GAP);
  const right = room >= CARD;
  const left = right ? spot.left + spot.width + GAP : spot.left;
  const below = spot.top + spot.height + GAP;
  const top = right ? spot.top : below;

  return {
    top: Math.max(GAP, Math.min(top, window.innerHeight - 240)),
    left: Math.max(GAP, Math.min(left, window.innerWidth - CARD - GAP)),
  };
}

/**
 * The way back into the walk, once it has been skipped or finished.
 *
 * Fixed to the right edge, which is the one part of the frame nothing else
 * uses: the navigation is on the left, the account is at the top, and the
 * install offer is at the bottom. It stays after the walk is finished, not
 * only after it is skipped — somebody who clicked through it once at speed is
 * exactly the person who wants it again, and a control that vanishes on
 * completion is a control they will look for and not find.
 */
export function TourLauncher({ onOpen }: { onOpen: () => void }) {
  const { t } = useI18n();

  return (
    <button type="button" className="tour-launcher" onClick={onOpen} aria-label={t('tour.launch')}>
      <CompassIcon />
      <span className="tour-launcher-label">{t('tour.launchShort')}</span>
    </button>
  );
}
