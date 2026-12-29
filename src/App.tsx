import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Palette,
  Layers,
  SlidersHorizontal,
  Settings,
  RefreshCw,
  Keyboard,
  ChevronRight,
  Check,
  Plus,
  Save,
  RotateCcw,
  X,
  Info,
} from "lucide-react";
import {
  api,
  hex,
  initial,
  type Snapshot,
  type Color,
  type Config,
  type Lighting,
  type Flags,
  type Profile,
} from "./api";
import { Brightness, Preview, Picker } from "./Controls";
import Profiles from "./Profiles";

export default function App() {
  const [s, set] = useState<Snapshot>(),
    [page, go] = useState(0),
    [busy, lock] = useState(false),
    [message, notify] = useState(""),
    [error, fail] = useState("");
  const [color, paint] = useState<Color>(initial),
    [brightness, dim] = useState<number | null>(null),
    [behavior, flags] = useState<Flags | null>(null);
  const [request, pending] = useState<Lighting | null>(null);
  const [editing, edit] = useState<string | null>(null),
    [dialog, ask] = useState<"firmware" | "profile" | "behavior" | null>(null);
  async function refresh(reset = false) {
    const next = await api.read();
    set(next);
    if (reset) dim(next.device.brightness);
  }
  useEffect(() => {
    const status = () => {
      go(0);
      refresh(true).catch((e) => fail(String(e)));
    };
    const profiles = () => go(2);
    status();
    window.addEventListener("status", status);
    window.addEventListener("profiles", profiles);
    return () => {
      window.removeEventListener("status", status);
      window.removeEventListener("profiles", profiles);
    };
  }, []);
  async function task(fn: () => Promise<void>, success = "") {
    if (busy) return;
    lock(true);
    fail("");
    notify("");
    try {
      await fn();
      notify(success);
    } catch (e) {
      fail(String(e));
    } finally {
      lock(false);
    }
  }
  if (!s)
    return (
      <main>
        {error || "Reading keyboard…"}
        {error && (
          <button onClick={() => task(() => refresh(true))}>Retry</button>
        )}
      </main>
    );
  const { device: d, config: c, problem } = s;
  const t = (en: string, fa: string) => (c.fa ? fa : en);
  const pages = [
    t("Overview", "نمای کلی"),
    t("Lighting", "نورپردازی"),
    t("Profiles", "پروفایل‌ها"),
    t("Hardware behavior", "رفتار سخت‌افزار"),
    t("Settings", "تنظیمات"),
  ];
  const icons = [LayoutDashboard, Palette, Layers, SlidersHorizontal, Settings];
  const rgb = d.modes.includes(0),
    bright = d.brightness !== null && d.max !== null;
  const supported = rgb || bright || d.behavior;
  const status = !supported
    ? t("Unsupported", "پشتیبانی نمی‌شود")
    : problem
      ? t("Permission required", "نیاز به مجوز")
      : rgb && bright && d.behavior
        ? t("Supported", "پشتیبانی می‌شود")
        : t("Partially supported", "پشتیبانی محدود");
  const draft: Lighting = {
    color: rgb ? color : null,
    brightness: bright ? brightness : null,
    behavior: d.behavior ? behavior : null,
  };
  const disabled = busy || !!problem;
  async function save(change: Partial<Config>) {
    const config = await api.save({ ...c, ...change });
    set((prev) => prev && { ...prev, config });
  }
  function navigate(i: number) {
    go(i);
    notify("");
    fail("");
  }
  function load(p: Profile) {
    paint(p.lighting.color ?? initial);
    dim(p.lighting.brightness ?? d.brightness);
    flags(p.lighting.behavior);
    edit(p.name);
    navigate(1);
  }
  function apply(l: Lighting) {
    if (l.behavior) {
      pending(l);
      ask("behavior");
      return;
    }
    write(l);
  }
  function write(l: Lighting) {
    const selected = l.color?.rgb;
    task(
      async () => {
        try {
          await api.apply(l);
        } finally {
          await refresh();
        }
        if (selected)
          await save({
            recent: [
              selected,
              ...c.recent.filter((x) => hex(x) !== hex(selected)),
            ].slice(0, 8),
          });
      },
      t("Applied to keyboard", "روی صفحه‌کلید اعمال شد"),
    );
  }
  const unavailable = (
    <p>
      {t(
        "No verified controls for this interface on this model. See Settings for diagnostics.",
        "کنترلی تأیید نشده است. تنظیمات را ببینید.",
      )}
    </p>
  );
  const preview = (
    <Preview rgb={color.rgb} level={(brightness ?? 1) / (d.max ?? 1)} t={t} />
  );
  const slider = bright && (
    <Brightness
      value={brightness ?? d.brightness!}
      max={d.max!}
      onChange={dim}
      t={t}
    />
  );
  const applyButton = (
    <button
      className="primary"
      disabled={disabled || (!rgb && !bright && !behavior)}
      onClick={() => apply(draft)}
    >
      <Check />
      {t("Apply", "اعمال")}
    </button>
  );
  return (
    <div className="app" dir={c.fa ? "rtl" : "ltr"} lang={c.fa ? "fa" : "en"}>
      <aside>
        <div className="brand" dir="ltr">
          <div className="mark">
            <i />
            <i />
            <i />
          </div>
          <div>
            ASUS TUF<small>RGB Controller</small>
          </div>
        </div>
        <nav>
          {pages.map((name, i) => {
            const Icon = icons[i];
            return (
              <button
                key={i}
                aria-current={page === i ? "page" : undefined}
                onClick={() => navigate(i)}
              >
                <Icon />
                {name}
              </button>
            );
          })}
        </nav>
        <footer>
          <small>{t("Community edition", "نسخه جامعه کاربری")}</small>
          <code>v{s.version}</code>
        </footer>
      </aside>
      <main className={page === 1 ? "lighting" : ""} key={page}>
        <header>
          <h1>{pages[page]}</h1>
          <div className="line">
            <span className={"badge " + (!supported || problem ? "warn" : "")}>
              <i />
              {status}
            </span>
            <button
              title={t("Refresh hardware", "بازخوانی")}
              disabled={busy}
              onClick={() => task(() => refresh(true))}
            >
              <RefreshCw />
            </button>
          </div>
        </header>
        {(error || message || busy) && (
          <div role="alert" className={error ? "alert error" : "alert"}>
            {busy ? t("Working…", "در حال انجام…") : error || message}
            <button
              aria-label="Dismiss"
              onClick={() => {
                fail("");
                notify("");
              }}
            >
              <X />
            </button>
          </div>
        )}
        {problem && page !== 4 && (
          <div className="alert warn">
            <Info />
            {problem}
          </div>
        )}
        {page === 0 && (
          <>
            <div className="device">
              <Keyboard />
              <div>
                <b>{d.model || t("Unknown device", "دستگاه ناشناس")}</b>
                <small>
                  {d.led
                    ? t("Keyboard interface detected", "رابط صفحه‌کلید یافت شد")
                    : t("Keyboard interface unavailable", "رابط موجود نیست")}
                </small>
              </div>
              <button onClick={() => navigate(1)}>
                {t("Edit lighting", "ویرایش نور")}
                <ChevronRight />
              </button>
            </div>
            {preview}
            <div className="grid">
              <section>
                {bright ? (
                  <>
                    <header>
                      <b>{t("Current brightness", "روشنایی فعلی")}</b>
                      <code>
                        {d.brightness} / {d.max}
                      </code>
                    </header>
                    <div className="meter">
                      {Array.from({ length: Math.min(d.max!, 16) }, (_, i) => (
                        <i
                          key={i}
                          className={
                            i < (d.brightness! / d.max!) * Math.min(d.max!, 16)
                              ? "on"
                              : ""
                          }
                        />
                      ))}
                    </div>
                    <button onClick={() => navigate(1)}>
                      {t("Adjust brightness", "تنظیم روشنایی")}
                      <ChevronRight />
                    </button>
                  </>
                ) : (
                  unavailable
                )}
              </section>
              <section>
                <header>
                  <b>{t("Recent profiles", "پروفایل‌های اخیر")}</b>
                  <button title={pages[2]} onClick={() => navigate(2)}>
                    <Layers />
                  </button>
                </header>
                {c.profiles.length ? (
                  c.profiles.slice(0, 3).map((p) => (
                    <button
                      className="profile"
                      key={p.name}
                      onClick={() => load(p)}
                    >
                      <i
                        style={{
                          background: p.lighting.color
                            ? hex(p.lighting.color.rgb)
                            : "gray",
                        }}
                      />
                      {p.name}
                      <ChevronRight />
                    </button>
                  ))
                ) : (
                  <>
                    <p>
                      {t(
                        "Save a lighting setup for quick access.",
                        "تنظیمات نور را ذخیره کنید.",
                      )}
                    </p>
                    <button onClick={() => navigate(1)}>
                      <Plus />
                      {t("New profile", "پروفایل جدید")}
                    </button>
                  </>
                )}
              </section>
            </div>
          </>
        )}
        {page === 1 && (
          <>
            {preview}
            <div className="grid">
              {rgb ? (
                <Picker
                  rgb={color.rgb}
                  recent={c.recent}
                  change={(v) => paint({ ...color, rgb: v })}
                  t={t}
                />
              ) : (
                unavailable
              )}
              <section>
                {slider}
                {rgb && (
                  <>
                    <h3>
                      <i style={{ background: hex(color.rgb) }} />
                      {t("RGB color · Mode 0", "رنگ · حالت ۰")}
                    </h3>
                    <small>
                      {t(
                        "Speed · Visual effect unverified",
                        "سرعت · اثر بصری تأیید نشده",
                      )}
                    </small>
                    <div className="segments">
                      {[
                        t("Slow", "کند"),
                        t("Normal", "عادی"),
                        t("Fast", "سریع"),
                      ].map((x, i) => (
                        <button
                          key={i}
                          aria-pressed={i === color.speed}
                          onClick={() => paint({ ...color, speed: i })}
                        >
                          {x}
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </div>
            {behavior && (
              <button onClick={() => navigate(3)}>
                {t("Includes behavior settings", "شامل تنظیمات رفتار")}
              </button>
            )}
            <div className="actions">
              <button
                onClick={() => {
                  paint(initial);
                  dim(d.brightness);
                  flags(null);
                  edit(null);
                }}
              >
                <RotateCcw />
                {t("Reset draft", "بازنشانی")}
              </button>
              {bright && rgb && (
                <button
                  disabled={disabled}
                  onClick={() =>
                    apply({ color: null, brightness, behavior: null })
                  }
                >
                  {t("Brightness only", "فقط روشنایی")}
                </button>
              )}
              {rgb && (
                <button disabled={disabled} onClick={() => ask("firmware")}>
                  {t("Save to BIOS", "ذخیره در بایوس")}
                </button>
              )}
              <button
                disabled={!supported || busy}
                onClick={() => ask("profile")}
              >
                <Save />
                {editing || t("Save profile", "ذخیره پروفایل")}
              </button>
              {applyButton}
            </div>
          </>
        )}
        {page === 2 && (
          <Profiles
            {...{ c, t, save, task, load, apply, disabled, busy }}
            create={() => {
              edit(null);
              navigate(1);
            }}
          />
        )}
        {page === 3 && (
          <section>
            <b>{t("Keyboard lighting states", "حالت‌های نور صفحه‌کلید")}</b>
            {d.behavior ? (
              <>
                <p>
                  {t(
                    "Experimental · The driver accepts all four flags together. Current values and persistence are unknown. Review every flag before applying.",
                    "آزمایشی · مقدار فعلی و ماندگاری ناشناخته است. چهار گزینه را بررسی کنید.",
                  )}
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={!!behavior}
                    onChange={(e) =>
                      flags(e.target.checked ? [true, true, false, true] : null)
                    }
                  />
                  {t(
                    "Include behavior in lighting draft",
                    "افزودن رفتار به پیش‌نویس",
                  )}
                </label>
                {behavior && (
                  <>
                    {[
                      t("Boot", "راه‌اندازی"),
                      t("Awake", "بیدار"),
                      t("Sleep", "خواب"),
                      t("Keyboard", "صفحه‌کلید"),
                    ].map((x, i) => (
                      <label key={i}>
                        <input
                          type="checkbox"
                          checked={behavior[i]}
                          onChange={() => {
                            const v: Flags = [...behavior];
                            v[i] = !v[i];
                            flags(v);
                          }}
                        />
                        {x}
                      </label>
                    ))}
                    <button
                      disabled={disabled}
                      onClick={() =>
                        apply({ color: null, brightness: null, behavior })
                      }
                    >
                      {t("Apply behavior only", "فقط اعمال رفتار")}
                    </button>
                  </>
                )}
              </>
            ) : (
              unavailable
            )}
          </section>
        )}
        {page === 4 && (
          <>
            <section>
              <b>{t("Desktop integration", "محیط دسکتاپ")}</b>
              {(
                [
                  ["login", t("Launch at login", "اجرا هنگام ورود")],
                  [
                    "minimized",
                    t("Start minimized at login", "شروع کوچک‌شده هنگام ورود"),
                  ],
                  [
                    "tray",
                    t(
                      "Use system tray when available",
                      "استفاده از سینی سیستم",
                    ),
                  ],
                  ["fa", "فارسی · Persian"],
                ] as const
              ).map(([k, x]) => (
                <label key={k}>
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={c[k]}
                    onChange={() => task(() => save({ [k]: !c[k] }))}
                  />
                  {x}
                </label>
              ))}
              <p>
                {t(
                  "Tray changes take effect after restart. Login never applies lighting.",
                  "تغییر سینی پس از شروع مجدد اعمال می‌شود. ورود نور را تغییر نمی‌دهد.",
                )}
              </p>
            </section>
            <section>
              <b>{t("Diagnostics", "عیب‌یابی")}</b>
              <pre dir="ltr">
                {[
                  d.model,
                  "LED: " + d.led,
                  "Brightness: " +
                    (d.brightness ?? "unknown") +
                    " / " +
                    (d.max ?? "unknown"),
                  "RGB modes: " + (d.modes.join(", ") || "none"),
                  "State flags: " + d.behavior,
                  "Tray: " + s.tray,
                  problem ||
                    "PolicyKit files present · Authorization required on write",
                ].join("\n")}
              </pre>
              <small>
                {t(
                  "Independent community project. No affiliation with ASUS.",
                  "پروژه مستقل و بدون وابستگی به ایسوس.",
                )}
              </small>
            </section>
          </>
        )}
      </main>
      {dialog && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={() => ask(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (dialog === "profile") {
                const name = String(
                  new FormData(e.currentTarget).get("name"),
                ).trim();
                if (
                  !name ||
                  c.profiles.some((x) => x.name === name && name !== editing)
                ) {
                  fail(t("Choose a unique name", "نام دیگری انتخاب کنید"));
                  ask(null);
                  return;
                }
                task(
                  async () => {
                    await save({
                      profiles: [
                        { name, lighting: draft },
                        ...c.profiles.filter((x) => x.name !== editing),
                      ],
                    });
                    edit(null);
                    go(2);
                  },
                  t("Profile saved", "ذخیره شد"),
                );
              } else if (dialog === "firmware")
                task(
                  () => api.firmware(color),
                  t("RGB save request accepted", "درخواست ذخیره پذیرفته شد"),
                );
              else if (request) write(request);
              ask(null);
            }}
          >
            <h2>
              {dialog === "profile"
                ? editing
                  ? t("Replace profile?", "جایگزینی؟")
                  : t("Save profile", "ذخیره پروفایل")
                : dialog === "firmware"
                  ? t("Save RGB to BIOS?", "ذخیره در بایوس؟")
                  : t("Apply all four flags?", "اعمال چهار گزینه؟")}
            </h2>
            {dialog === "profile" ? (
              <input
                aria-label="Name"
                name="name"
                autoFocus
                required
                maxLength={40}
                defaultValue={editing ?? ""}
                placeholder={t("Profile name", "نام پروفایل")}
              />
            ) : (
              <p>
                {dialog === "firmware"
                  ? hex(color.rgb) +
                    t(
                      " will be sent to firmware and may survive reboot. Brightness, behavior and login settings are separate.",
                      " در میان‌افزار ذخیره می‌شود و ممکن است ماندگار باشد. مستقل از ورود و روشنایی است.",
                    )
                  : t("Persistence is unknown.", "ماندگاری نامشخص است.") +
                    " · " +
                    request?.behavior?.map(Number).join(" ")}
              </p>
            )}
            <div className="actions">
              <button type="button" onClick={() => ask(null)}>
                {t("Cancel", "لغو")}
              </button>
              <button className="primary">{t("Confirm", "تأیید")}</button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}
