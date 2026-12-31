import { body, icon, Stitch } from "./icon";

const tray = "M4 15.5V17a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4v-1.5";

export const Play = icon(
  <path
    {...body}
    data-move="right"
    d="M7 6.2a2.4 2.4 0 0 1 3.7-2l8.7 5.8a2.4 2.4 0 0 1 0 4l-8.7 5.8a2.4 2.4 0 0 1-3.7-2z"
  />,
);

export const Pause = icon(
  <>
    <Stitch x={8} y={12} height={15} width={4.5} move="grow" />
    <Stitch x={16} y={12} height={15} width={4.5} move="grow" />
  </>,
);

export const Stop = icon(<rect {...body} x="5" y="5" width="14" height="14" rx="4.5" />);

export const Edit = icon(
  <>
    <path
      data-move="write"
      d="M14.3 4.7 5.4 13.6a3 3 0 0 0-.8 1.5L4 18.5l3.4-.6a3 3 0 0 0 1.5-.8l8.9-8.9a2.5 2.5 0 0 0-3.5-3.5z"
    />
    <Stitch x={17} y={19.5} height={7} width={2.6} turn={90} />
  </>,
);

export const Trash = icon(
  <>
    <path {...body} d="M6 8.5l.7 9.2A3.5 3.5 0 0 0 10.2 21h3.6a3.5 3.5 0 0 0 3.5-3.3l.7-9.2z" />
    <path data-move="lift" d="M4 6.5h16M9 6.3V5.5A2 2 0 0 1 11 3.5h2a2 2 0 0 1 2 2v.8" />
    <Stitch x={12} y={14.8} height={5} width={2.6} />
  </>,
);

export const Copy = icon(
  <>
    <path d="M5.5 15.2A2.8 2.8 0 0 1 3 12.4V7a4 4 0 0 1 4-4h5.4a2.8 2.8 0 0 1 2.8 2.5" />
    <g data-move="corner-back">
      <rect {...body} x="8.5" y="8.5" width="12.5" height="12.5" rx="4" />
      <Stitch x={14.75} y={14.75} height={5} width={2.6} />
    </g>
  </>,
);

export const Save = icon(
  <>
    <path
      {...body}
      d="M7.5 3.5h7.3a4 4 0 0 1 2.8 1.2l1.7 1.7a4 4 0 0 1 1.2 2.8v7.3a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z"
    />
    <path
      className="glyph-line"
      d="M7.5 20.3V16a2.5 2.5 0 0 1 2.5-2.5h4a2.5 2.5 0 0 1 2.5 2.5v4.3"
    />
    <Stitch x={11} y={7.5} height={7} width={2.8} turn={90} move="down" />
  </>,
);

export const Undo = icon(
  <path data-move="left" d="M8.5 4.5 4 9l4.5 4.5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
);
export const Redo = icon(
  <path data-move="right" d="M15.5 4.5 20 9l-4.5 4.5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />,
);

export const Refresh = icon(
  <path
    data-move="turn"
    d="M20 11.5A8 8 0 0 0 5.6 7.2L4 9.5m0-5v5h5m-5 3a8 8 0 0 0 14.4 4.3l1.6-2.3m0 5v-5h-5"
  />,
);

export const Repeat = icon(
  <>
    <path data-move="right" d="M4 11.5V10a4 4 0 0 1 4-4h12m-3.5-3.5L20 6l-3.5 3.5" />
    <path data-move="left" d="M20 12.5V14a4 4 0 0 1-4 4H4m3.5 3.5L4 18l3.5-3.5" />
  </>,
);

export const Shuffle = icon(
  <g data-move="tilt">
    <rect {...body} x="3.5" y="3.5" width="17" height="17" rx="5" />
    <Stitch x={8.5} y={8.8} height={4} width={2.4} />
    <Stitch x={12} y={12} height={4} width={2.4} />
    <Stitch x={15.5} y={15.2} height={4} width={2.4} />
  </g>,
);

