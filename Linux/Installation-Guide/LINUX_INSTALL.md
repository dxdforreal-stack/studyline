# Studyline on Linux

## Status

Studyline V6 is configured to produce x86_64 AppImage, DEB and RPM packages. This checkout does not contain release binaries, and those formats have not been built or installation-tested in the current environment. Do not treat source configuration as a released package. Build locally with the commands below or use a CI artifact produced by the project's Linux workflow.

## Targets and system needs

- Ubuntu 24.04+, Linux Mint, Pop!_OS and Debian 12+: DEB or AppImage.
- Fedora Workstation and compatible RPM distributions: RPM or AppImage.
- Arch Linux: no package is configured yet; do not install the DEB/RPM packages there.
- Flatpak: configured (electron-builder `flatpak` target, Freedesktop 24.08 runtime + Electron BaseApp), but not built or tested in this archive.
- Bazzite (GNOME): use the Flatpak or AppImage. Build with `Application/Source/build-bazzite.sh` (see below).
- x86_64/AMD64 only; ARM64 is not configured.

The desktop build bundles Electron/Chromium. The app's planner and academic records work offline; AI requires a configured local endpoint or secure proxy. Desktop builds have not yet been checked against each distribution's system library set.

## AppImage

After downloading `Studyline-6.0.0-x64.AppImage` and `SHA256SUMS`, verify the checksum from that download folder:

```sh
sha256sum -c SHA256SUMS
chmod +x Studyline-6.0.0-x64.AppImage
./Studyline-6.0.0-x64.AppImage
```

`chmod +x` marks the downloaded file as executable. AppImage does not require root or an installation step. Keep the file somewhere stable; the desktop launcher may be added by an AppImage integration utility. If the host lacks FUSE support, consult the distribution's AppImage/FUSE documentation before using extraction mode.

## Flatpak / Bazzite

```sh
cd Application/Source
./build-bazzite.sh both          # or: appimage | flatpak
flatpak install --user dist/linux/Studyline-6.0.0-x64.flatpak
flatpak run com.studyline.app
```

The script builds inside a Fedora distrobox when the host (immutable Bazzite) lacks Node.js. Data is stored under `~/.var/app/com.studyline.app/`.

## Debian, Ubuntu, Mint and Pop!_OS (DEB)

```sh
sudo apt install ./Studyline-6.0.0-x64.deb
```

This asks the system package manager to install the local package and any declared dependencies. Find **Studyline** in the application launcher. Upgrade by installing a newer DEB the same way. Uninstall with:

```sh
sudo apt remove studyline
```

## Fedora and compatible distributions (RPM)

```sh
sudo dnf install ./Studyline-6.0.0-x64.rpm
```

Find **Studyline** in the application launcher. Upgrade by installing a newer RPM. Uninstall with:

```sh
sudo dnf remove studyline
```

Package commands and integration must be validated against a real release artifact before broad distribution.

## Build from source

For maintainers, install Node.js 24 and npm from a trusted distribution source, then run in the project folder:

```sh
npm install
npm test
npm run dist:linux
npm run dist:linux:checksums
```

Packages and checksums are written to `dist/linux/`. VS Code tasks are available via **Terminal → Run Task**. The build downloads Electron and packager dependencies from npm, so internet access is required for the first build. Installed students do not need Node.js.

## Browser-to-desktop data migration

1. In the existing browser Studyline, open Settings and export a JSON backup.
2. Launch desktop Studyline and open **Settings → Import calendar JSON**.
3. Select the backup and type `RESTORE BACKUP` when asked.
4. Studyline takes a recovery snapshot of current desktop data before restoring.

The desktop app's storage profile is separate from Firefox/Chrome/browser LocalStorage. It does not import browser files automatically. Keep the original export until you have checked the restored subjects, tasks and academic history.

## Storage and uninstalling

Studyline stores configuration, academic data, logs and cache beneath XDG paths:

- Config: `${XDG_CONFIG_HOME:-~/.config}/studyline`
- Data: `${XDG_DATA_HOME:-~/.local/share}/studyline`
- Logs: `${XDG_STATE_HOME:-~/.local/state}/studyline`
- Cache: `${XDG_CACHE_HOME:-~/.cache}/studyline`

Removing an AppImage or uninstalling a DEB/RPM leaves these user files intact. Back up first. To permanently erase all local Studyline data after uninstalling, remove those four `studyline` directories yourself; this action cannot be undone.

## Troubleshooting

- **Window says the local service could not start:** another process may use port 4173. Close the other Studyline local server and relaunch. Do not expose the service on a network interface.
- **Application does not appear in the launcher:** sign out and in again or refresh the desktop application database using your distribution's documented command. For an AppImage, use an integration tool or keep launching the file directly.
- **AppImage does not run:** check the executable bit and the distribution's FUSE support. Do not run the package with `sudo`.
- **Blank or failed window:** verify package integrity/checksum, update the package, and report the distribution, desktop environment, display server, and error log. No distribution has yet been certified by install testing.
- **Old browser data is missing:** export a JSON backup from the browser profile and restore it through Studyline's import screen.
- **AI is unavailable:** planner and academic features remain usable. See `AI_SETUP.md`; AI provider keys must not be entered into the browser UI.
