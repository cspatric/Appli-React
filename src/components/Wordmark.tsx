/**
 * The name, set as a logotype rather than typed as a word.
 *
 * It was `<span className="brand-name">Appli</span>` in five places: the
 * sidebar, the front page's bar, its footer, the sign-in screen and the
 * install banner. Five copies of a brand is five places for it to drift, and
 * what was being copied was not a logo at all -- it was body text at a heavier
 * weight, which is what a product looks like before anybody has drawn one.
 *
 * **It is still text, deliberately.** A word set in the page's own typeface
 * costs no request, is selectable, is read aloud correctly, is found by a page
 * search, and scales to any size without a second file. What makes it a
 * logotype rather than a word is the treatment: a weight heavier than anything
 * else on the page, tracking tightened until the letters touch, and a mark
 * after it.
 *
 * **The mark is a rounded square in the accent colour**, and it is the point of
 * the whole thing: the tile beside the name is a rounded square, so the name
 * ends in a smaller copy of it and the two read as one object instead of an
 * icon standing next to some text.
 *
 * It was nearly the tittle of the `i` instead, replaced by that same square.
 * That version needed the letter's own dot painted over, which means knowing
 * the background colour -- and this appears on the page, on a tinted band, in
 * the sidebar and on the violet footer. Four special cases for one dot, each
 * one silently wrong the day a surface changes colour. A mark that sits after
 * the word needs to know nothing about what is behind it.
 */
interface Props {
  /** Adds to the class, for the places that size it differently. */
  className?: string;
}

export function Wordmark({ className = '' }: Props) {
  return (
    <span className={`wordmark${className ? ` ${className}` : ''}`}>
      Appli
      {/* Decoration, and named as such: a screen reader says "Appli", and a
          search for the word finds it. */}
      <span className="wordmark-mark" aria-hidden="true" />
    </span>
  );
}
