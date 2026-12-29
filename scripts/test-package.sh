#!/usr/bin/env bash
# Exercise unpack and removal only against a fresh unprivileged private dpkg database.
set -euo pipefail
root=$(mktemp -d)
trap 'rm -rf -- "$root"' EXIT
mkdir -p "$root/var/lib/dpkg"/{updates,info}
touch "$root/var/lib/dpkg/status"
dpkg --log="$root/dpkg.log" --root="$root" --force-not-root --unpack release/asus-tuf-rgb-controller_amd64.deb
test -x "$root/usr/bin/tuf-rgb-controller"
test -x "$root/usr/libexec/tuf-lighting"
test -f "$root/usr/share/polkit-1/rules.d/49-tuf-rgb.rules"
POLICY_ROOT="$root" node --test tests/check-policy.mjs
test -x "$root/usr/libexec/tuf-hardware"
test -f "$root/usr/share/polkit-1/actions/io.github.azcpcf.tufrgb.policy"
test -f "$root/usr/share/applications/ASUS TUF RGB Controller.desktop"
dpkg --log="$root/dpkg.log" --root="$root" --force-not-root --remove asus-tuf-rgb-controller
test ! -e "$root/usr/libexec/tuf-lighting"
test ! -e "$root/usr/share/polkit-1/rules.d/49-tuf-rgb.rules"
test ! -e "$root/usr/libexec/tuf-hardware"
test ! -e "$root/usr/share/polkit-1/actions/io.github.azcpcf.tufrgb.policy"
test ! -e "$root/usr/bin/tuf-rgb-controller"
