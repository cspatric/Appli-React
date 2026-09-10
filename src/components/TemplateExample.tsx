/**
 * One layout, as a picture of a finished page.
 *
 * The card's sketch says which shape is which; this says what a resume actually
 * looks like in it, which is the question somebody is asking before they spend a
 * credit. It is the real thing: the same template, compiled by the same
 * compiler as the finished article, so the preview cannot drift away from what
 * generating would produce.
 *
 * **The resume on it belongs to somebody who does not exist.** It used to be the
 * visitor's own, which meant the person with the most reason to look — somebody
 * on their first visit, deciding whether this is worth signing up for — was
 * shown five pictures of an empty page with their name on it.
 *
 * **An `<img>`, not an iframe.** The server draws page one as an SVG, so this is
 * an image the page controls: no PDF toolbar, no grey surround, no download
 * button, and it renders inline on a phone, which a PDF frequently does not. It
 * is vector, so `width: 100%` is sharp on any display.
 */
import { api } from '../api/client';
import { useI18n } from '../i18n';
import { Modal } from './Modal';

interface Props {
  code: string;
  name: string;
  /** False when the server cannot draw a page: there is none to show, and it says so. */
  possible: boolean;
  onClose: () => void;
}

export function TemplateExample({ code, name, possible, onClose }: Props) {
  const { t, locale } = useI18n();
  // The reader's own language, not a fixed one: the labels *and* the sample's
  // text are translated, and a Portuguese page under an English interface reads
  // as a bug in the product.
  const source = api.templateExampleUrl(code, locale);

  // The page and nothing else. The pane used to be the standard popup — a
  // wide rectangle with a card in it — which meant an A4 page was drawn
  // small in the middle of a square with a heading, a note and a footnote
  // around it. All four were explaining a picture that explains itself, and
  // they were what stopped the picture from being big.
  return (
    <Modal
      className={possible ? 'modal-sheet' : ''}
      label={t('generate.example', { name })}
      onClose={onClose}
    >
      {possible ? (
        <img className="example-page" src={source} alt={t('generate.example', { name })} />
      ) : (
        <p className="notice">{t('generate.noExample')}</p>
      )}
    </Modal>
  );
}
