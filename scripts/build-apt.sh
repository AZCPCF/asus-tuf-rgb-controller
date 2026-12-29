#!/usr/bin/env bash
# Build the signed amd64 archive in a fresh directory, never in the source tree.
set -euo pipefail
export LC_ALL=C
release=${1:?usage: build-apt.sh RELEASE_DIRECTORY EMPTY_OUTPUT_DIRECTORY}
out=${2:?missing output directory}
name=asus-tuf-rgb-controller
fingerprint=6C5CEEED1CFB3BAFE7436727D4895F813BEF98F2
deb="$release/${name}_amd64.deb"
version=$(dpkg-deb -f "$deb" Version)
[[ $(dpkg-deb -f "$deb" Package) == "$name" && $(dpkg-deb -f "$deb" Architecture) == amd64 ]]
[[ $version =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
expected=$(sha256sum "$deb" | cut -d' ' -f1)
[[ $(cat "$release/SHA256SUMS") == "$expected  ${name}_amd64.deb" ]] || { echo "Release checksum mismatch" >&2; exit 1; }
mkdir -p "$out"
[[ -z $(ls -A "$out") ]] || { echo "Output must be empty" >&2; exit 1; }
install -Dm644 "$deb" "$out/pool/main/${name}_${version}_amd64.deb"
install -m644 "$(dirname "$0")/../packaging/apt/$name.sources" "$out/"
install -m644 "$(dirname "$0")/../packaging/apt/index.html" "$out/"
cd "$out"
touch .nojekyll
dist=dists/stable
index=$dist/main/binary-amd64
mkdir -p "$index"
apt-ftparchive packages pool > "$index/Packages"
gzip -n -9 < "$index/Packages" > "$index/Packages.gz"
apt-ftparchive -o APT::FTPArchive::Release::Origin=ASUS-TUF-RGB-Controller \
  -o APT::FTPArchive::Release::Label=ASUS-TUF-RGB-Controller \
  -o APT::FTPArchive::Release::Suite=stable \
  -o APT::FTPArchive::Release::Codename=stable \
  -o APT::FTPArchive::Release::Components=main \
  -o APT::FTPArchive::Release::Architectures=amd64 \
  -o APT::FTPArchive::Release::Acquire-By-Hash=yes \
  release "$dist" > Release
mv Release "$dist/Release"
for algo in 256 512; do
  for file in "$index"/Packages{,.gz}; do
    digest=$("sha${algo}sum" "$file" | cut -d' ' -f1)
    install -Dm644 "$file" "$index/by-hash/SHA$algo/$digest"
  done
done
# Default to standard GPG. A maintainer can supply a local GPG wrapper.
sign=("${APT_SIGNER:-gpg}" --local-user "$fingerprint" --digest-algo SHA256)
"${sign[@]}" --clearsign --output "$dist/InRelease" "$dist/Release"
"${sign[@]}" --armor --detach-sign --output "$dist/Release.gpg" "$dist/Release"
