import { body, icon, Stitch } from "./icon";

export const Home = icon(
  <>
    <path
      {...body}
      d="M3.5 11.2a4 4 0 0 1 1.5-3.1l4.6-3.7a3.8 3.8 0 0 1 4.8 0L19 8.1a4 4 0 0 1 1.5 3.1V17a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4z"
    />
    <Stitch x={12} y={15.5} move="grow" />
  </>,
);

export const Dashboard = icon(
  <>
    <rect {...body} x="3.5" y="3.5" width="7" height="7" rx="2.5" />
    <rect {...body} x="3.5" y="13.5" width="7" height="7" rx="2.5" />
    <rect {...body} x="13.5" y="13.5" width="7" height="7" rx="2.5" />
    <rect
      data-move="corner"
      x="13"
      y="3"
      width="8"
      height="8"
      rx="3"
      fill="currentColor"
      stroke="none"
    />
  </>,
);

export const Chart = icon(
  <>
    <path d="M3.5 3.5v13a4 4 0 0 0 4 4h13" />
    <Stitch x={9} y={13.5} height={5} move="grow" />
    <Stitch x={14} y={11} height={10} move="grow" />
    <Stitch x={19} y={12.5} height={7} move="grow" />
  </>,
);

export const Runs = icon(
  <>
    <path
      {...body}
      data-move="right"
      d="M3 7.7a1.7 1.7 0 0 1 2.6-1.4l5 3.3a1.7 1.7 0 0 1 0 2.8l-5 3.3A1.7 1.7 0 0 1 3 14.3z"
    />
    <path d="M15 5.5h6M16.5 11H21" />
    <Stitch outside x={15.7} y={18.5} height={10.6} width={2.8} turn={90} />
  </>,
);

// The character has the same silhouette and eyes as the plush cast.
export const Bot = icon(
  <>
    <path
      {...body}
      d="M4 11.5a8 8 0 0 1 16 0v7.2c0 1.7-2 2.5-3.2 1.4a2 2 0 0 0-2.8 0l-.6.5a2 2 0 0 1-2.8 0l-.6-.5a2 2 0 0 0-2.8 0C6 21.2 4 20.4 4 18.7z"
    />
    <Stitch x={9.3} y={11.5} height={5} width={2.5} move="blink" />
    <Stitch x={14.7} y={11.5} height={5} width={2.5} move="blink" />
  </>,
);

// The same character twice, one behind the other, so a group never looks like a single agent.
export const Bots = icon(
  <>
    <path d="M10.2 5.3A6.5 6.5 0 0 1 22 9v6.3c0 1.5-1.6 2.2-2.7 1.2" />
    <path
      {...body}
      d="M2 14.5a6.5 6.5 0 0 1 13 0v4.6c0 1.4-1.6 2-2.6 1.1a1.6 1.6 0 0 0-2.3 0l-.5.4a1.6 1.6 0 0 1-2.2 0l-.5-.4a1.6 1.6 0 0 0-2.3 0C3.6 21.1 2 20.5 2 19.1z"
    />
    <Stitch x={6.4} y={14.5} height={4.2} width={2.1} move="blink" />
    <Stitch x={10.6} y={14.5} height={4.2} width={2.1} move="blink" />
    <Stitch outside x={15.2} y={7.8} height={3.4} width={1.8} move="blink" />
    <Stitch outside x={18.9} y={7.8} height={3.4} width={1.8} move="blink" />
  </>,
);

const bubble =
  "M12 3.5c5.2 0 9 3.4 9 8s-3.8 8-9 8c-1.2 0-2.3-.2-3.3-.5L5 20.4a.9.9 0 0 1-1.2-1.1l.9-2.9A7.6 7.6 0 0 1 3 11.5c0-4.6 3.8-8 9-8z";

export const ChatBubble = icon(
  <>
    <path {...body} d={bubble} />
    <Stitch x={8} y={11.5} height={4.4} width={2.2} move="wave" />
    <Stitch x={12} y={11.5} height={4.4} width={2.2} move="wave" />
    <Stitch x={16} y={11.5} height={4.4} width={2.2} move="wave" />
  </>,
);

export const Settings = icon(
  <>
    <path d="M3 8h8.5M18.5 8H21M3 16h2.5m7 0H21" />
    <Stitch x={15} y={8} height={7.5} width={3.4} move="left" />
    <Stitch x={9} y={16} height={7.5} width={3.4} move="right" />
  </>,
);

export const Search = icon(
  <g data-move="tilt">
    <circle cx="10.5" cy="10.5" r="7" />
    <Stitch x={18.7} y={18.7} height={6.5} turn={-45} />
  </g>,
);

export const Menu = icon(
  <>
    <path d="M4 6.5h16M4 12h16" />
    <Stitch x={8} y={17.5} height={9.5} width={2.6} turn={90} move="right" />
  </>,
);

export const PanelToggle = icon(
  <>
    <rect {...body} x="3" y="4" width="18" height="16" rx="4.5" />
    <Stitch x={8} y={12} height={7.5} move="right" />
  </>,
);

export const LogOut = icon(
  <>
    <path d="M10 3.5H8a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h2" />
    <path data-move="right" d="M10.5 12H20.5m-4-4 4 4-4 4" />
  </>,
);

export const Bell = icon(
  <g data-move="ring">
    <path
      {...body}
      d="M12 3a6.2 6.2 0 0 0-6.2 6.2v2.6c0 .7-.2 1.3-.6 1.9l-.7 1.1A1.5 1.5 0 0 0 5.8 17h12.4a1.5 1.5 0 0 0 1.3-2.2l-.7-1.1c-.4-.6-.6-1.2-.6-1.9V9.2A6.2 6.2 0 0 0 12 3z"
    />
    <Stitch outside x={12} y={20.5} height={5.5} width={2.6} turn={90} />
  </g>,
);

export const Help = icon(
  <>
    <circle {...body} cx="12" cy="12" r="9" />
    <path className="glyph-line" d="M9.5 9.5a2.6 2.6 0 1 1 3.7 2.4c-.8.4-1.2.8-1.2 1.5" />
    <Stitch x={12} y={16.6} height={2.5} width={2.5} />
  </>,
);

export const X = icon(<path d="M6 6l12 12M18 6 6 18" />, 2.2);
export const Plus = icon(<path data-move="turn" d="M12 5v14M5 12h14" />, 2.2);
export const ChevronRight = icon(<path data-move="right" d="m9.5 6 6 6-6 6" />, 2.2);
export const ChevronLeft = icon(<path data-move="left" d="m14.5 6-6 6 6 6" />, 2.2);
export const ChevronDown = icon(<path data-move="down" d="m6 9.5 6 6 6-6" />, 2.2);
export const ArrowRight = icon(
  <path data-move="right" d="M4 12h15.5M14 6.5l5.5 5.5-5.5 5.5" />,
  2.1,
);
export const ArrowUp = icon(<path data-move="up" d="M12 20V4.5M6.5 10 12 4.5 17.5 10" />, 2.1);
export const ArrowUpRight = icon(<path data-move="corner" d="M6.5 17.5l11-11M8 6.5h9.5V16" />, 2.2);
export const CornerDownLeft = icon(
  <path data-move="left" d="M20 5v5.5a4 4 0 0 1-4 4H4.5M9 10l-4.5 4.5L9 19" />,
  2.1,
);
export const Ellipsis = icon(
  <>
    <Stitch x={5} y={12} height={5} width={2.8} move="wave" />
    <Stitch x={12} y={12} height={5} width={2.8} move="wave" />
    <Stitch x={19} y={12} height={5} width={2.8} move="wave" />
  </>,
);
