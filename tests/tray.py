"""Run via scripts/test-tray.sh. No physical lighting operations."""
import os
import subprocess
import sys
import time
from pathlib import Path

import dbus
import dbus.mainloop.glib
import dbus.service
from gi.repository import GLib
from Xlib import X, display, protocol

if os.getenv("TUF_ISOLATED_TRAY_TEST") != "1":
    sys.exit("Run scripts/test-tray.sh to create an isolated desktop")

WATCH = "org.kde.StatusNotifierWatcher"
APP = sys.argv[1]
dbus.mainloop.glib.DBusGMainLoop(set_as_default=True)
bus = dbus.SessionBus()
screen = display.Display()


class Watcher(dbus.service.Object):
    @dbus.service.method(WATCH, in_signature="s", out_signature="", sender_keyword="sender")
    def RegisterStatusNotifierItem(self, item, sender=None):
        self.sender = sender
        self.item = item

    def select(self, prefix):
        item = bus.get_object(self.sender, self.item)
        props = dbus.Interface(item, "org.freedesktop.DBus.Properties")
        path = props.Get("org.kde.StatusNotifierItem", "Menu")
        menu = dbus.Interface(bus.get_object(self.sender, path), "com.canonical.dbusmenu")
        _, layout = menu.GetLayout(0, -1, [])
        for item_id, attrs, _ in layout[2]:
            if attrs.get("label", "").startswith(prefix):
                menu.Event(item_id, "clicked", dbus.Int32(0, variant_level=1), 0)
                return
        raise AssertionError(prefix)


def settle(seconds):
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        GLib.MainContext.default().iteration(False)
        time.sleep(0.025)


def windows():
    return [
        w for w in screen.screen().root.query_tree().children
        if w.get_wm_name() == "ASUS TUF RGB Controller"
        and w.get_attributes().map_state == X.IsViewable
    ]


def close():
    window, = windows()
    window.send_event(protocol.event.ClientMessage(
        window=window, client_type=screen.intern_atom("WM_PROTOCOLS"),
        data=(32, [screen.intern_atom("WM_DELETE_WINDOW"), X.CurrentTime, 0, 0, 0])
    ))
    screen.flush()


def measure(app, label, visible):
    assert app.poll() is None
    assert len(windows()) == int(visible)
    children = Path(f"/proc/{app.pid}/task/{app.pid}/children").read_text().split()
    total = swapped = 0
    names = []
    for pid in [app.pid, *children]:
        path = Path(f"/proc/{pid}")
        names.append((path / "comm").read_text().strip())
        lines = (path / "smaps_rollup").read_text().splitlines()
        total += int(next(line.split()[1] for line in lines if line.startswith("Pss:")))
        swapped += int(next(line.split()[1] for line in lines if line.startswith("SwapPss:")))
    print(f"{label}: {total / 1024:.1f} MiB PSS, "
          f"{swapped / 1024:.1f} MiB SwapPSS, {names}", flush=True)
    assert any(n.startswith("WebKitWeb") for n in names) == visible


def exercise(app, watcher):
    settle(8)
    measure(app, "tray login", False)
    subprocess.run([APP], check=True, timeout=10)
    settle(8)
    measure(app, "visible", True)
    if os.getenv("TUF_BENCH_OPEN") == "1":
        # These tray items navigate to Profiles and Overview. Neither writes.
        for _ in range(10):
            for prefix in ("Apply", "Show"):
                watcher.select(prefix)
                settle(0.35)
        settle(5)
        measure(app, "after 20 page changes", True)
        settle(20)
        measure(app, "settled after navigation", True)
    for action in ["Apply", "Show"]:
        close()
        settle(12)
        measure(app, "closed to tray", False)
        watcher.select(action)
        settle(4)
        measure(app, "reopened", True)
    watcher.select("Quit")
    assert app.wait(timeout=5) == 0


def launch(watcher=None):
    app = subprocess.Popen([APP, "--login"])
    try:
        if watcher:
            exercise(app, watcher)
        else:
            settle(5)
            measure(app, "no watcher", True)
            close()
            assert app.wait(timeout=5) == 0
    finally:
        if app.poll() is None:
            app.terminate()
            app.wait(timeout=5)


launch()
name = dbus.service.BusName(WATCH, bus)
launch(Watcher(bus, "/StatusNotifierWatcher"))
