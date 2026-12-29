import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  PanelBottomClose,
  Palette,
  Layers,
  SlidersHorizontal,
  Settings,
  RefreshCw,
  Sun,
  LockKeyhole,
  PencilLine,
  Cpu,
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
  parse,
  initial,
  type Snapshot,
  type Color,
  type Config,
  type Lighting,
  type Flags,
  type Profile,
} from "./api";
import { Brightness, Swatches, Picker } from "./Controls";
import Keyboard from "./Keyboard";
import { Studio, automatic, effectName } from "./Effects";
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
    const draft = next.resume?.draft;
    if (draft) {
      paint(draft.color);
      dim(draft.brightness ?? next.device.brightness);
      flags(draft.behavior);
      edit(draft.editing);
      go(draft.page);
    } else if (reset) dim(next.device.brightness);
    const destination = next.resume?.destination;
    if (destination != null) go(destination);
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
  function park() {
    if (!s?.tray || busy || document.querySelector("dialog[open]")) return;
    api
      .park({ page, color, brightness, behavior, editing })
      .catch((e) => fail(String(e)));
  }
  useEffect(() => {
    window.addEventListener("park", park);
    return () => window.removeEventListener("park", park);
  });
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
  const states = [
    t("Boot", "راه‌اندازی"),
    t("Awake", "بیدار"),
    t("Sleep", "خواب"),
    t("Keyboard", "صفحه‌کلید"),
  ];
  const availability = (ok: boolean) =>
    ok ? t("Available", "در دسترس") : t("Unavailable", "در دسترس نیست");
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
    if (l.behavior || l.color?.mode === 10) {
      pending(l);
      ask("behavior");
      return;
    }
    write(l);
  }
  function write(l: Lighting) {
    const selected = l.color && !automatic(l.color.mode) ? l.color.rgb : null;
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
  const level = (brightness ?? 1) / (d.max ?? 1);
  const preview = (
    <Keyboard
      rgb={automatic(color.mode) ? initial.rgb : color.rgb}
      level={level}
    />
  );
  const model = d.model.replace(/(FX506HC)_FX506HC$/, "$1");
  const hint = t(
    "The driver can’t read the current color. Changes stay here until you apply them.",
    "خواندن رنگ فعلی ممکن نیست. تغییرات پیش از اعمال فقط اینجا نمایش داده می‌شوند.",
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
      disabled={
        disabled ||
        (rgb && !d.modes.includes(color.mode)) ||
        (!rgb && !bright && !behavior)
      }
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
        {problem && (
          <div className="access">
            <b>
              <LockKeyhole />
              {t("Preview only", "فقط پیش‌نمایش")}
            </b>
            <small>{problem}</small>
            <button onClick={() => navigate(4)}>
              {t("Diagnostics", "عیب‌یابی")}
              <ChevronRight />
            </button>
          </div>
        )}
        <footer>
          <small>{t("Community edition", "نسخه جامعه کاربری")}</small>
          <code>v{s.version}</code>
        </footer>
      </aside>
      <main
        className={
          ["overview", "lighting", "profiles", "behavior", "settings"][page]
        }
        key={page}
      >
        <header>
          <h1>{pages[page]}</h1>
          <div className="line">
            <span
              title={problem ?? undefined}
              className={"badge " + (!supported || problem ? "warn" : "")}
            >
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
            {s.tray && (
              <button
                title={t("Minimize to tray", "انتقال به سینی سیستم")}
                disabled={busy}
                onClick={park}
              >
                <PanelBottomClose />
              </button>
            )}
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
        {page === 0 && (
          <>
            <section className="hero">
              <header>
                <div className="device">
                  <Cpu />
                  <div>
                    <b title={d.model}>
                      {model || t("Unknown device", "دستگاه ناشناس")}
                    </b>
                    <small>
                      {d.led
                        ? t(
                            "Keyboard interface detected",
                            "رابط صفحه‌کلید یافت شد",
                          )
                        : t(
                            "Keyboard interface unavailable",
                            "رابط موجود نیست",
                          )}
                    </small>
                  </div>
                </div>
                <button className="primary" onClick={() => navigate(1)}>
                  <PencilLine />
                  {t("Edit lighting", "ویرایش نور")}
                </button>
              </header>
              {preview}
              {automatic(color.mode) ? (
                <div className="palette">
                  <b>{effectName(color.mode, t)}</b>
                  <small>
                    {t(
                      "The keyboard chooses the colors.",
                      "رنگ‌ها را صفحه‌کلید انتخاب می‌کند.",
                    )}
                  </small>
                </div>
              ) : (
                <div className="palette">
                  <div>
                    <small>
                      {t("Preview color", "رنگ پیش‌نمایش")}{" "}
                      <span tabIndex={0} title={hint} aria-label={hint}>
                        <Info />
                      </span>
                    </small>
                    <code dir="ltr">{hex(color.rgb)}</code>
                  </div>
                  <Swatches
                    rgb={color.rgb}
                    change={(rgb) => paint({ ...color, rgb })}
                  />
                  <input
                    aria-label={t("Custom preview color", "رنگ دلخواه")}
                    type="color"
                    value={hex(color.rgb)}
                    onChange={(e) =>
                      paint({ ...color, rgb: parse(e.target.value)! })
                    }
                  />
                </div>
              )}
            </section>
            <div className="grid">
              <section className="quick">
                <header>
                  <b>
                    <Sun />
                    {t("Current brightness", "روشنایی فعلی")}
                  </b>
                  {bright && (
                    <code>
                      {d.brightness} / {d.max}
                    </code>
                  )}
                </header>
                {bright ? (
                  <>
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
                    <button
                      className="link"
                      onClick={() => {
                        navigate(1);
                        requestAnimationFrame(() =>
                          document
                            .querySelector<HTMLInputElement>(
                              ".brightness input",
                            )
                            ?.focus(),
                        );
                      }}
                    >
                      {t("Adjust brightness", "تنظیم روشنایی")}
                      <ChevronRight />
                    </button>
                  </>
                ) : (
                  unavailable
                )}
              </section>
              <section className="quick">
                <header>
                  <b>
                    <Layers />
                    {t("Recent profiles", "پروفایل‌های اخیر")}
                  </b>
                  <button
                    className="link"
                    title={pages[2]}
                    onClick={() => navigate(2)}
                  >
                    {t("View all", "نمایش همه")}
                    <ChevronRight />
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
                        "Keep your favorite colors and brightness together.",
                        "رنگ و روشنایی دلخواه را با هم ذخیره کنید.",
                      )}
                    </p>
                    <button
                      className="link"
                      onClick={() => {
                        edit(null);
                        navigate(1);
                      }}
                    >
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
            <Studio
              color={color}
              level={level}
              modes={d.modes}
              change={paint}
              t={t}
              title={editing}
            />
            <div className="grid">
              {rgb && automatic(color.mode) ? (
                <section className="cycleColors">
                  <b>{t("Automatic colors", "رنگ‌های خودکار")}</b>
                  <div className="spectrum" aria-hidden />
                  <p>
                    {t(
                      "All keys cycle through the spectrum together. Switch to Static or Breathing to choose a single color.",
                      "همه کلیدها هم‌زمان تغییر رنگ می‌دهند. برای انتخاب یک رنگ، حالت ثابت یا تنفس را انتخاب کنید.",
                    )}
                  </p>
                </section>
              ) : rgb ? (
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
                {slider}{" "}
                {bright && rgb && (
                  <button
                    className="link brightnessOnly"
                    disabled={disabled}
                    onClick={() =>
                      apply({ color: null, brightness, behavior: null })
                    }
                  >
                    {t("Brightness only", "فقط روشنایی")}
                  </button>
                )}
                {rgb && (
                  <>
                    <h3>
                      {color.mode === 0
                        ? t("Steady light", "نور ثابت")
                        : color.mode === 10
                          ? t("Flashing light · Normal", "نور چشمک‌زن · عادی")
                          : t("Animation speed", "سرعت پویانمایی")}
                    </h3>
                    <small>
                      {color.mode === 0
                        ? t(
                            "One color across the keyboard. Apply Static to stop an animation.",
                            "یک رنگ برای همه کلیدها. برای توقف پویانمایی حالت ثابت را اعمال کنید.",
                          )
                        : color.mode === 10
                          ? t(
                              "Flashes on and off. No animated preview. Apply Static to stop.",
                              "نور چشمک می‌زند. نمایش متحرک ندارد. برای توقف حالت ثابت را اعمال کنید.",
                            )
                          : t(
                              "Preview timing is approximate. Apply starts the keyboard animation.",
                              "زمان نمایش تقریبی است. با اعمال، پویانمایی روی صفحه‌کلید آغاز می‌شود.",
                            )}
                    </small>
                    {(color.mode === 1 || color.mode === 2) && (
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
                    )}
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
              {rgb && color.mode === 0 && (
                <button
                  className="secondary"
                  disabled={disabled}
                  onClick={() => ask("firmware")}
                >
                  {t("Save to BIOS", "ذخیره در بایوس")}
                </button>
              )}
              <button
                disabled={!supported || busy}
                onClick={() => ask("profile")}
              >
                <Save />
                {editing
                  ? t("Update profile", "به‌روزرسانی پروفایل")
                  : t("Save profile", "ذخیره پروفایل")}
              </button>
              {applyButton}
            </div>
          </>
        )}
        {page === 2 && (
          <Profiles
            modes={d.modes}
            {...{ c, t, save, task, load, apply, disabled, busy }}
            starter={
              rgb && bright && d.max === 3
                ? (rgb, level) => {
                    paint({ ...initial, rgb });
                    dim(level);
                    flags(null);
                    edit(null);
                    navigate(1);
                  }
                : undefined
            }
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
                    {states.map((x, i) => (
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
                    disabled={
                      busy || (k === "minimized" && (!c.login || !c.tray))
                    }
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
              <dl className="facts">
                {[
                  [t("Device", "دستگاه"), model || "—"],
                  [
                    t("Keyboard interface", "رابط صفحه‌کلید"),
                    availability(d.led),
                  ],
                  [
                    t("Brightness", "روشنایی"),
                    bright ? d.brightness + " / " + d.max : "—",
                  ],
                  [
                    t("RGB modes", "حالت‌های نور"),
                    d.modes.length ? d.modes.join(", ") : "—",
                  ],
                  [
                    t("Behavior controls", "کنترل رفتار"),
                    availability(d.behavior),
                  ],
                  [
                    t("System tray", "سینی سیستم"),
                    s.tray ? t("Active", "فعال") : t("Inactive", "غیرفعال"),
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd dir="auto">{value}</dd>
                  </div>
                ))}
              </dl>
              <p>
                {problem ||
                  t(
                    "Members of tuf-rgb-lighting can change temporary color and brightness without a password on the active local desktop. BIOS and behavior changes require administrator approval.",
                    "اعضای گروه tuf-rgb-lighting در نشست محلی فعال برای رنگ موقت و روشنایی به گذرواژه نیاز ندارند. ذخیره در بایوس و تغییر رفتار نیاز به تأیید مدیر دارد.",
                  )}
              </p>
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
                  : request?.color?.mode === 10
                    ? t("Start flashing lights?", "نور چشمک‌زن فعال شود؟")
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
              <>
                {dialog === "behavior" && request?.color?.mode === 10 && (
                  <p>
                    {t(
                      "The whole keyboard will flash repeatedly. Avoid this effect if sensitive to flashing lights. Apply Static to stop it.",
                      "همه کلیدها چشمک می‌زنند. اگر به نور چشمک‌زن حساسیت دارید، لغو کنید. برای توقف حالت ثابت را اعمال کنید.",
                    )}
                  </p>
                )}
                {(dialog === "firmware" || request?.behavior) && (
                  <p>
                    {dialog === "firmware"
                      ? hex(color.rgb) +
                        t(
                          " will be sent to firmware and may survive reboot. Brightness, behavior and login settings are separate.",
                          " در میان‌افزار ذخیره می‌شود و ممکن است ماندگار باشد. مستقل از ورود و روشنایی است.",
                        )
                      : t(
                          "These settings may persist. Review each one before applying.",
                          "این موارد ممکن است ماندگار باشند. پیش از اعمال بررسی کنید.",
                        )}
                  </p>
                )}
              </>
            )}
            {dialog === "behavior" && request?.behavior && (
              <dl className="facts">
                {request?.behavior?.map((v, i) => (
                  <div key={i}>
                    <dt>{states[i]}</dt>
                    <dd>{v ? t("On", "روشن") : t("Off", "خاموش")}</dd>
                  </div>
                ))}
              </dl>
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
