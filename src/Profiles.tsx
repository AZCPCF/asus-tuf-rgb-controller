import { useState } from "react";
import { Copy, Trash2, Plus, Download, Upload } from "lucide-react";
import { hex, type Config, type Profile, type Lighting } from "./api";
import type { Translate } from "./Controls";
type Props = {
  c: Config;
  t: Translate;
  save: (c: Partial<Config>) => Promise<void>;
  task: (fn: () => Promise<void>, success?: string) => void;
  load: (p: Profile) => void;
  apply: (l: Lighting) => void;
  disabled: boolean;
  busy: boolean;
  create: () => void;
};
export default function Profiles({
  c,
  t,
  save,
  task,
  load,
  apply,
  disabled,
  busy,
  create,
}: Props) {
  const [exchange, show] = useState<string | null>(null);
  const [remove, select] = useState<Profile>();
  function duplicate(p: Profile) {
    const base = Array.from(p.name).slice(0, 33).join("");
    let n = 2;
    while (
      c.profiles.some(
        (x) => x.name.toLowerCase() === (base + " (" + n + ")").toLowerCase(),
      )
    )
      n++;
    return add({ ...p, name: base + " (" + n + ")" });
  }
  function add(p: Profile) {
    return save({ profiles: [p, ...c.profiles] });
  }
  return (
    <>
      <div className="actions">
        <button onClick={() => show("")}>
          <Upload />
          {t("Import JSON", "ورود JSON")}
        </button>
        <button className="primary" onClick={create}>
          <Plus />
          {t("New profile", "پروفایل جدید")}
        </button>
      </div>
      {!c.profiles.length && (
        <section>
          {t(
            "No profiles yet. Choose lighting and save it under a name.",
            "هنوز پروفایلی ندارید. یک نورپردازی ذخیره کنید.",
          )}
        </section>
      )}
      {c.profiles.map((p) => (
        <section key={p.name}>
          <header>
            <b>
              <i
                style={{
                  background: p.lighting.color
                    ? hex(p.lighting.color.rgb)
                    : "grey",
                }}
              />
              {p.name}
            </b>
            <div className="line">
              <button
                title={t("Duplicate", "تکثیر")}
                disabled={busy}
                onClick={() => task(() => duplicate(p))}
              >
                <Copy />
              </button>
              <button
                title={t("Export JSON", "خروجی JSON")}
                onClick={() =>
                  show(JSON.stringify({ version: 1, profile: p }, null, 2))
                }
              >
                <Download />
              </button>
              <button title={t("Delete", "حذف")} onClick={() => select(p)}>
                <Trash2 />
              </button>
            </div>
          </header>
          <div className="actions">
            <small>
              {p.lighting.color && hex(p.lighting.color.rgb)} ·{" "}
              {t("Brightness", "روشنایی")} {p.lighting.brightness ?? "—"}{" "}
              {p.lighting.behavior &&
                t(" · Includes behavior flags", " · دارای رفتار")}
            </small>
            <button onClick={() => load(p)}>{t("Edit", "ویرایش")}</button>
            <button disabled={disabled} onClick={() => apply(p.lighting)}>
              {t("Apply", "اعمال")}
            </button>
          </div>
        </section>
      ))}
      {(exchange !== null || remove) && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => {
            show(null);
            select(undefined);
          }}
        >
          {remove ? (
            <h2>
              {t("Delete profile", "حذف پروفایل")} {remove.name}?
            </h2>
          ) : (
            <>
              <h2>
                {exchange
                  ? t("Copy profile JSON", "کپی JSON")
                  : t("Paste profile JSON", "چسباندن JSON")}
              </h2>
              <textarea
                dir="ltr"
                id="exchange"
                aria-label="Profile JSON"
                onFocus={(e) => e.target.select()}
                readOnly={!!exchange}
                defaultValue={exchange ?? ""}
              />
            </>
          )}
          <div className="actions">
            <button
              onClick={() => {
                show(null);
                select(undefined);
              }}
            >
              {t("Close", "بستن")}
            </button>
            {!exchange && (
              <button
                disabled={busy}
                onClick={() => {
                  if (remove)
                    task(() =>
                      save({
                        profiles: c.profiles.filter((x) => x !== remove),
                      }),
                    );
                  else {
                    const raw = (
                      document.querySelector("#exchange") as HTMLTextAreaElement
                    ).value;
                    task(async () => {
                      const data = JSON.parse(raw);
                      if (data?.version !== 1 || !data.profile)
                        throw Error("Invalid profile format");
                      await add(data.profile);
                    });
                  }
                  show(null);
                  select(undefined);
                }}
              >
                {remove ? t("Delete", "حذف") : t("Import", "ورود")}
              </button>
            )}
          </div>
        </dialog>
      )}
    </>
  );
}
