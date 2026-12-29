# Signed APT repository

The repository serves amd64 packages at <https://azcpcf.github.io/asus-tuf-rgb-controller/>. The Deb822 source file includes an OpenPGP public key scoped to this source with Signed-By. APT 2.4 or newer is required for embedded keys. The project publishes only the controller. As with any third-party archive, trust its maintainer before enabling it.

- Public signing fingerprint `6C5C EEED 1CFB 3BAF E743 6727 D489 5F81 3BEF 98F2`
- [Source file in Git](../packaging/apt/asus-tuf-rgb-controller.sources)
- [Install and update](../README.md#install)

Run `apt-cache policy asus-tuf-rgb-controller` to see the candidate version and origin. An existing installation of the same version will receive future upgrades without reinstalling. The repository does not enroll anyone for password-free lighting. See [account setup](INSTALLATION.md#optional-password-free-temporary-lighting).

If the checksum or signature fails, stop and check the URL, system clock and project announcements. Never use trusted=yes or disable signature verification. Older APT versions can use the [standalone package](INSTALLATION.md).

To disable this source while keeping the installed app and profiles, remove only its source file and refresh the package lists.

```sh
sudo rm /etc/apt/sources.list.d/asus-tuf-rgb-controller.sources
sudo apt update
```

## Publishing a stable update

The GitHub release workflow builds and verifies the Debian package. Signing the APT archive is a separate maintainer step. Use a trusted workstation with GnuPG, apt-utils, Git, curl and the GitHub CLI. Keep the signing key and its backup outside the project. Neither the repository nor CI needs a private key. Use GPG with the documented fingerprint, or set APT_SIGNER to the absolute path of a local GPG-compatible signing wrapper.

From a clean source checkout, set the release tag. Download into a fresh staging directory and compare the checksum with the release notes before signing. Publish only newer stable versions. Never change a package under an existing version.

```bash
set -euo pipefail
tag=v0.1.1
stage=$(mktemp -d)
gh release download "$tag" -D "$stage/release" -p '*.deb' -p SHA256SUMS
(cd "$stage/release" && sha256sum -c SHA256SUMS)
test "v$(dpkg-deb -f "$stage"/release/*.deb Version)" = "$tag"
digest=$(cut -d' ' -f1 "$stage/release/SHA256SUMS")
gh release view "$tag" --json body --jq .body | grep -F "$digest"
scripts/build-apt.sh "$stage/release" "$stage/archive"
scripts/test-apt.sh "$stage/archive" "$digest"
git clone --branch gh-pages --single-branch git@github.com:AZCPCF/asus-tuf-rgb-controller.git "$stage/site"
test ! -e "$stage/site/pool/main/asus-tuf-rgb-controller_${tag#v}_amd64.deb"
cp -a "$stage/archive/." "$stage/site/"
git -C "$stage/site" add -f .nojekyll index.html asus-tuf-rgb-controller.sources dists pool
git -C "$stage/site" diff --cached --stat
```

Review the staged paths. Keep older pool files and by-hash indexes for clients with cached metadata. Commit and push only to gh-pages. After Pages deploys, verify the live repository from the source checkout.

```bash
git -C "$stage/site" commit -m "Publish $tag to the signed APT repository"
git -C "$stage/site" push origin gh-pages
scripts/test-apt.sh https://azcpcf.github.io/asus-tuf-rgb-controller "$digest"
```

The test uses temporary source lists, caches and a copy of the local dpkg status without the controller. It simulates installation and downloads the candidate for verification. Run it unprivileged on a compatible desktop with the dependencies installed.
