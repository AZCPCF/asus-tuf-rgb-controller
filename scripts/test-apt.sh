#!/usr/bin/env bash
# Resolve a fresh install and download the archive without touching host APT state.
set -euo pipefail
export LC_ALL=C
name=asus-tuf-rgb-controller
src=$(realpath "$(dirname "$0")/../packaging/apt/$name.sources")
testroot=$(mktemp -d)
trap 'rm -rf -- "$testroot"' EXIT
cd "$testroot"
if [[ $1 == https://* ]]; then
  curl -fsSL "$1/$name.sources" -o test.sources
  cmp "$src" test.sources
else
  sed "s|^URIs:.*|URIs: file:$1/|" "$src" >test.sources
fi
mkdir -p lists/partial cache/archives/partial
awk -v RS='' -v ORS='\n\n' '$2 != "asus-tuf-rgb-controller"' /var/lib/dpkg/status >status
opts=(-o Dir::Etc::sourcelist="$PWD/test.sources" -o Dir::Etc::sourceparts=-
      -o Dir::State::lists="$PWD/lists" -o Dir::State::status="$PWD/status"
      -o Dir::Cache="$PWD/cache" -o APT::Update::Error-Mode=any)
apt-get "${opts[@]}" update
apt-cache "${opts[@]}" policy "$name"
apt-get "${opts[@]}" -s install "$name"
apt-get "${opts[@]}" download "$name"
echo "$2  $(echo ${name}_*_amd64.deb)" | sha256sum -c -
