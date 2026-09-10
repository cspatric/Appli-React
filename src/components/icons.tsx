/**
 * The handful of icons this interface needs, drawn inline.
 *
 * No icon library: the CSP forbids external scripts and a dependency graph for
 * six shapes is a poor trade. They inherit `currentColor`, so a nav item that
 * changes colour changes its icon with it.
 */
const base = {
  width: 17,
  height: 17,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
};

export function PersonIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" />
    </svg>
  );
}

export function SparkIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M12 3.2 13.9 9l5.8 1.9-5.8 1.9L12 18.6 10.1 12.8 4.3 10.9 10.1 9z" />
    </svg>
  );
}

export function DocumentIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M13.4 3.4H7a2 2 0 0 0-2 2v13.2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9z" />
      <path d="M13.4 3.4V9H19" />
    </svg>
  );
}

export function LogoIcon() {
  // The same A as `public/favicon.svg`, in `currentColor` and without the
  // tile: here it is drawn inside `.brand-mark`, which already carries the
  // gradient. Two files hold this shape and they have to agree, so a change
  // to one is a change to both -- there is a test that says so.
  return (
    <svg width="18" height="18" viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path strokeWidth="5.1" d="M7 25.2 16 7.3l9 17.9" />
        <path strokeWidth="4.5" d="M11.5 19.6h9" />
      </g>
    </svg>
  );
}

export function DownloadIcon() {
  return (
    <svg {...base} width="15" height="15" aria-hidden="true">
      <path d="M12 4.6v10.2M8.2 11.2 12 15l3.8-3.8" />
      <path d="M5 18.8h14" />
    </svg>
  );
}

export function CoinIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" />
      <path d="M14.4 9.4a2.8 2.8 0 0 0-2.4-1.2c-1.4 0-2.4.8-2.4 1.9 0 2.4 5 1.2 5 3.7 0 1.1-1.1 2-2.6 2a2.9 2.9 0 0 1-2.5-1.3" />
      <path d="M12 6.6v10.8" />
    </svg>
  );
}

export function PencilIcon() {
  return (
    <svg {...base} width="15" height="15" aria-hidden="true">
      <path d="M16.4 4.6a2 2 0 0 1 2.8 2.8L8.6 18H5v-3.6z" />
      <path d="M14.6 6.4 17.6 9.4" />
    </svg>
  );
}

export function MenuIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M4.5 7h15M4.5 12h15M4.5 17h15" />
    </svg>
  );
}

export function PlusIcon() {
  return (
    <svg {...base} width="15" height="15" strokeWidth={2.1} aria-hidden="true">
      <path d="M12 5.6v12.8M5.6 12h12.8" />
    </svg>
  );
}

export function SunIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="4.2" />
      <path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7" />
    </svg>
  );
}

export function MoonIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M20 14.2A8.2 8.2 0 1 1 9.8 4a6.6 6.6 0 0 0 10.2 10.2z" />
    </svg>
  );
}

/** Half sun, half moon: the theme that is neither, because the machine decides. */
export function AutoThemeIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function GlobeIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="8.2" />
      <path d="M3.8 12h16.4" />
      <path d="M12 3.8c2.2 2.3 3.4 5.2 3.4 8.2s-1.2 5.9-3.4 8.2c-2.2-2.3-3.4-5.2-3.4-8.2s1.2-5.9 3.4-8.2z" />
    </svg>
  );
}

/**
 * The two identity providers this application knows how to talk to.
 *
 * Drawn rather than pulled from a brand-icon package, because the package would
 * be two hundred icons shipped to render two — and these are the only two the
 * server can ever offer: `KNOWN_ISSUERS` in `config.py` has Google and
 * Microsoft and nothing else.
 *
 * Both are filled marks rather than line art, so they keep their own colours
 * instead of inheriting the theme's. A Google G that turns white in dark mode
 * stops being recognisable, and recognition is the entire job of a brand mark
 * on a sign-in button.
 */
export function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
      <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.6z" />
      <path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3C3.7 21 7.6 23.5 12 23.5z" />
      <path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4l3.8-3z" />
      <path fill="#EA4335" d="M12 5.1c1.7 0 3.2.6 4.4 1.7l3.3-3.3C17.7 1.6 15.1.5 12 .5 7.6.5 3.7 3 1.8 6.8l3.8 3c.9-2.7 3.4-4.7 6.4-4.7z" />
    </svg>
  );
}

export function MicrosoftMark() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
      <path fill="#F25022" d="M2 2h9.3v9.3H2z" />
      <path fill="#7FBA00" d="M12.7 2H22v9.3h-9.3z" />
      <path fill="#00A4EF" d="M2 12.7h9.3V22H2z" />
      <path fill="#FFB900" d="M12.7 12.7H22V22h-9.3z" />
    </svg>
  );
}

/** Whatever the server offered that is neither of the two above. */
export function KeyMark() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="8.5" cy="8.5" r="4" />
      <path d="M11.4 11.4 20 20M17 17l2-2M14.5 14.5l2-2" />
    </svg>
  );
}

/** A parcel with a ribbon: inviting somebody is the one thing here that gives. */
export function GiftIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M4 11h16v9.2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V11z" />
      <path d="M2.8 7.6h18.4v3.4H2.8z" />
      <path d="M12 7.6v13.6" />
      <path d="M12 7.6S10.8 3 8.4 3a2.3 2.3 0 0 0 0 4.6zM12 7.6S13.2 3 15.6 3a2.3 2.3 0 0 1 0 4.6z" />
    </svg>
  );
}

export function EyeIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M2.4 12S6 5.6 12 5.6 21.6 12 21.6 12S18 18.4 12 18.4 2.4 12 2.4 12z" />
      <circle cx="12" cy="12" r="2.9" />
    </svg>
  );
}

