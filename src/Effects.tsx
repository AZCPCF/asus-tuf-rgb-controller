import { useState } from "react";
import { Circle, Waves, Palette, Play, Square, Zap } from "lucide-react";
import type { Color } from "./api";
import type { Translate } from "./Controls";
import Keyboard from "./Keyboard";

const effects = [
  { mode: 0, label: ["Static", "ثابت"], icon: Circle },
  { mode: 1, label: ["Breathing", "تنفس"], icon: Waves },
  { mode: 2, label: ["Color cycle", "چرخهٔ رنگ"], icon: Palette },
  { mode: 10, label: ["Flash", "چشمک"], icon: Zap },
] as const;

export function effectName(mode: number, t: Translate) {
  const item = effects.find((e) => e.mode === mode);
  return item
    ? t(item.label[0], item.label[1])
    : t("Unavailable", "در دسترس نیست");
}
export function automatic(mode: number) {
  return mode === 2;
}

export function Studio({
  color,
  level,
  modes,
  change,
  t,
  title,
}: {
  color: Color;
  level: number;
  modes: number[];
  change: (color: Color) => void;
  t: Translate;
  title: string | null;
}) {
  const [playing, play] = useState(false);
  const available = effects.filter((effect) => modes.includes(effect.mode));
  const animate =
    level > 0 && [1, 2].includes(color.mode) && modes.includes(color.mode);
  return (
    <section className="studio">
      <header>
        {available.length > 1 ? (
          <div
            className="segments effects"
            role="group"
            aria-label={t("Effect", "جلوه")}
          >
            {available.map(({ mode, icon: Icon }) => (
              <button
                key={mode}
                aria-pressed={color.mode === mode}
                onClick={() => {
                  change({
                    ...color,
                    mode,
                    speed: mode === 10 || mode === 0 ? 1 : color.speed,
                  });
                  play((mode === 1 || mode === 2) && level > 0);
                }}
              >
                <Icon aria-hidden />
                {effectName(mode, t)}
              </button>
            ))}
          </div>
        ) : (
          <b>{t("Keyboard preview", "پیش‌نمایش صفحه‌کلید")}</b>
        )}
        {animate && (
          <button className="motion link" onClick={() => play(!playing)}>
            {playing ? <Square /> : <Play />}
            {playing
              ? t("Stop preview", "توقف نمایش")
              : t("Play preview", "پخش نمایش")}
          </button>
        )}
        <small className="draftName" title={title ?? undefined}>
          {title || t("Draft", "پیش‌نویس")}
        </small>
      </header>
      <Keyboard
        rgb={automatic(color.mode) ? [0, 180, 255] : color.rgb}
        level={level}
        motion={animate && playing ? color.mode : 0}
        speed={color.speed}
        onEnd={() => play(false)}
      />
    </section>
  );
}
