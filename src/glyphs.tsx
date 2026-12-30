import type { ReactNode } from "react";

// All artwork shares a 24-unit grid. The lighter layer takes the control's
// foreground color and becomes solid in the active navigation item.
const surface = { className: "glyph-surface", fill: "currentColor", fillOpacity: 0.14 };
const solid = { fill: "currentColor", stroke: "none" };

function glyph(art: ReactNode, weight = 1.8) {
  return function Glyph() {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        className="glyph"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        fill="none"
        stroke="currentColor"
        strokeWidth={weight}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {art}
      </svg>
    );
  };
}

// Navigation
export const Chart = glyph(
  <g {...surface}>
    <rect x="3" y="12" width="4" height="9" rx="1.5" />
    <rect x="10" y="3" width="4" height="18" rx="1.5" />
    <rect x="17" y="8" width="4" height="13" rx="1.5" />
  </g>,
);
export const Download = glyph(
  <path d="M12 3v12m-5-5 5 5 5-5M4 16v2a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-2" />,
);
export const Refresh = glyph(
  <path d="M20 10a8.2 8.2 0 0 0-14-4L3 9m0-6v6h6m-5 5a8.2 8.2 0 0 0 14 4l3-3m0 6v-6h-6" />,
);
export const Home = glyph(
  <>
    <path
      {...surface}
      d="M3 10.7c0-1.2.4-2 1.4-2.8l5.4-4.3a3.5 3.5 0 0 1 4.4 0l5.4 4.3c1 .8 1.4 1.6 1.4 2.8v6.5a3.8 3.8 0 0 1-3.8 3.8H6.8A3.8 3.8 0 0 1 3 17.2z"
    />
    <path d="M9.5 16.75h5" />
  </>,
);

export const Dashboard = glyph(
  <g {...surface}>
    <rect x="3" y="3" width="7" height="7" rx="2.25" />
    <circle cx="17.5" cy="6.5" r="3.5" />
    <rect x="3" y="14" width="7" height="7" rx="2.25" />
    <rect x="14" y="14" width="7" height="7" rx="2.25" />
  </g>,
);

export const Bot = glyph(
  <>
    <path d="M12 3.25V6M2 11.5v3m20-3v3" />
    <circle {...solid} cx="12" cy="3.25" r="1.65" />
    <rect {...surface} x="4" y="6" width="16" height="14" rx="5.5" />
    <path className="glyph-inset" d="M9 11.75v2.5m6-2.5v2.5" strokeWidth="2.25" />
  </>,
);

export const ChatBubble = glyph(
  <>
    <path
      {...surface}
      d="M12 3c5.65 0 9.75 3.63 9.75 8.65s-4.1 8.6-9.75 8.6a12 12 0 0 1-3.6-.55L4 21.1a.7.7 0 0 1-.88-.88l1.05-3.44a8.1 8.1 0 0 1-1.92-5.13C2.25 6.63 6.35 3 12 3Z"
    />
    <path
      {...solid}
      className="glyph-inset"
      d="M11.4 7.3a.63.63 0 0 1 1.2 0c.97 2.72 1.14 2.9 3.86 3.86a.63.63 0 0 1 0 1.18c-2.72.97-2.89 1.14-3.86 3.86a.63.63 0 0 1-1.2 0c-.97-2.72-1.14-2.89-3.86-3.86a.63.63 0 0 1 0-1.18c2.72-.96 2.89-1.14 3.86-3.86Z"
    />
  </>,
);

export const Settings = glyph(
  <>
    <path
      {...surface}
      d="M10.7 2h2.6c.95 0 1.48.5 1.7 1.42l.2.9c.25 1.1 1.42 1.78 2.51 1.45l.9-.27c.86-.26 1.58.05 2.04.85l1.28 2.23c.47.8.37 1.58-.3 2.2l-.7.65a2 2 0 0 0 0 2.94l.7.65c.67.62.77 1.4.3 2.2l-1.28 2.23c-.46.8-1.18 1.11-2.04.85l-.9-.27a2 2 0 0 0-2.51 1.45l-.2.9C14.78 22.5 14.25 23 13.3 23h-2.6c-.95 0-1.48-.5-1.7-1.42l-.2-.9a2 2 0 0 0-2.51-1.45l-.9.27c-.86.26-1.58-.05-2.04-.85l-1.28-2.23c-.47-.8-.37-1.58.3-2.2l.7-.65a2 2 0 0 0 0-2.94l-.7-.65c-.67-.62-.77-1.4-.3-2.2l1.28-2.23c.46-.8 1.18-1.11 2.04-.85l.9.27A2 2 0 0 0 8.8 4.32l.2-.9C9.22 2.5 9.75 2 10.7 2Z"
      transform="translate(1 .55) scale(.917)"
    />
    <circle cx="12" cy="12" r="3.3" />
  </>,
);

