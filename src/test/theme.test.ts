/**
 * The two dark palettes have to say the same thing.
 *
 * Dark is reached two ways: the machine is set to it (`prefers-color-scheme`,
 * matched by `:root:not([data-theme='light'])`) or somebody chose it here
 * (`:root[data-theme='dark']`). Both map the same `--dark-*` values onto the
 * same real tokens, in two separate blocks, because a single selector cannot
 * express "the media query or the attribute" without one of them losing to
 * specificity.
 *
 * Two lists of the same thing drift, and this one did: `--on-card`,
 * `--on-card-hover` and `--pane-menu` were in the media block and missing from
 * the attribute block. `--on-card` fills every text field and `--pane-menu`
 * fills every dropdown, so choosing dark by hand left the fields and menus on
 * their light fills while the ink went near-white -- white text on a white
 * input, and unreadable.
 *
 * It survived because it was invisible in the obvious test: a machine already
 * set to dark takes the media block and looks perfect. Only the explicit
 * choice was broken, which is the one a developer checking "does dark mode
 * work" is least likely to be in.
 *
 * So this reads the stylesheet rather than the rendered page. jsdom applies no
 * stylesheet and resolves no custom property, so there is nothing to assert
 * against a DOM here; the file itself is the artefact that has to be right.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Read from disk rather than imported: `css: false` in the vitest config means
// a `?raw` import of a stylesheet resolves to an empty string. The path is
// relative to the project root, which is where vitest runs. See `node-fs.d.ts`
// for why `node:fs` needs a declaration here.
const CSS = readFileSync('src/styles.css', 'utf8');

/** The token names a block assigns, in order, deduplicated. */
function assigned(block: string): string[] {
  return [...new Set(block.match(/--[a-z-]+(?=\s*:)/g) ?? [])].sort();
}

function block(pattern: RegExp): string {
  const found = CSS.match(pattern)?.[1];

  // Not an assertion helper's job to be clever: if the stylesheet was
  // restructured, every test below would fail on an empty string and say
  // nothing useful. This says which block went missing.
  if (found === undefined) throw new Error(`the stylesheet has no block matching ${pattern}`);

  return found;
}

const BY_PREFERENCE = block(
  /@media \(prefers-color-scheme: dark\) \{\s*:root:not\(\[data-theme='light'\]\) \{([\s\S]*?)\n {2}\}/,
);
const BY_CHOICE = block(/:root\[data-theme='dark'\] \{([\s\S]*?)\n\}/);

describe('the dark theme', () => {
  it('maps the same tokens whether it was chosen or inherited', () => {
    // Not "the attribute block has at least these": exactly the same set, in
    // both directions. A token only the explicit choice remaps is the same bug
    // with the themes swapped.
    expect(assigned(BY_CHOICE)).toEqual(assigned(BY_PREFERENCE));
  });

  it('remaps the fills that text and menus are drawn on', () => {
    // Named rather than left to the comparison above, because these three are
    // the ones whose absence is unreadable rather than merely wrong, and a
    // test that says which tokens matter is a test somebody can act on.
    for (const token of ['--on-card', '--pane-menu', '--field-focus', '--ink']) {
      expect(assigned(BY_CHOICE)).toContain(token);
      expect(assigned(BY_PREFERENCE)).toContain(token);
    }
  });

  it('has a dark value defined for every token the two blocks point at', () => {
    // Both blocks are `--token: var(--dark-token)`. A `--dark-*` that was
    // renamed but not updated here resolves to nothing, and the property falls
    // back to the light value with no warning anywhere.
    const referenced = [...new Set(BY_CHOICE.match(/var\((--dark-[a-z-]+)\)/g) ?? [])]
      .map((one) => one.slice(4, -1));

    const undefined_ = referenced.filter(
      (token) => !new RegExp(`^\\s*${token}\\s*:`, 'm').test(CSS),
    );

    expect(undefined_).toEqual([]);
  });
});

describe('the fills a field is drawn on', () => {
  it('never hardcode white, which has no dark counterpart', () => {
    // `background: #ffffff` on `:focus` is what made a focused field white
    // with near-white text in the dark. The fill is a token now; this stops
    // the literal coming back to the same rule.
    const focus = CSS.match(/textarea:focus, input:focus, select:focus \{([\s\S]*?)\}/);

    expect(focus).toBeTruthy();
    expect(focus![1]).not.toMatch(/#fff|white/i);
  });
});
