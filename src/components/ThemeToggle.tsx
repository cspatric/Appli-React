/**
 * Light, dark, or whatever the machine says, as one button.
 *
 * The application keeps this in its preferences menu. The two screens outside
 * the application, the front page and the sign-in form, draw no menu, so they
 * carry the button itself.
 *
 * One button rather than three, cycling through the states, because it is a
 * secondary control on a page that is about something else. The accessible
 * name says which state is on rather than what the button does, since that is
 * what somebody who cannot see the icon needs to know before pressing it.
 */
import { useTheme } from '../hooks/useTheme';
import { AutoThemeIcon, MoonIcon, SunIcon } from './icons';
import { useT } from '../i18n';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const t = useT();
  const theme = useTheme();

  return (
    <button
      type="button"
      className={`icon${className ? ` ${className}` : ''}`}
      aria-label={t('common.theme.next', { current: t(`common.theme.${theme.theme}`) })}
      onClick={theme.cycle}
    >
      {theme.theme === 'light' ? <SunIcon /> : theme.theme === 'dark' ? <MoonIcon /> : <AutoThemeIcon />}
    </button>
  );
}