export const Users = glyph(
  <>
    <circle {...surface} cx="9" cy="7.25" r="3.75" />
    <path
      {...surface}
      d="M9 14c4.25 0 7 1.98 7 4.44 0 1.88-2.35 2.56-7 2.56s-7-.68-7-2.56C2 15.98 4.75 14 9 14Z"
    />
    <path d="M16.25 4.3a3.45 3.45 0 0 1 0 6.7m1.9 3.28c2.4.6 3.85 2.07 3.85 3.9 0 1.13-.92 1.82-2.9 2.1" />
  </>,
);

export const PanelToggle = glyph(
  <>
    <path {...surface} stroke="none" d="M6.5 3.5H9v17H6.5a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4Z" />
    <rect x="2.5" y="3.5" width="19" height="17" rx="4" />
    <path d="M9 4v16" />
    <circle {...solid} cx="5.75" cy="7.5" r="1.05" />
  </>,
);

export const Search = glyph(
  <>
    <circle cx="10.75" cy="10.75" r="7.5" />
    <path d="m16.25 16.25 4.65 4.65" strokeWidth="2.25" />
  </>,
  2,
);

export const Menu = glyph(<path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h11" />, 2);

export const LogOut = glyph(
  <>
    <path
      {...surface}
      d="M12 4.75c-.74-1.1-1.8-1.75-3.3-1.75H7a4 4 0 0 0-4 4v10a4 4 0 0 0 4 4h1.7c1.5 0 2.56-.65 3.3-1.75"
    />
    <path d="M9 12h12m-4.5-4.5L21 12l-4.5 4.5" />
  </>,
);

// Account and devices
export const User = glyph(
  <>
    <circle {...surface} cx="12" cy="7.25" r="4.25" />
    <path
      {...surface}
      d="M12 14.5c4.8 0 7.75 1.96 7.75 4.32 0 1.9-2.75 2.68-7.75 2.68s-7.75-.78-7.75-2.68C4.25 16.46 7.2 14.5 12 14.5Z"
    />
  </>,
);

export const KeyRound = glyph(
  <>
    <path {...surface} d="M9.25 11.1a6.25 6.25 0 1 1 3.65 3.65l-1.9 1.9H8.2v2.8l-1.6 1.6H3v-3.7z" />
    <circle {...solid} cx="16.75" cy="7.25" r="1.45" />
  </>,
);

export const ShieldCheck = glyph(
  <>
    <path
      {...surface}
      d="M12 2.3c1.45 0 3.63 1.63 7.05 2.35a2 2 0 0 1 1.6 2v3.55c0 5.56-3.22 9.42-7.7 11.3a2.5 2.5 0 0 1-1.9 0c-4.48-1.88-7.7-5.74-7.7-11.3V6.65a2 2 0 0 1 1.6-2C8.37 3.93 10.55 2.3 12 2.3Z"
    />
    <path d="m8.5 11.75 2.4 2.45 4.85-5" />
  </>,
);

export const LockKeyhole = glyph(
  <>
    <rect {...surface} x="4" y="9.75" width="16" height="11.75" rx="3.75" />
    <path d="M7.5 9.75V7a4.5 4.5 0 0 1 9 0v2.75M12 14.75v2.1" />
    <circle {...solid} cx="12" cy="14.75" r="1.4" />
  </>,
);

export const Mail = glyph(
  <>
    <rect {...surface} x="2.25" y="4.25" width="19.5" height="15.5" rx="4.5" />
    <path d="m5.5 8.5 4.83 3.62a2.8 2.8 0 0 0 3.34 0L18.5 8.5" />
  </>,
);

export const Eye = glyph(
  <>
    <path d="M2.25 12C3.7 7.65 7.45 5 12 5s8.3 2.65 9.75 7C20.3 16.35 16.55 19 12 19s-8.3-2.65-9.75-7Z" />
    <circle {...surface} cx="12" cy="12" r="3.1" />
  </>,
);
export const EyeOff = glyph(
  <path d="M3.25 3.25 20.75 20.75M9.4 5.32A11 11 0 0 1 12 5c4.55 0 8.3 2.65 9.75 7a11 11 0 0 1-1.93 3.48M6.1 6.85A11.4 11.4 0 0 0 2.25 12C3.7 16.35 7.45 19 12 19c2.17 0 4.15-.6 5.8-1.7M9.8 9.8a3.1 3.1 0 0 0 4.4 4.4" />,
);

export const Ban = glyph(
  <>
    <circle {...surface} cx="12" cy="12" r="9.25" />
    <path d="M5.5 5.5l13 13" />
  </>,
);

export const Laptop = glyph(
  <>
    <path {...surface} d="M4.25 16.25V7A3 3 0 0 1 7.25 4h9.5a3 3 0 0 1 3 3v9.25Z" />
    <path d="M2 16.25h20a3.75 3.75 0 0 1-3.75 3.75H5.75A3.75 3.75 0 0 1 2 16.25ZM10.5 7.5h3" />
  </>,
);

export const Smartphone = glyph(
  <>
    <rect {...surface} x="5.5" y="2.25" width="13" height="19.5" rx="3.75" />
    <path d="M10.5 5.5h3M11 18.5h2" />
  </>,
);

export const MonitorSmartphone = glyph(
  <>
    <path
      {...surface}
      d="M10.75 15.75H5.5A3.25 3.25 0 0 1 2.25 12.5V7a3.25 3.25 0 0 1 3.25-3.25h10.25A3.25 3.25 0 0 1 19 7"
    />
    <path d="M8.5 16v3.5m-2.75 0h5.5" />
    <rect {...surface} x="14" y="9.5" width="7.75" height="11.75" rx="2.4" />
    <path d="M17.5 18.25h.75" />
  </>,
);
export const Clock = glyph(
  <>
    <circle {...surface} cx="12" cy="12" r="9.25" />
    <path d="M12 6.75V12l3.75 2.25" />
  </>,
);
export const Calendar = glyph(
  <>
    <rect {...surface} x="3" y="4.75" width="18" height="16.5" rx="4" />
    <path d="M3 10h18M7.75 2.5V7m8.5-4.5V7" />
    <path d="M7.75 14.1h.1m4.1 0h.1m4.1 0h.1m-8.5 3.5h.1m4.1 0h.1" strokeWidth="2.1" />
  </>,
);

// The smallest actions use more ink so they remain legible at 14–16 px.
export const X = glyph(<path d="M5.75 5.75 18.25 18.25M18.25 5.75 5.75 18.25" />, 2.1);
export const Plus = glyph(<path d="M12 4.5v15M4.5 12h15" />, 2.1);
export const ChevronRight = glyph(<path d="m9 5.75 6.25 6.25L9 18.25" />, 2.1);
export const ChevronLeft = glyph(<path d="m15 5.75-6.25 6.25L15 18.25" />, 2.1);
export const ArrowRight = glyph(<path d="M4 12h16m-6.5-6.5L20 12l-6.5 6.5" />, 2);
export const ArrowUp = glyph(<path d="M12 20V4m-6.5 6.5L12 4l6.5 6.5" />, 2);
export const ArrowUpRight = glyph(<path d="M5.75 18.25 18.25 5.75M7 5.75h11.25V17" />, 2.15);
export const CornerDownLeft = glyph(
  <path d="M20 5.5v5a3.5 3.5 0 0 1-3.5 3.5H4m4.75-4.75L4 14l4.75 4.75" />,
  2,
);
export const Ellipsis = glyph(
  <g {...solid}>
    <circle cx="5" cy="12" r="1.85" />
    <circle cx="12" cy="12" r="1.85" />
    <circle cx="19" cy="12" r="1.85" />
  </g>,
);
export const Check = glyph(<path d="m4 12 5 5L20 6" />);
