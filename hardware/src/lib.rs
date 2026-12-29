use serde::{Deserialize, Serialize};
use std::{fs, path::Path};
const LED: &str = "class/leds/asus::kbd_backlight";
const FX: &str = "ASUS TUF Gaming F15 FX506HC_FX506HC";
pub type Result<T> = std::result::Result<T, String>;

#[derive(Debug, Serialize)]
pub struct Device {
    pub model: String,
    pub led: bool,
    pub modes: &'static [u8],
    pub behavior: bool,
    pub brightness: Option<u8>,
    pub max: Option<u8>,
}
fn read(root: &Path, name: &str) -> String {
    fs::read_to_string(root.join(name))
        .unwrap_or_default()
        .trim()
        .into()
}
fn discover(sys: &Path) -> Device {
    let model = read(sys, "class/dmi/id/product_name");
    let known = model == FX && read(sys, "class/dmi/id/sys_vendor") == "ASUSTeK COMPUTER INC.";
    let dir = sys.join(LED);
    let available = |name: &str, index: &str| {
        known && dir.join(name).is_file() && read(&dir, &format!("{name}_index")) == index
    };
    let max = read(&dir, "max_brightness")
        .parse()
        .ok()
        .filter(|v: &u8| known && *v > 0);
    let brightness = read(&dir, "brightness")
        .parse()
        .ok()
        .filter(|v| Some(*v) <= max);
    Device {
        model,
        led: dir.is_dir(),
        modes: if available("kbd_rgb_mode", "cmd mode red green blue speed") {
            &[0]
        } else {
            &[]
        },
        behavior: available("kbd_rgb_state", "cmd boot awake sleep keyboard"),
        brightness,
        max,
    }
}
pub fn detect() -> Device {
    discover(Path::new("/sys"))
}

#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Color {
    pub rgb: [u8; 3],
    pub mode: u8,
    pub speed: u8,
}
impl Color {
    pub fn validate(&self) -> Result<()> {
        if self.mode != 0 || self.speed > 2 {
            return Err("Unsupported mode or speed".into());
        }
        Ok(())
    }
    fn encode(&self, d: &Device, save: bool) -> Result<String> {
        self.validate()?;
        if !d.modes.contains(&self.mode) {
            return Err("RGB control unavailable".into());
        }
        let [r, g, b] = self.rgb;
        Ok(format!(
            "{} {} {r} {g} {b} {}",
            save as u8, self.mode, self.speed
        ))
    }
}
#[derive(Clone, Debug, Deserialize, Serialize)]
#[serde(deny_unknown_fields)]
pub struct Lighting {
    pub color: Option<Color>,
    pub brightness: Option<u8>,
    pub behavior: Option<[bool; 4]>,
}
impl Lighting {
    pub fn validate(&self) -> Result<()> {
        if let Some(c) = &self.color {
            c.validate()?
        }
        if self.brightness.is_none() && self.behavior.is_none() && self.color.is_none() {
            return Err("Empty lighting request".into());
        }
        Ok(())
    }
}
#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Operation {
    Apply(Lighting),
    Firmware(Color),
}
impl Operation {
    // Positive allowlist shared by the desktop and the dedicated helper.
    // Unknown operations always require the administrator route.
    pub fn is_temporary(&self) -> bool {
        matches!(self, Self::Apply(Lighting { behavior: None, .. }))
    }

    fn commands(&self, d: &Device) -> Result<Vec<(&'static str, String)>> {
        let mut out = vec![];
        match self {
            Self::Firmware(c) => out.push(("kbd_rgb_mode", c.encode(d, true)?)),
            Self::Apply(l) => {
                l.validate()?;
                if let Some(c) = &l.color {
                    out.push(("kbd_rgb_mode", c.encode(d, false)?))
                }
                if let Some(b) = l.brightness {
                    if d.brightness.is_none() || Some(b) > d.max {
                        return Err("Brightness outside device range".into());
                    }
                    out.push(("brightness", b.to_string()))
                }
                if let Some(flags) = l.behavior {
                    if !d.behavior {
                        return Err("Behavior unavailable".into());
                    }
                    let [boot, awake, sleep, keyboard] = flags.map(u8::from);
                    out.push((
                        "kbd_rgb_state",
                        format!("0 {boot} {awake} {sleep} {keyboard}"),
                    ))
                }
            }
        }
        Ok(out)
    }
}
fn decode(request: &str) -> Result<Operation> {
    if request.len() > 512 {
        return Err("Request too large".into());
    }
    serde_json::from_str(request).map_err(|_| "Invalid operation or values".into())
}

fn run(sys: &Path, request: &str) -> Result<()> {
    write(sys, decode(request)?)
}

fn temporary(sys: &Path, request: &str) -> Result<()> {
    let op = decode(request)?;
    if !op.is_temporary() {
        return Err("Only temporary color and brightness are allowed".into());
    }
    write(sys, op)
}

fn write(sys: &Path, op: Operation) -> Result<()> {
    let commands = op.commands(&discover(sys))?;
    for (name, value) in commands {
        use std::io::Write;
        fs::OpenOptions::new()
            .write(true)
            .open(sys.join(LED).join(name))
            .and_then(|mut f| f.write_all(value.as_bytes()))
            .map_err(|e| format!("{name}: {e}. Earlier changes may have applied."))?;
    }
    Ok(())
}
pub fn execute_temporary(request: &str) -> Result<()> {
    temporary(Path::new("/sys"), request)
}

