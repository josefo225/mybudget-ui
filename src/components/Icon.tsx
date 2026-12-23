import type { ReactNode } from 'react'
import styles from './Icon.module.css'

/** The soft inner fill that gives the icons their duotone look (the same color, faint). */
const DUO = { fill: 'currentColor', fillOpacity: 0.22 } as const

/*
 * The app's own icons, drawn for it (no icon package): 24×24, bold rounded strokes in the
 * text color, with a faint duotone fill. Add one here when a page needs it.
 */
const ICONS = {
  home: (
    <>
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19z" {...DUO} />
      <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19zM9.5 20.5v-6h5v6" />
    </>
  ),
  wallet: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2.5" {...DUO} />
      <rect x="3" y="7" width="18" height="13" rx="2.5" />
      <path d="M6.5 7 15.5 3.5 17 7M16.5 13.5h.01" />
    </>
  ),
  accounts: (
    <>
      <path d="M3.5 9.5 12 4l8.5 5.5z" {...DUO} />
      <path d="M3.5 9.5 12 4l8.5 5.5zM6 10v7M10 10v7M14 10v7M18 10v7M3 20.5h18" />
    </>
  ),
  transactions: (
    <>
      <rect x="4" y="3" width="16" height="18" rx="2.5" {...DUO} />
      <rect x="4" y="3" width="16" height="18" rx="2.5" />
      <path d="M8 8h8M8 12h8M8 16h5" />
    </>
  ),
  transfer: <path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4" />,
  inflow: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="M12 7v10M7.5 12.5 12 17l4.5-4.5" />
    </>
  ),
  outflow: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="M12 17V7M7.5 11.5 12 7l4.5 4.5" />
    </>
  ),
  categories: (
    <>
      <path
        d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z"
        {...DUO}
      />
      <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0z" />
      <path d="M8 8h.01" />
    </>
  ),
  settings: (
    <>
      <circle cx="9" cy="7" r="2.5" {...DUO} />
      <circle cx="15" cy="17" r="2.5" {...DUO} />
      <path d="M3.5 7h3M11.5 7h9M3.5 17h9M17.5 17h3" />
      <circle cx="9" cy="7" r="2.5" />
      <circle cx="15" cy="17" r="2.5" />
    </>
  ),
  upload: <path d="M12 15.5V4M7.5 8.5 12 4l4.5 4.5M4.5 15v3.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V15" />,
  repeat: (
    <>
      <path d="M4 12a7 7 0 0 1 12-4.9M20 12a7 7 0 0 1-12 4.9" />
      <path d="M16.5 3.5v4h-4M7.5 20.5v-4h4" />
    </>
  ),
  forward: <path d="M5 6l6 6-6 6M13 6l6 6-6 6" />,
  report: (
    <>
      <rect x="4" y="12" width="4" height="8" rx="1" {...DUO} />
      <rect x="10" y="7" width="4" height="13" rx="1" {...DUO} />
      <rect x="16" y="4" width="4" height="16" rx="1" {...DUO} />
      <path d="M3 20.5h18" />
      <rect x="4" y="12" width="4" height="8" rx="1" />
      <rect x="10" y="7" width="4" height="13" rx="1" />
      <rect x="16" y="4" width="4" height="16" rx="1" />
    </>
  ),
  budget: (
    <>
      <path d="M11 5a8 8 0 1 0 8 8h-8z" {...DUO} />
      <path d="M11 5a8 8 0 1 0 8 8h-8zM14 2.5a7.5 7.5 0 0 1 7.5 7.5H14z" />
    </>
  ),
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" {...DUO} />
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  back: <path d="M19.5 12h-15M10.5 6l-6 6 6 6" />,
  logout: (
    <>
      <path d="M14 3.5h3.5a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H14" {...DUO} />
      <path d="M14 3.5h3.5a2.5 2.5 0 0 1 2.5 2.5v12a2.5 2.5 0 0 1-2.5 2.5H14" />
      <path d="M9.5 16.5 5 12l4.5-4.5M5 12h10.5" />
    </>
  ),
  plus: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="M12 8v8M8 12h8" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" {...DUO} />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
  edit: (
    <>
      <path d="M4 20h4.2L19 9.2a2.9 2.9 0 0 0-4.2-4.2L4 15.8z" {...DUO} />
      <path d="M13.5 6.5l4 4M4 20h4.2L19 9.2a2.9 2.9 0 0 0-4.2-4.2L4 15.8z" />
    </>
  ),
  save: <path d="m4.5 12.5 4.8 4.8L19.5 7" />,
  trash: (
    <>
      <path d="M6 7.5l1 12a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-12z" {...DUO} />
      <path d="M3.5 7.5h17M9 7.5V4.5h6v3M6 7.5l1 12a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5l1-12M10 11.5v5M14 11.5v5" />
    </>
  ),
  lock: (
    <>
      <rect x="4.5" y="10.5" width="15" height="10.5" rx="2.5" {...DUO} />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
      <path d="M12 14.5v2.5" />
    </>
  ),
  power: (
    <>
      <path d="M12 3v8.5" />
      <path d="M7 6.3a8 8 0 1 0 10 0" />
    </>
  ),
  alert: (
    <>
      <path
        d="M10.3 4.2 2.6 17.6A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-2.9L13.7 4.2a2 2 0 0 0-3.4 0z"
        {...DUO}
      />
      <path d="M12 9.5v4M12 17h.01" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="m8 12.3 2.8 2.8L16 9.8" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="9" {...DUO} />
      <path d="M12 11v5.5M12 7.5h.01" />
    </>
  ),
  sun: (
    <>
      <circle cx="12" cy="12" r="4" {...DUO} />
      <path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
    </>
  ),
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" {...DUO} />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

type IconProps = {
  name: IconName
  /** Pixels; the default fits next to body text. */
  size?: number
}

/** One of the app's icons; decorative, so the text next to it says what it means. */
export function Icon({ name, size = 18 }: IconProps) {
  return (
    <svg
      className={styles.icon}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  )
}
