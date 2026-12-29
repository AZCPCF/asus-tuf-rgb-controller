import { useState, type CSSProperties } from "react";
import { Sun, SunDim } from "lucide-react";
import { hex, parse, type RGB } from "./api";
export type Translate = (en: string, fa: string) => string;
const rows = [
  "Esc F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12 Del Home End PgUp PgDn",
  "~ 1 2 3 4 5 6 7 8 9 0 - = Back:2 Num / * −",
  "Tab:1.5 Q W E R T Y U I O P [ ] \\:1.5 7 8 9 +",
  "Caps:1.8 A S D F G H J K L ; ’ Enter:2.2 4 5 6 ↵",
  "Shift:2.3 Z X C V B N M , . ? Shift:1.7 ↑ 1 2 3 ↵",
  "Ctrl:1.4 Fn ◇ Alt Space:5.2 Alt Ctrl ← ↓ → 0:2.4 . Ins Del",
];
export function Preview({
  rgb,
  level,
  t,
}: {
  rgb: RGB;
  level: number;
  t: Translate;
}) {
  return (
    <section
      className="preview"
      style={{ "--light": hex(rgb), "--power": level } as CSSProperties}
    >
      <header>
        <b>{t("Keyboard preview", "پیش‌نمایش صفحه‌کلید")}</b>
        <code dir="ltr">
          <i style={{ background: hex(rgb) }} />
          {hex(rgb)}
        </code>
      </header>
      <div dir="ltr" aria-hidden className="keyboard">
        {rows.map((row) => (
          <div key={row}>
            {row.split(" ").map((item, i) => {
              const [key, size] = item.split(":");
              return (
                <span
                  key={i}
                  style={{ flex: size || 1 }}
                  className={["W", "A", "S", "D"].includes(key) ? "lit" : ""}
                >
                  {key === "Space" ? "━" : key}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <small>
        {t(
          "Preview only · The driver cannot read back RGB",
          "فقط پیش‌نمایش · خواندن رنگ دستگاه ممکن نیست",
        )}
      </small>
    </section>
  );
}
export function Brightness({
  max,
  value,
  onChange,
  t,
}: {
  max: number;
  value: number;
  onChange: (v: number) => void;
  t: Translate;
}) {
  return (
    <div>
      <header>
        <b>{t("Brightness", "روشنایی")}</b>
        <code>
          {value} / {max}
        </code>
      </header>
      <div className="line" dir="ltr">
        <SunDim />
        <input
          aria-label="Brightness"
          type="range"
          min="0"
          max={max}
          value={value}
          onChange={(e) => onChange(+e.target.value)}
        />
        <Sun />
      </div>
      {max === 3 && (
        <div className="segments" dir="ltr">
          {[
            t("Off", "خاموش"),
            t("Low", "کم"),
            t("Medium", "متوسط"),
            t("High", "زیاد"),
          ].map((x, i) => (
            <button
              key={x}
              aria-pressed={i === value}
              onClick={() => onChange(i)}
            >
              {x}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
export function Picker({
  rgb,
  recent,
  change,
  t,
}: {
  rgb: RGB;
  recent: RGB[];
  change: (c: RGB) => void;
  t: Translate;
}) {
  const [edit, set] = useState<string | null>(null);
  function swatches(colors: RGB[]) {
    return (
      <div className="swatches">
        {colors.map((c) => (
          <button
            key={hex(c)}
            title={hex(c)}
            aria-label={hex(c)}
            style={{ background: hex(c) }}
            aria-pressed={hex(c) === hex(rgb)}
            onClick={() => change(c)}
          />
        ))}
      </div>
    );
  }
  return (
    <section>
      <header>
        <b>{t("Color", "رنگ")}</b>
        <code>{hex(rgb)}</code>
      </header>
      <div className="picker" dir="ltr">
        <input
          type="color"
          aria-label="Pick color"
          value={hex(rgb)}
          onChange={(e) => change(parse(e.target.value)!)}
        />
        <label>
          HEX
          <input
            value={edit ?? hex(rgb)}
            aria-invalid={edit !== null && !parse(edit)}
            maxLength={7}
            onBlur={() => set(null)}
            onChange={(e) => {
              set(e.target.value);
              const c = parse(e.target.value);
              if (c) change(c);
            }}
          />
        </label>
        {rgb.map((v, i) => (
          <label key={i}>
            {"RGB"[i]}
            <input
              type="number"
              min={0}
              max={255}
              value={v}
              onChange={(e) => {
                const n = +e.target.value;
                if (Number.isInteger(n) && n >= 0 && n <= 255) {
                  const c: RGB = [...rgb];
                  c[i] = n;
                  change(c);
                }
              }}
            />
          </label>
        ))}
      </div>
      <small>{t("Presets", "رنگ‌های آماده")}</small>
      {swatches(
        [
          "FF515D",
          "FF9248",
          "F8D552",
          "85E164",
          "43E1BC",
          "00B4FF",
          "5979FF",
          "AB78FC",
          "F66DB2",
          "FFFFFF",
        ].map((x) => parse(x)!),
      )}
      <small>{t("Recently applied", "اخیراً اعمال شده")}</small>
      {recent.length ? (
        swatches(recent)
      ) : (
        <p>
          {t(
            "Applied colors will appear here.",
            "رنگ‌های اعمال شده اینجا دیده می‌شوند.",
          )}
        </p>
      )}
    </section>
  );
}
