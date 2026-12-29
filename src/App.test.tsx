// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import App from "./App";
import { api, hex, parse, type Snapshot } from "./api";
let state: Snapshot;
const click = (text: string) =>
  fireEvent.click(screen.getByRole("button", { name: text }));
async function start() {
  render(<App />);
  await screen.findByRole("heading", { name: "Overview" });
}
beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  state = {
    version: "0.1.2",
    tray: false,
    problem: null,
    device: {
      model: "FX506HC",
      led: true,
      modes: [0, 1, 2, 10],
      brightness: 2,
      max: 3,
      behavior: true,
    },
    config: {
      version: 1,
      revision: 0,
      profiles: [],
      recent: [],
      login: true,
      tray: true,
      minimized: true,
      fa: false,
    },
  };
  vi.spyOn(api, "read").mockImplementation(async () => state);
  vi.spyOn(api, "save").mockImplementation(async (c) => (state.config = c));
  vi.spyOn(api, "apply").mockResolvedValue();
  vi.spyOn(api, "firmware").mockResolvedValue();
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});
it("round trips RGB and rejects malformed HEX", () => {
  expect(parse("12zz99")).toBeNull();
  expect(hex(parse("00b4fF")!)).toBe("#00B4FF");
});
it("keeps color, speed and brightness in the draft until Apply", async () => {
  await start();
  click("Lighting");
  const input = screen.getByLabelText("HEX");
  fireEvent.change(input, { target: { value: "xyz" } });
  expect(input.getAttribute("aria-invalid")).toBe("true");
  fireEvent.change(input, { target: { value: "#ABCDEF" } });
  fireEvent.blur(input);
  fireEvent.change(screen.getByLabelText("R"), { target: { value: "5" } });
  click("Breathing");
  click("Fast");
  click("Low");
  expect(api.apply).not.toHaveBeenCalled();
  click("Apply");
  await screen.findByText("Applied to keyboard");
  expect(api.apply).toHaveBeenCalledWith({
    color: { rgb: [5, 205, 239], speed: 2, mode: 1 },
    brightness: 1,
    behavior: null,
  });
  expect(api.firmware).not.toHaveBeenCalled();
});
it("requires a separate firmware confirmation", async () => {
  await start();
  click("Lighting");
  click("Save to BIOS");
  click("Cancel");
  expect(api.firmware).not.toHaveBeenCalled();
  click("Save to BIOS");
  click("Confirm");
  await screen.findByText("RGB save request accepted");
  expect(api.firmware).toHaveBeenCalledOnce();
});
it("supports profile creation, duplication and confirmed deletion", async () => {
  await start();
  click("Lighting");
  click("Save profile");
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: "Daily" },
  });
  click("Confirm");
  await screen.findByText("Daily");
  fireEvent.click(screen.getByTitle("Duplicate"));
  await screen.findByText("Daily (2)");
  fireEvent.click(screen.getAllByTitle("Delete")[0]);
  fireEvent.click(screen.getByText("Delete"));
  await waitFor(() => expect(state.config.profiles).toHaveLength(1));
});
it("hides unsupported controls", async () => {
  Object.assign(state.device, { modes: [], brightness: null, behavior: false });
  await start();
  expect(screen.getByText("Unsupported")).toBeDefined();
  click("Lighting");
  expect(screen.queryByLabelText("HEX")).toBeNull();
  expect(screen.queryByRole("slider")).toBeNull();
});
it("reports authorization failures", async () => {
  vi.mocked(api.apply).mockRejectedValue("Permission denied");
  await start();
  click("Lighting");
  click("Apply");
  await screen.findByText("Permission denied");
  expect(api.save).not.toHaveBeenCalled();
});
it("changes login preferences without touching the keyboard", async () => {
  await start();
  click("Settings");
  fireEvent.click(screen.getByLabelText("Launch at login"));
  await waitFor(() => expect(state.config.login).toBe(false));
  expect(api.apply).not.toHaveBeenCalled();
});
it("requires opt-in and confirmation for behavior", async () => {
  await start();
  click("Hardware behavior");
  fireEvent.click(screen.getByLabelText("Include behavior in lighting draft"));
  click("Apply behavior only");
  expect(api.apply).not.toHaveBeenCalled();
  click("Confirm");
  await screen.findByText("Applied to keyboard");
  expect(api.apply).toHaveBeenCalledWith({
    color: null,
    brightness: null,
    behavior: [true, true, false, true],
  });
});
it("imports the shared Rust profile and preserves the apply payload", async () => {
  const { default: envelope } = await import("../tests/profile.json");
  await start();
  fireEvent.click(screen.getByTitle("Profiles"));
  click("Import JSON");
  fireEvent.change(screen.getByLabelText("Profile JSON"), {
    target: { value: JSON.stringify(envelope) },
  });
  click("Import");
  await screen.findByText("Night");
  click("Apply");
  await screen.findByText("Applied to keyboard");
  expect(api.apply).toHaveBeenCalledWith(envelope.profile.lighting);
});
it("can adjust brightness without sending RGB", async () => {
  await start();
  click("Lighting");
  click("Off");
  click("Brightness only");
  await screen.findByText("Applied to keyboard");
  expect(api.apply).toHaveBeenCalledWith({
    color: null,
    brightness: 0,
    behavior: null,
  });
});
it("carries a preview color into Lighting without writing it", async () => {
  await start();
  click("#FF515D");
  click("Edit lighting");
  expect((screen.getByLabelText("HEX") as HTMLInputElement).value).toBe(
    "#FF515D",
  );
  expect(api.apply).not.toHaveBeenCalled();
});
it("starts a profile as an unsaved draft", async () => {
  await start();
  click("Profiles");
  fireEvent.click(screen.getByText("Night"));
  expect((screen.getByRole("slider") as HTMLInputElement).value).toBe("1");
  expect(api.save).not.toHaveBeenCalled();
  expect(api.apply).not.toHaveBeenCalled();
});
it("unloads the editor with its draft and restores it without applying", async () => {
  state.tray = true;
  const park = vi.spyOn(api, "park").mockResolvedValue();
  await start();
  click("#FF515D");
  click("Lighting");
  click("Low");
  click("Minimize to tray");
  expect(park).toHaveBeenCalledOnce();
  const draft = park.mock.calls[0][0];
  expect(draft.page).toBe(1);
  cleanup();
  state.resume = { draft, destination: null };
  render(<App />);
  await screen.findByRole("heading", { name: "Lighting" });
  expect((screen.getByLabelText("HEX") as HTMLInputElement).value).toBe(
    "#FF515D",
  );
  expect((screen.getByRole("slider") as HTMLInputElement).value).toBe("1");
  expect(api.apply).not.toHaveBeenCalled();
  expect(api.save).not.toHaveBeenCalled();
});
it("does not unload an open confirmation or offer tray controls without a tray", async () => {
  const park = vi.spyOn(api, "park").mockResolvedValue();
  await start();
  expect(screen.queryByTitle("Minimize to tray")).toBeNull();
  cleanup();
  state.tray = true;
  await start();
  click("Lighting");
  click("Save to BIOS");
  window.dispatchEvent(new Event("park"));
  expect(park).not.toHaveBeenCalled();
  expect(api.firmware).not.toHaveBeenCalled();
});
it("respects the selected tray destination on a cold open", async () => {
  state.tray = true;
  state.resume = { draft: null, destination: 2 };
  render(<App />);
  await screen.findByRole("heading", { name: "Profiles" });
  expect(api.apply).not.toHaveBeenCalled();
});
it("limits the editor to advertised modes and keeps static free of speed controls", async () => {
  state.device.modes = [0, 1, 3];
  await start();
  click("Lighting");
  expect(screen.queryByText("Fast")).toBeNull();
  for (const effect of ["Color cycle", "Flash", "Wave"])
    expect(screen.queryByText(effect)).toBeNull();
  click("Breathing");
  expect(screen.queryByText("Save to BIOS")).toBeNull();
  click("Static");
  expect(screen.getByText("Save to BIOS")).toBeTruthy();
  expect(api.apply).not.toHaveBeenCalled();
});
it("plays and ends a local cycle preview and sends only one temporary request", async () => {
  await start();
  click("Lighting");
  click("Color cycle");
  const board = document.querySelector(".board")!;
  expect(board.getAttribute("data-motion")).toBe("2");
  expect(screen.queryByLabelText("HEX")).toBeNull();
  click("Stop preview");
  expect(board.getAttribute("data-motion")).toBe("0");
  click("Play preview");
  // React uses the WebKit event when jsdom lacks AnimationEvent.
  const end =
    "AnimationEvent" in window ? "animationend" : "webkitAnimationEnd";
  fireEvent(board, new Event(end, { bubbles: true }));
  await waitFor(() => expect(board.getAttribute("data-motion")).toBe("0"));
  click("Slow");
  expect(api.apply).not.toHaveBeenCalled();
  click("Apply");
  await screen.findByText("Applied to keyboard");
  expect(api.apply).toHaveBeenCalledOnce();
  expect(api.apply).toHaveBeenCalledWith(
    expect.objectContaining({
      color: expect.objectContaining({ mode: 2, speed: 0 }),
    }),
  );
  expect(api.save).not.toHaveBeenCalled();
  expect(api.firmware).not.toHaveBeenCalled();
});
it("never plays flash on screen and requires confirmation even for saved profiles", async () => {
  await start();
  click("Lighting");
  click("Breathing");
  click("Fast");
  click("Flash");
  expect(document.querySelector(".board")!.getAttribute("data-motion")).toBe(
    "0",
  );
  expect(screen.queryByText("Fast")).toBeNull();
  click("Apply");
  await screen.findByText("Start flashing lights?");
  click("Cancel");
  expect(api.apply).not.toHaveBeenCalled();
  click("Save profile");
  fireEvent.change(screen.getByLabelText("Name"), {
    target: { value: "Alert" },
  });
  click("Confirm");
  await screen.findByText("Alert");
  expect(state.config.profiles[0].lighting.color).toEqual({
    mode: 10,
    speed: 1,
    rgb: [0, 180, 255],
  });
  click("Apply");
  await screen.findByText("Start flashing lights?");
  expect(api.apply).not.toHaveBeenCalled();
  click("Confirm");
  await screen.findByText("Applied to keyboard");
  expect(api.apply).toHaveBeenCalledOnce();
  expect(api.firmware).not.toHaveBeenCalled();
});
