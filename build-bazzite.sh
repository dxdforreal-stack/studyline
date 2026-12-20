#!/usr/bin/env bash
# Build Studyline as AppImage and/or Flatpak on Bazzite (or any Linux with distrobox/podman).
# Usage: ./build-bazzite.sh appimage | flatpak | both   (default: appimage)
set -euo pipefail
target="${1:-appimage}"
cd "$(dirname "$0")"

build() {
  npm install --no-audit --no-fund
  case "$target" in
    appimage) npm run dist:appimage ;;
    flatpak)  flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
              npm run dist:flatpak ;;
    both)     flatpak remote-add --user --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo
              npx electron-builder --linux AppImage flatpak ;;
    *) echo "Unknown target: $target"; exit 1 ;;
  esac
}

if command -v node >/dev/null && command -v npm >/dev/null && { [ "$target" = appimage ] || command -v flatpak-builder >/dev/null; }; then
  build
else
  # Bazzite is immutable: do the build inside a Fedora distrobox instead of the host.
  box=studyline-build
  distrobox list | grep -q "$box" || distrobox create --yes --name "$box" --image registry.fedoraproject.org/fedora-toolbox:42
  distrobox enter "$box" -- bash -c "sudo dnf install -y nodejs npm flatpak flatpak-builder rpm-build dpkg fakeroot elfutils && cd '$PWD' && ./build-bazzite.sh $target"
  exit $?
fi
echo; ls -lh dist/linux/
