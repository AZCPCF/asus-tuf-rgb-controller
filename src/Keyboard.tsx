import { memo, type CSSProperties } from "react";
import { hex, type RGB } from "./api";

// Unit widths keep the typing block and number pad on the same baseline.
const typing = [
  "~ 1 2 3 4 5 6 7 8 9 0 − = ⌫:2",
  "Tab:1.5 Q W E R T Y U I O P [ ] \\:1.5",
  "Caps:1.8 A S D F G H J K L ; ’ Enter:2.2",
  "Shift:2.2 Z X C V B N M , . / Shift:1.8 ↑",
  "Ctrl:1.4 Fn ◇ Alt ___:5.6 Alt Ctrl ← ↓ →",
];
const pad = ["Num / × −", "7 8 9 +", "4 5 6", "1 2 3 ↵", "0:2 ."];
function key(label: string, x: number, y: number, width = 40, height = 38) {
  const clear = ["W", "A", "S", "D"].includes(label);
  const legend = label === "___" ? "" : label;
  return (
    <g
      key={x + "-" + y}
      transform={`translate(${x + 2.5} ${y + 2})`}
      className={clear ? "clearKey" : ""}
    >
      <rect width={width - 5} height={height - 3} rx="4" fill="var(--glow)" />
      <rect
        x=".6"
        y=".5"
        width={width - 6.2}
        height={height - 6}
        rx="3.5"
        fill={clear ? "var(--glow)" : "url(#keycap)"}
        stroke={clear ? "var(--legend)" : "#41454c"}
        strokeWidth=".7"
      />
      {clear && (
        <rect
          x="1"
          y="1"
          width={width - 7}
          height={height - 7}
          rx="3"
          fill="url(#clear)"
        />
      )}
      {label === "___" ? (
        <path d="M92 16h34" stroke="var(--legend)" strokeWidth="1.5" />
      ) : (
        <text
          x={(width - 5) / 2}
          y={(height - 5) / 2}
          dy=".34em"
          textAnchor="middle"
          fill={clear ? "#121920" : "var(--legend)"}
          fontWeight={clear ? 800 : 550}
          fontSize={height < 30 ? 9 : label.length > 1 ? 10 : 12}
        >
          {legend}
        </text>
      )}
    </g>
  );
}
function row(keys: string, x: number, y: number) {
  return keys.split(" ").map((item) => {
    const [label, units] = item.split(":");
    const width = 40 * Number(units || 1);
    const cap = key(
      label,
      x,
      y,
      width,
      label === "+" || label === "↵" ? 76 : 38,
    );
    x += width;
    return cap;
  });
}
const keys = [
  ...["Esc", ...Array.from({ length: 12 }, (_, i) => "F" + (i + 1)), "Del"].map(
    (label, i) => key(label, 16 + i * 40 + Math.ceil(i / 4) * 10, 15, 40, 26),
  ),
  ...["Home", "End", "PgUp", "PgDn"].map((label, i) =>
    key(label, 630 + i * 40, 15, 40, 26),
  ),
  ...typing.flatMap((s, i) => row(s, 16, 49 + i * 38)),
  ...pad.flatMap((s, i) => row(s, 630, 49 + i * 38)),
];
// Only the edges of these light panels show between the keys. Feather
// them with fixed vector layers instead of blurring the entire board.
const backlight = [
  [17, 16, 590, 25],
  [17, 50, 598, 188],
  [631, 16, 158, 222],
].map(([x, y, width, height]) => (
  <g key={x + "-" + y}>
    {[0.04, 0.13, 0.28, 0.46, 0.63, 0.8, 1].map((opacity, i) => {
      const inset = (i - 3) * 2;
      return (
        <rect
          key={i}
          x={x + inset}
          y={y + inset}
          width={width - 2 * inset}
          height={height - 2 * inset}
          rx={Math.max(1, 4 - inset)}
          fillOpacity={opacity}
        />
      );
    })}
  </g>
));

export default memo(function Keyboard({
  rgb,
  level,
  motion = 0,
  speed = 1,
  onEnd,
}: {
  rgb: RGB;
  level: number;
  motion?: number;
  speed?: number;
  onEnd?: () => void;
}) {
  return (
    <div
      dir="ltr"
      className="board"
      data-motion={motion}
      onAnimationEnd={onEnd}
      aria-hidden
      style={
        {
          "--light": hex(rgb),
          "--power": level,
          "--period": [5, 3.5, 2][speed] + "s",
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 806 257">
        <defs>
          <linearGradient id="frame" x2="0" y2="1">
            <stop stopColor="#383c42" />
            <stop offset=".5" stopColor="#22252a" />
            <stop offset="1" stopColor="#303237" />
          </linearGradient>
          <linearGradient id="keycap" x2=".22" y2="1">
            <stop stopColor="#34383e" />
            <stop offset="1" stopColor="#1c1f23" />
          </linearGradient>
          <linearGradient id="clear" x2="0" y2="1">
            <stop stopColor="white" stopOpacity=".4" />
            <stop offset="1" stopColor="white" stopOpacity=".04" />
          </linearGradient>
        </defs>
        <rect x="1" y="2" width="804" height="254" rx="13" fill="#060709" />
        <rect
          x="1"
          y="1"
          width="804"
          height="250"
          rx="12"
          fill="url(#frame)"
          stroke="#55595d"
        />
        <rect
          x="11"
          y="11"
          width="784"
          height="232"
          rx="7"
          fill="#090a0d"
          stroke="#131417"
          strokeWidth="2"
        />
        <g opacity={level * 0.52} fill="currentColor">
          {backlight}
        </g>
        {keys}
      </svg>
    </div>
  );
});
