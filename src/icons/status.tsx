import { body, icon, Stitch } from "./icon";

const disc = <circle {...body} cx="12" cy="12" r="9" />;

export const Clock = icon(
  <>
    {disc}
    <path className="glyph-line" d="M12 12.5l3.3 2" />
    <g data-move="tick">
      <Stitch x={12} y={9.7} height={6} width={2.6} />
    </g>
  </>,
);

export const History = icon(
  <>
    <path data-move="back" d="M3.8 4.5v5h5M4.2 9.3A8.5 8.5 0 1 1 3.5 13" />
    <path d="M12.5 13l2.8 1.7" />
    <Stitch x={12.5} y={10.5} height={5.5} width={2.5} />
  </>,
);

export const Calendar = icon(
  <>
    <rect {...body} x="3" y="4.5" width="18" height="16.5" rx="4.5" />
    <path className="glyph-line" d="M7.5 12h9M7.5 16h5" />
    <Stitch outside x={8} y={4.5} height={5} width={2.7} move="up" />
    <Stitch outside x={16} y={4.5} height={5} width={2.7} move="up" />
  </>,
);

// The only icon that loops: something is really in progress.
export const Running = icon(
  <>
    <Stitch x={5} y={12} height={9} width={3.4} move="load" />
    <Stitch x={12} y={12} height={9} width={3.4} move="load" />
    <Stitch x={19} y={12} height={9} width={3.4} move="load" />
  </>,
);

export const Check = icon(<path data-move="draw" pathLength={1} d="m4.5 12.5 5 5L19.5 7" />, 2.2);

export const Success = icon(
  <>
    {disc}
    <path className="glyph-line" data-move="draw" pathLength={1} d="m8 12.3 2.8 2.8L16 9.5" />
  </>,
);

export const Failure = icon(
  <>
    {disc}
    <g data-move="ring">
      <Stitch x={12} y={12} height={9} width={2.5} turn={45} />
      <Stitch x={12} y={12} height={9} width={2.5} turn={-45} />
    </g>
  </>,
);

export const Alert = icon(
  <>
    <path
      {...body}
      d="M9.5 4.6a2.9 2.9 0 0 1 5 0l6.3 10.9a2.9 2.9 0 0 1-2.5 4.4H5.7a2.9 2.9 0 0 1-2.5-4.4z"
    />
    <Stitch x={12} y={10.7} height={5.4} width={2.6} move="ring" />
    <Stitch x={12} y={16} height={2.5} width={2.5} />
  </>,
);

export const Info = icon(
  <>
    {disc}
    <Stitch x={12} y={7.7} height={2.5} width={2.5} />
    <Stitch x={12} y={13.8} height={6} width={2.6} move="up" />
  </>,
);

export const Quota = icon(
  <>
    <rect {...body} x="2.5" y="6.5" width="16.5" height="11" rx="4" />
    <path d="M22 10.8v2.4" />
    <Stitch x={7.5} y={12} height={5} width={2.5} move="wave" />
    <Stitch x={11.5} y={12} height={5} width={2.5} move="wave" />
  </>,
);

export const Bolt = icon(
  <path
    {...body}
    data-move="down"
    d="M13.8 3.2 5.6 12.3a1.2 1.2 0 0 0 .9 2H11l-1 5.8c-.2 1.1 1.2 1.8 2 .9l7.2-8.4a1.2 1.2 0 0 0-.9-2h-4.2l1.6-6.4c.3-1.2-1.1-1.9-1.9-1z"
  />,
);