pub fn execute(request: &str) -> Result<()> {
    run(Path::new("/sys"), request)
}

#[cfg(test)]
mod tests {
    use super::*;
    fn fixture() -> tempfile::TempDir {
        let tmp = tempfile::tempdir().unwrap();
        let d = tmp.path().join("class/dmi/id");
        fs::create_dir_all(&d).unwrap();
        fs::write(d.join("product_name"), FX).unwrap();
        fs::write(d.join("sys_vendor"), "ASUSTeK COMPUTER INC.").unwrap();
        let led = tmp.path().join(LED);
        fs::create_dir_all(&led).unwrap();
        for (k, v) in [
            ("brightness", "2\n"),
            ("max_brightness", "3"),
            ("kbd_rgb_mode", ""),
            ("kbd_rgb_mode_index", "cmd mode red green blue speed"),
            ("kbd_rgb_state", ""),
            ("kbd_rgb_state_index", "cmd boot awake sleep keyboard"),
        ] {
            fs::write(led.join(k), v).unwrap()
        }
        tmp
    }
    fn color() -> Color {
        Color {
            rgb: [0, 180, 255],
            mode: 0,
            speed: 1,
        }
    }
    #[test]
    fn detection() {
        let t = fixture();
        let s = t.path();
        let d = discover(s);
        assert_eq!(d.brightness, Some(2));
        assert!(d.behavior);
        assert_eq!(color().encode(&d, false).unwrap(), "0 0 0 180 255 1");
        assert_eq!(color().encode(&d, true).unwrap(), "1 0 0 180 255 1");
        fs::write(s.join(LED).join("kbd_rgb_mode_index"), "wrong").unwrap();
        assert!(discover(s).modes.is_empty());
        fs::write(s.join("class/dmi/id/product_name"), "other").unwrap();
        assert!(!discover(s).behavior);
        assert!(discover(s).max.is_none());
    }
    #[test]
    fn invalid_inputs() {
        assert!(serde_json::from_str::<Color>(r#"{"rgb":[256,0,0],"mode":0,"speed":0}"#).is_err());
        for m in [1, 9, 10, 12, 255] {
            assert!(Color { mode: m, ..color() }.validate().is_err())
        }
        assert!(Color {
            speed: 3,
            ..color()
        }
        .validate()
        .is_err());
        let t = fixture();
        let d = discover(t.path());
        assert!(Operation::Apply(Lighting {
            color: None,
            brightness: Some(4),
            behavior: None
        })
        .commands(&d)
        .is_err());
    }

    #[test]
    fn helper() {
        let tmp = fixture();
        let root = tmp.path();
        for bad in [
            r#"{"path":"/tmp"}"#,
            r#"{"apply":{"brightness":1,"path":"/tmp"}}"#,
            r#"{"apply":{"brightness":4,"color":{"rgb":[1,2,3],"mode":0,"speed":1}}}"#,
        ] {
            assert!(run(root, bad).is_err())
        }
        let led = root.join(LED);
        assert_eq!(read(&led, "kbd_rgb_mode"), "");
        run(
            root,
            r#"{"apply":{"brightness":0,"behavior":[true,false,false,true]}}"#,
        )
        .unwrap();
        assert_eq!(read(&led, "brightness"), "0");
        assert_eq!(read(&led, "kbd_rgb_state"), "0 1 0 0 1");
        fs::remove_file(led.join("brightness")).unwrap();
        assert!(run(root, r#"{"apply":{"brightness":0}}"#).is_err());
    }

    #[test]
    fn temporary_only_allows_validated_volatile_changes() {
        let tmp = fixture();
        let sys = tmp.path();
        let led = sys.join(LED);
        for bad in [
            r#"{"firmware":{"rgb":[1,2,3],"mode":0,"speed":1}}"#,
            r#"{"apply":{"brightness":1,"behavior":[true,false,false,true]}}"#,
            r#"{"apply":{"brightness":1,"color":{"rgb":[1,2,3],"mode":9,"speed":1}}}"#,
            r#"{"apply":{"brightness":4}}"#,
            r#"{"apply":{"brightness":1,"cmd":1}}"#,
            r#"{"apply":{"brightness":1,"path":"/tmp"}}"#,
            r#"{"apply":{}}"#,
        ] {
            assert!(temporary(sys, bad).is_err());
        }
        assert_eq!(read(&led, "brightness"), "2");
        assert_eq!(read(&led, "kbd_rgb_mode"), "");
        assert_eq!(read(&led, "kbd_rgb_state"), "");
        temporary(sys,r#"{"apply":{"color":{"rgb":[0,180,255],"mode":0,"speed":1},"brightness":1,"behavior":null}}"#).unwrap();
        assert_eq!(read(&led, "kbd_rgb_mode"), "0 0 0 180 255 1");
        assert_eq!(read(&led, "brightness"), "1");
        temporary(sys, r#"{"apply":{"brightness":0}}"#).unwrap();
        assert_eq!(read(&led, "brightness"), "0");
        assert_eq!(read(&led, "kbd_rgb_state"), "");
    }
}