export const Palette = icon(
  <>
    <path
      {...body}
      d="M12 3a9 9 0 0 0 0 18c1.5 0 2.2-1 2.2-2.1 0-1.5-.9-1.8-.9-3 0-1 .8-1.7 1.9-1.7h2.3c2 0 3.5-1.5 3.5-3.5C21 6.3 17 3 12 3z"
    />
    <Stitch x={7.5} y={12.5} height={3.8} width={2.3} move="wave" />
    <Stitch x={10.5} y={7.8} height={3.8} width={2.3} move="wave" />
    <Stitch x={15.7} y={8.3} height={3.8} width={2.3} move="wave" />
  </>,
);

export const Download = icon(
  <>
    <path d={tray} />
    <path data-move="down" d="M12 3v11.5M7.5 10l4.5 4.5 4.5-4.5" />
  </>,
);
export const Upload = icon(
  <>
    <path d={tray} />
    <path data-move="up" d="M12 14.5V3M7.5 7.5 12 3l4.5 4.5" />
  </>,
);

export const Chain = icon(
  <>
    <path data-move="corner" d="M12.8 6.9l1.5-1.5a3.7 3.7 0 0 1 5.3 5.3l-3 3a3.7 3.7 0 0 1-5.3 0" />
    <path
      data-move="corner-back"
      d="M11.2 17.1l-1.5 1.5a3.7 3.7 0 0 1-5.3-5.3l3-3a3.7 3.7 0 0 1 5.3 0"
    />
  </>,
);

export const Attach = icon(
  <path
    data-move="up"
    d="M19.5 11.2l-7.4 7.4a4.7 4.7 0 0 1-6.7-6.7l7.7-7.7a3.2 3.2 0 0 1 4.5 4.5l-7.5 7.5a1.6 1.6 0 0 1-2.3-2.3l6.7-6.7"
  />,
);

export const Filter = icon(
  <>
    <path d="M3.5 6.5h17M7 12h10" />
    <Stitch x={12} y={17.5} height={6.5} width={2.8} turn={90} move="up" />
  </>,
);

export const Sort = icon(
  <>
    <path data-move="up" d="M7.5 19.5v-15M4 8l3.5-3.5L11 8" />
    <path data-move="down" d="M16.5 4.5v15M13 16l3.5 3.5L20 16" />
  </>,
);

export const Archive = icon(
  <>
    <path {...body} d="M4.5 9v8a4 4 0 0 0 4 4h7a4 4 0 0 0 4-4V9z" />
    <rect data-move="lift" x="3" y="3" width="18" height="5.5" rx="2" />
    <Stitch x={12} y={13.5} height={6} width={2.6} turn={90} />
  </>,
);

export const Pin = icon(
  <g data-move="down">
    <path
      {...body}
      d="M9.3 3h5.4a1 1 0 0 1 1 1.1l-.6 4.7 2.9 3c1 1 .3 2.7-1.1 2.7H7.1c-1.4 0-2.1-1.7-1.1-2.7l2.9-3-.6-4.7a1 1 0 0 1 1-1.1z"
    />
    <Stitch outside x={12} y={18.7} height={5.6} width={2.6} />
  </g>,
);

export const Star = icon(
  <path
    {...body}
    data-move="tilt"
    d="M10.3 4.2a1.9 1.9 0 0 1 3.4 0l1.5 3.1c.3.5.8.9 1.4 1l3.4.5a1.9 1.9 0 0 1 1 3.2l-2.4 2.4c-.5.4-.7 1-.6 1.6l.6 3.4a1.9 1.9 0 0 1-2.7 2l-3-1.6a1.9 1.9 0 0 0-1.8 0l-3 1.6a1.9 1.9 0 0 1-2.7-2l.6-3.4c.1-.6-.1-1.2-.6-1.6L3 12a1.9 1.9 0 0 1 1-3.2l3.4-.5c.6-.1 1.1-.5 1.4-1z"
  />,
);
