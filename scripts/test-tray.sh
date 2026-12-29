#!/usr/bin/env bash
# Keep this test off the user's display, session bus and login configuration.
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf -- "$tmp"' EXIT
cat >"$tmp/session.conf" <<'XML'
<busconfig>
  <type>session</type>
  <listen>unix:tmpdir=/tmp</listen>
  <policy context="default">
    <allow send_destination="*"/>
    <allow receive_sender="*"/>
    <allow own="*"/>
  </policy>
</busconfig>
XML
export HOME=$tmp XDG_CONFIG_HOME=$tmp/config XDG_CACHE_HOME=$tmp/cache XDG_DATA_HOME=$tmp/data
export TUF_ISOLATED_TRAY_TEST=1 WEBKIT_DISABLE_DMABUF_RENDERER=1 NO_AT_BRIDGE=1 GDK_BACKEND=x11
dbus-run-session --config-file="$tmp/session.conf" -- xvfb-run -a -s '-screen 0 1080x735x24' \
  python3 "$(dirname "$0")/../tests/tray.py" "${1:-src-tauri/target/release/tuf-rgb-controller}"
