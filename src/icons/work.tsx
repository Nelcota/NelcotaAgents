import { body, icon, Stitch } from "./icon";

const page =
  "M8 3h5.3a4 4 0 0 1 2.9 1.2l2.6 2.6A4 4 0 0 1 20 9.7V17a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4z";

export const Spark = icon(
  <path
    {...body}
    data-move="tilt"
    d="M10.7 3.8c.5-1.3 2.2-1.3 2.7 0l1.2 3.4a4 4 0 0 0 2.4 2.4l3.3 1.2c1.3.5 1.3 2.2 0 2.7L17 14.7a4 4 0 0 0-2.4 2.4l-1.2 3.3c-.5 1.3-2.2 1.3-2.7 0l-1.2-3.3a4 4 0 0 0-2.4-2.4l-3.4-1.2c-1.3-.5-1.3-2.2 0-2.7l3.4-1.2a4 4 0 0 0 2.4-2.4z"
  />,
);

export const ReviewText = icon(
  <>
    <path d="M4 6h16M4 11.5h9M4 17h5" />
    <path data-move="draw" pathLength={1} d="m13 17 2.7 2.7L21 14" />
  </>,
);

export const Document = icon(
  <>
    <path {...body} d={page} />
    <path className="glyph-line" d="M8.5 11h7" />
    <Stitch x={10.7} y={15.7} height={6.5} width={2.6} turn={90} move="right" />
  </>,
);

export const Book = icon(
  <>
    <path
      {...body}
      d="M12 6.3C10.2 5 8 4.5 5.3 4.5A1.8 1.8 0 0 0 3.5 6.3v10.4a1.8 1.8 0 0 0 1.8 1.8c2.7 0 4.9.5 6.7 1.8 1.8-1.3 4-1.8 6.7-1.8a1.8 1.8 0 0 0 1.8-1.8V6.3a1.8 1.8 0 0 0-1.8-1.8c-2.7 0-4.9.5-6.7 1.8z"
    />
    <Stitch x={12} y={12.8} height={8} width={2.6} move="grow" />
  </>,
);

export const Clapper = icon(
  <>
    <path data-move="snap" d="M4 7.7 19 3.7" strokeWidth={3} />
    <rect {...body} x="3" y="10.5" width="18" height="10.5" rx="3.8" />
    <path
      className="glyph-inset"
      d="M10.4 13.7v4.1a.5.5 0 0 0 .8.4l3.1-2a.5.5 0 0 0 0-.9l-3.1-2a.5.5 0 0 0-.8.4z"
      fill="currentColor"
      stroke="none"
    />
  </>,
);

export const Megaphone = icon(
  <g data-move="tilt">
    <path
      {...body}
      d="M5.5 8.5H10l7-3.7a1.5 1.5 0 0 1 2.2 1.3v11.3a1.5 1.5 0 0 1-2.2 1.3l-7-3.7H5.5A2.5 2.5 0 0 1 3 12.5V11a2.5 2.5 0 0 1 2.5-2.5z"
    />
    <Stitch outside x={7.7} y={18.7} height={5} width={2.7} />
  </g>,
);

export const Calculator = icon(
  <>
    <rect {...body} x="4.5" y="3" width="15" height="18" rx="4.5" />
    <Stitch x={12} y={7.8} height={7.5} width={2.8} turn={90} move="down" />
    <path
      className="glyph-line"
      d="M8.5 13h.01m3.5 0h.01m3.5 0h.01m-7.04 3.7h.01m3.5 0h.01m3.5 0h.01"
      strokeWidth={2.3}
    />
  </>,
);

export const Code = icon(
  <>
    <path data-move="left" d="M7.5 7 2.8 12l4.7 5" />
    <path data-move="right" d="m16.5 7 4.7 5-4.7 5" />
    <Stitch x={12} y={12} height={10} width={2.6} turn={14} />
  </>,
);

export const Idea = icon(
  <>
    <path {...body} d="M9.3 16.5c0-1.5-.8-2.3-1.6-3.2a6.3 6.3 0 1 1 8.6 0c-.8.9-1.6 1.7-1.6 3.2z" />
    <Stitch outside x={12} y={20.5} height={6} width={2.6} turn={90} move="down" />
  </>,
);

export const Target = icon(
  <>
    <circle {...body} cx="12" cy="12" r="9" />
    <circle className="glyph-line" cx="12" cy="12" r="4.7" strokeWidth={1.7} />
    <Stitch x={12} y={12} height={3.2} width={3.2} move="grow" />
  </>,
);

export const Picture = icon(
  <>
    <rect {...body} x="3" y="4" width="18" height="16" rx="4.5" />
    <path
      className="glyph-line"
      d="m3.7 17 4.2-3.7a2.3 2.3 0 0 1 3.1 0l1.5 1.4 1.8-1.7a2.3 2.3 0 0 1 3.2 0l3 2.8"
    />
    <Stitch x={15.7} y={8.7} height={3.5} width={2.5} move="up" />
  </>,
);

export const Tag = icon(
  <g data-move="tilt">
    <path
      {...body}
      d="M3.5 6.5a3 3 0 0 1 3-3h5a4 4 0 0 1 2.8 1.2l5.4 5.4a3 3 0 0 1 0 4.2l-5.4 5.4a3 3 0 0 1-4.2 0l-5.4-5.4a4 4 0 0 1-1.2-2.8z"
    />
    <Stitch x={8.3} y={8.3} height={4} width={2.5} turn={-45} />
  </g>,
);

export const Money = icon(
  <>
    <circle {...body} cx="12" cy="12" r="9" />
    <g data-move="flip">
      <path
        className="glyph-line"
        d="M14.7 9.8c-.4-.9-1.4-1.4-2.7-1.4-1.6 0-2.7.7-2.7 1.8 0 2.6 5.4 1 5.4 3.6 0 1.1-1.1 1.8-2.7 1.8-1.3 0-2.3-.5-2.7-1.4"
        strokeWidth={1.7}
      />
      <Stitch x={12} y={7.2} height={3} width={1.8} />
      <Stitch x={12} y={16.8} height={3} width={1.8} />
    </g>
  </>,
);

export const Folder = icon(
  <>
    <path
      {...body}
      d="M3 8a4 4 0 0 1 4-4h1.9a3 3 0 0 1 2.2 1l.8.9a3 3 0 0 0 2.2 1H17a4 4 0 0 1 4 4V16a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"
    />
    <Stitch x={12} y={13.5} height={6.5} width={2.6} turn={90} move="up" />
  </>,
);

export const Microphone = icon(
  <>
    <path d="M5 11.5a7 7 0 0 0 14 0M12 18.5V21" />
    <rect {...body} x="8.5" y="2.8" width="7" height="12" rx="3.5" />
    <Stitch x={12} y={8.8} height={4.5} width={2.2} move="grow" />
  </>,
);

export const Accessory = icon(
  <>
    <path
      {...body}
      data-move="left"
      d="M10.2 10.3 6 7.2a1.9 1.9 0 0 0-3 1.5v6.6a1.9 1.9 0 0 0 3 1.5l4.2-3.1"
    />
    <path
      {...body}
      data-move="right"
      d="M13.8 10.3 18 7.2a1.9 1.9 0 0 1 3 1.5v6.6a1.9 1.9 0 0 1-3 1.5l-4.2-3.1"
    />
    <Stitch outside x={12} y={12} height={7} width={4} />
  </>,
);
