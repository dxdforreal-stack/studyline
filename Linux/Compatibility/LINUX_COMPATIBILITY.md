# Linux compatibility matrix

Status is based on actual tests, not package target declarations. The project includes x86_64 Electron Builder configuration for AppImage, DEB, RPM and Flatpak, but no package was built or installed in this workspace.

| Platform | Target | Status | Known limitations |
|---|---|---|---|
| Ubuntu 24.04+ | Primary | Not tested | AppImage/DEB configured; packages not built here |
| Linux Mint | Primary | Not tested | Expected DEB route; desktop behavior unverified |
| Debian 12+ | Primary | Not tested | DEB configured; runtime libraries not verified |
| Fedora Workstation | Primary | Not tested | RPM configured; install/launcher unverified |
| Pop!_OS | Primary | Not tested | Expected DEB route; unverified |
| Arch Linux | Secondary | Not tested | No pacman package configured |
| Bazzite / Fedora-derived x86_64 | Host inspected | Not tested | Node/npm unavailable and local port binding denied in the task environment |
| ARM64 | Optional | Not configured | Build target is x86_64 only |

| Desktop/display stack | Status | Known limitations |
|---|---|---|
| GNOME | Not tested | Desktop entry metadata is configured; launcher matching unverified |
| KDE Plasma | Not tested | Native menus/file chooser follow host Electron behavior; unverified |
| XFCE / Cinnamon / COSMIC | Not tested | Not claimed as tested |
| Wayland | Not tested | Electron uses host runtime defaults; no flags are forced |
| X11/Xorg | Not tested | Window sizing and WM_CLASS are configured but unverified |

## Evidence collected

- JavaScript syntax parsed and 26 application routes rendered in an isolated runtime.
- Schedule totals, task count, completion/revision tracking, timer pause/save, storage, profile migration, schedule import and JSON restore were exercised in an isolated runtime.
- Linux packaging configuration and local server routes were inspected.
- The npm test suite, live browser GUI, local HTTP server, Electron launch, installers and distribution/display-stack behavior remain untested. Node/npm are unavailable and the sandbox denied loopback port binding.
