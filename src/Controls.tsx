import { useState } from "react";
import { Sun, SunDim } from "lucide-react";
import { hex, parse, type RGB } from "./api";
export type Translate = (en: string, fa: string) => string;
const presets = [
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
].map((x) => parse(x)!);
export function Swatches({
  rgb,
  change,
  colors = presets,
}: {
  rgb: RGB;
  change: (value: RGB) => void;
  colors?: RGB[];
}) {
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
    <div className="brightness">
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
  return (
    <section className="colors">
      <header>
        <b>{t("Color", "رنگ")}</b>
        <code>
          <i style={{ background: hex(rgb) }} />
          {hex(rgb)}
        </code>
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
      <Swatches rgb={rgb} change={change} />
      <small>{t("Recently applied", "اخیراً اعمال شده")}</small>
      {recent.length ? (
        <Swatches rgb={rgb} change={change} colors={recent} />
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
