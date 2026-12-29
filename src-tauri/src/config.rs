use serde::{Deserialize, Serialize};
use std::{collections::HashSet, fs, path::Path};
use tuf_hardware::{Lighting, Result};

#[derive(Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Profile {
    pub name: String,
    pub lighting: Lighting,
}
#[derive(Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct Config {
    version: u8,
    revision: u32,
    pub profiles: Vec<Profile>,
    recent: Vec<[u8; 3]>,
    pub login: bool,
    pub minimized: bool,
    pub tray: bool,
    fa: bool,
}
impl Default for Config {
    fn default() -> Self {
        Self {
            version: 1,
            revision: 0,
            profiles: vec![],
            recent: vec![],
            login: true,
            minimized: true,
            tray: true,
            fa: false,
        }
    }
}
impl Config {
    fn validate(&self) -> Result<()> {
        if self.version != 1 || self.profiles.len() > 100 || self.recent.len() > 8 {
            return Err("Invalid configuration version or size".into());
        }
        let mut names = HashSet::new();
        for p in &self.profiles {
            let n = &p.name;
            if n.trim() != n
                || n.is_empty()
                || n.chars().count() > 40
                || n.chars().any(char::is_control)
                || !names.insert(n.to_lowercase())
            {
                return Err("Use unique profile names of 1–40 characters".into());
            }
            p.lighting.validate()?;
            if p.lighting.brightness.is_some_and(|b| b > 3) {
                return Err("Invalid FX506HC brightness".into());
            }
        }
        Ok(())
    }
    pub fn read(path: &Path) -> Result<Self> {
        let bytes = match fs::read(path) {
            Ok(b) => b,
            Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(Self::default()),
            Err(e) => return Err(e.to_string()),
        };
        let c: Self = serde_json::from_slice(&bytes)
            .map_err(|e| format!("Invalid settings at {}: {e}", path.display()))?;
        c.validate()?;
        Ok(c)
    }
    pub fn store(&mut self, path: &Path) -> Result<()> {
        use std::io::Write;
        self.validate()?;
        if Self::read(path)?.revision != self.revision {
            return Err("Settings changed. Refresh first.".into());
        }
        self.revision = self.revision.checked_add(1).ok_or("Revision overflow")?;
        let tmp = path.with_extension("tmp");
        let write = || -> std::io::Result<()> {
            fs::create_dir_all(path.parent().unwrap())?;
            let mut f = fs::File::create(&tmp)?;
            f.write_all(&serde_json::to_vec_pretty(self)?)?;
            f.sync_all()?;
            fs::rename(tmp, path)
        };
        write().map_err(|e| e.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn animation_profiles_round_trip_without_enabling_unknown_modes() {
        let mut c = Config::default();
        for mode in [1, 2, 10, 3] {
            c.profiles.push(Profile {
                name: format!("Effect {mode}"),
                lighting: Lighting {
                    color: Some(tuf_hardware::Color {
                        mode,
                        speed: 1,
                        rgb: [0, 180, 255],
                    }),
                    brightness: Some(2),
                    behavior: None,
                },
            });
            let encoded = serde_json::to_string(&c).unwrap();
            let copy: Config = serde_json::from_str(&encoded).unwrap();
            assert_eq!(copy.validate().is_ok(), mode != 3);
            assert_eq!(serde_json::to_string(&copy).unwrap(), encoded);
        }
    }

    #[test]
    fn profile_contract() {
        let mut c = Config::default();
        let envelope: serde_json::Value =
            serde_json::from_str(include_str!("../../tests/profile.json")).unwrap();
        assert_eq!(envelope["version"], 1);
        let p: Profile = serde_json::from_value(envelope["profile"].clone()).unwrap();
        assert_eq!(serde_json::to_value(&p).unwrap(), envelope["profile"]);
        c.profiles.push(p.clone());
        let mut copy: Config = serde_json::from_str(&serde_json::to_string(&c).unwrap()).unwrap();
        assert!(copy.validate().is_ok());
        copy.profiles.push(p);
        assert!(copy.validate().is_err());
        c.version = 9;
        assert!(c.validate().is_err())
    }
}
