import { body, icon, Stitch } from "./icon";

const eye = "M2.5 12C4 7.8 7.7 5 12 5s8 2.8 9.5 7c-1.5 4.2-5.2 7-9.5 7s-8-2.8-9.5-7z";
const shield =
  "M12 2.8c1.5 0 3.6 1.5 6.7 2.2a2.3 2.3 0 0 1 1.8 2.2v3.6c0 5-3 8.5-7.5 10.2a2.8 2.8 0 0 1-2 0c-4.5-1.7-7.5-5.2-7.5-10.2V7.2A2.3 2.3 0 0 1 5.3 5c3.1-.7 5.2-2.2 6.7-2.2z";

export const User = icon(
  <>
    <path
      {...body}
      d="M4.5 18.7C4.5 16 7.8 14.5 12 14.5s7.5 1.5 7.5 4.2A2.3 2.3 0 0 1 17.2 21H6.8a2.3 2.3 0 0 1-2.3-2.3z"
    />
    <Stitch outside x={12} y={7} height={9} width={6} move="up" />
  </>,
);

export const Users = icon(
  <>
    <path
      {...body}
      d="M2.5 18.8c0-2.5 2.7-4.3 6.5-4.3s6.5 1.8 6.5 4.3A2.2 2.2 0 0 1 13.3 21H4.7a2.2 2.2 0 0 1-2.2-2.2z"
    />
    <path d="M18 14.7c2.2.5 3.5 1.8 3.5 3.6 0 1.1-.6 1.9-1.7 2.2" />
    <Stitch outside x={9} y={7.2} height={8.5} width={5.5} move="up" />
    <Stitch outside x={17.5} y={8} height={6.5} width={4} move="up" />
  </>,
);

export const KeyRound = icon(
  <g data-move="tilt">
    <circle {...body} cx="8" cy="12" r="5" />
    <path d="M13 12h8v3.5M17 12v3" />
    <Stitch x={8} y={12} height={4.2} width={2.3} />
  </g>,
);

export const Shield = icon(
  <>
    <path {...body} d={shield} />
    <Stitch x={12} y={12} height={6.5} move="grow" />
  </>,
);

export const ShieldCheck = icon(
  <>
    <path {...body} d={shield} />
    <path className="glyph-line" data-move="draw" pathLength={1} d="m8.3 11.8 2.6 2.6 4.8-5" />
  </>,
);

export const LockKeyhole = icon(
  <>
    <path data-move="lift" d="M7.8 10V7.3a4.2 4.2 0 0 1 8.4 0V10" />
    <rect {...body} x="4" y="10" width="16" height="11" rx="4" />
    <Stitch x={12} y={15.5} height={5} width={2.7} />
  </>,
);

export const Mail = icon(
  <>
    <rect {...body} x="3" y="4.5" width="18" height="15" rx="4.5" />
    <path className="glyph-line" data-move="down" d="m7 9 3.2 2.4a3 3 0 0 0 3.6 0L17 9" />
  </>,
);

// The pupil is the mascots' eye, so it blinks like them.
export const Eye = icon(
  <>
    <path {...body} d={eye} />
    <Stitch x={12} y={12} height={7} width={3.6} move="blink" />
  </>,
);
export const EyeOff = icon(
  <path d="M4 4l16 16M10 5.2a10 10 0 0 1 2-.2c4.3 0 8 2.8 9.5 7a11 11 0 0 1-2 3.3M6.5 7a11 11 0 0 0-4 5c1.5 4.2 5.2 7 9.5 7 1.7 0 3.3-.4 4.7-1.2" />,
);

export const Ban = icon(
  <>
    <circle {...body} cx="12" cy="12" r="9" />
    <path className="glyph-line" d="m5.7 5.7 12.6 12.6" />
  </>,
);

export const Laptop = icon(
  <>
    <path {...body} d="M4.5 15.5v-7a4 4 0 0 1 4-4h7a4 4 0 0 1 4 4v7z" />
    <Stitch outside x={12} y={18.7} height={20.5} width={2.6} turn={90} move="down" />
  </>,
);

export const Smartphone = icon(
  <>
    <rect {...body} x="5.5" y="2.5" width="13" height="19" rx="4" />
    <Stitch x={12} y={17.5} height={5} width={2.3} turn={90} move="up" />
  </>,
);

export const MonitorSmartphone = icon(
  <>
    <path d="M10.5 16H6.5A3.5 3.5 0 0 1 3 12.5v-5A3.5 3.5 0 0 1 6.5 4h9A3.5 3.5 0 0 1 19 6.5M6.5 20h4" />
    <rect {...body} x="13.5" y="9.5" width="7.5" height="11.5" rx="2.8" />
    <Stitch x={17.25} y={18} height={3} width={1.8} turn={90} move="up" />
  </>,
);

export const Globe = icon(
  <>
    <circle {...body} cx="12" cy="12" r="9" />
    <path className="glyph-line" d="M3.5 9.5h17M3.5 14.5h17" />
    <ellipse className="glyph-line" cx="12" cy="12" rx="4" ry="9" />
  </>,
  1.7,
);
