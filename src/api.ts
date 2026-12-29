import { invoke } from "@tauri-apps/api/core";
export type RGB = [number, number, number];
export type Color = { rgb: RGB; mode: number; speed: number };
export type Flags = [boolean, boolean, boolean, boolean];
export type Lighting = {
  color: Color | null;
  brightness: number | null;
  behavior: Flags | null;
};
export type Profile = { name: string; lighting: Lighting };
export type Config = {
  version: 1;
  revision: number;
  profiles: Profile[];
  recent: RGB[];
  login: boolean;
  minimized: boolean;
  tray: boolean;
  fa: boolean;
};
export type Device = {
  model: string;
  led: boolean;
  modes: number[];
  behavior: boolean;
  brightness: number | null;
  max: number | null;
};
export type Draft = {
  page: number;
  color: Color;
  brightness: number | null;
  behavior: Flags | null;
  editing: string | null;
};
export type Snapshot = {
  resume?: { draft: Draft | null; destination: number | null };
  device: Device;
  problem: string | null;
  config: Config;
  tray: boolean;
  version: string;
};
export const api = {
  park: (draft: Draft) => invoke<void>("park", { draft }),
  read: () => invoke<Snapshot>("snapshot"),
  apply: (lighting: Lighting) => invoke<void>("apply", { lighting }),
  firmware: (color: Color) => invoke<void>("firmware", { color }),
  save: (config: Config) => invoke<Config>("save", { config }),
};
export const initial: Color = { rgb: [0, 180, 255], mode: 0, speed: 1 };
export function hex(rgb: RGB) {
  return (
    "#" +
    rgb
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("")
      .toUpperCase()
  );
}
export function parse(s: string): RGB | null {
  if (!/^#?[\da-f]{6}$/i.test(s)) return null;
  const v = parseInt(s.replace("#", ""), 16);
  return [v >> 16, (v >> 8) & 255, v & 255];
}