export function EyeOffIcon() {
  return (
    <svg {...base} aria-hidden="true">
      {/* The open eye with a stroke through it, rather than a second drawing:
          the two states read as one control being switched, not as two icons. */}
      <path d="M9.9 5.9A9.6 9.6 0 0 1 12 5.6c6 0 9.6 6.4 9.6 6.4a17 17 0 0 1-2.5 3.3" />
      <path d="M6.4 7.3A17.4 17.4 0 0 0 2.4 12S6 18.4 12 18.4a9.4 9.4 0 0 0 3.6-.7" />
      <path d="M10 10a2.9 2.9 0 0 0 4 4" />
      <path d="M3.5 3.5l17 17" />
    </svg>
  );
}

export function ArrowLeftIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

export function ArrowRightIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

export function ChevronLeftIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M14.5 5.5L8 12l6.5 6.5" />
    </svg>
  );
}

export function UploadIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M12 16.2V4.6" />
      <path d="M7.6 9l4.4-4.4L16.4 9" />
      <path d="M4.8 15.4v2.8a2 2 0 0 0 2 2h10.4a2 2 0 0 0 2-2v-2.8" />
    </svg>
  );
}

export function ShieldIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M12 3.4l6.6 2.6v5.4c0 4-2.7 7.3-6.6 8.6-3.9-1.3-6.6-4.6-6.6-8.6V6z" />
      <path d="M9.3 12.1l1.9 1.9 3.5-3.7" />
    </svg>
  );
}

export function BoltIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M13.2 3.2 5.8 13h5l-.8 7.8L17.4 11h-5z" />
    </svg>
  );
}

export function TargetIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="8.4" />
      <circle cx="12" cy="12" r="4.4" />
      <circle cx="12" cy="12" r="0.6" fill="currentColor" />
    </svg>
  );
}

export function CheckCircleIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M8.2 12.3l2.6 2.6 5-5.2" />
    </svg>
  );
}

export function InfoIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5.2" />
      <path d="M12 7.9v.1" />
    </svg>
  );
}

export function PlayIcon() {
  return (
    <svg {...base} aria-hidden="true">
      {/* Filled, unlike the rest: a play button reads as a solid triangle, and
          an outlined one reads as a shape somebody forgot to fill. */}
      <path d="M8.5 5.6l10 6.4-10 6.4z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function ChevronRightIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M9.5 5.5L16 12l-6.5 6.5" />
    </svg>
  );
}

export function SearchIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="11" cy="11" r="6.4" />
      <path d="M15.8 15.8L20.5 20.5" />
    </svg>
  );
}

export function RepeatIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M4 11.2A6.6 6.6 0 0 1 10.6 4.6h7.6" />
      <path d="M15 1.8l3.4 2.8L15 7.4" />
      <path d="M20 12.8a6.6 6.6 0 0 1-6.6 6.6H5.8" />
      <path d="M9 16.6l-3.4 2.8L9 22.2" />
    </svg>
  );
}

export function ChevronsLeftIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M11 6l-6 6 6 6" />
      <path d="M18.5 6l-6 6 6 6" />
    </svg>
  );
}

export function GearIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="3.1" />
      <path d="M19.4 14.4a1.5 1.5 0 0 0 .3 1.7l.1.1a1.8 1.8 0 1 1-2.6 2.6l-.1-.1a1.5 1.5 0 0 0-1.7-.3 1.5 1.5 0 0 0-.9 1.4v.2a1.8 1.8 0 0 1-3.6 0v-.1a1.5 1.5 0 0 0-1-1.4 1.5 1.5 0 0 0-1.7.3l-.1.1a1.8 1.8 0 1 1-2.6-2.6l.1-.1a1.5 1.5 0 0 0 .3-1.7 1.5 1.5 0 0 0-1.4-.9h-.2a1.8 1.8 0 0 1 0-3.6h.1a1.5 1.5 0 0 0 1.4-1 1.5 1.5 0 0 0-.3-1.7l-.1-.1a1.8 1.8 0 1 1 2.6-2.6l.1.1a1.5 1.5 0 0 0 1.7.3h.1a1.5 1.5 0 0 0 .9-1.4v-.2a1.8 1.8 0 0 1 3.6 0v.1a1.5 1.5 0 0 0 .9 1.4 1.5 1.5 0 0 0 1.7-.3l.1-.1a1.8 1.8 0 1 1 2.6 2.6l-.1.1a1.5 1.5 0 0 0-.3 1.7v.1a1.5 1.5 0 0 0 1.4.9h.2a1.8 1.8 0 0 1 0 3.6h-.1a1.5 1.5 0 0 0-1.4.9z" />
    </svg>
  );
}

export function HelpIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.6 9.4a2.5 2.5 0 1 1 3.3 2.4c-.6.2-.9.8-.9 1.4v.4" />
      <path d="M12 17v.1" />
    </svg>
  );
}

export function SignOutIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M9.5 20H5.6a1.6 1.6 0 0 1-1.6-1.6V5.6A1.6 1.6 0 0 1 5.6 4h3.9" />
      <path d="M15.4 16.2L19.6 12l-4.2-4.2" />
      <path d="M19.6 12H9.6" />
    </svg>
  );
}

export function CheckIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M4.8 12.6l4.6 4.6L19.2 7.4" />
    </svg>
  );
}

export function CompassIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M15.2 8.8l-1.7 4.7-4.7 1.7 1.7-4.7z" />
    </svg>
  );
}

export function ChevronDownIcon() {
  return (
    <svg {...base} aria-hidden="true">
      <path d="M6.4 9.6l5.6 5.4 5.6-5.4" />
    </svg>
  );
}
