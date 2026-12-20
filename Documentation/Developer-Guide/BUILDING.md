# Building and maintaining Studyline 2.0

The project root is the directory containing this guide's parent `README.md`, `package.json` and `index.html`.

## Requirements

- Node.js and npm for tests and builds.
- Internet access to install the pinned direct development dependencies (`electron` and `electron-builder`). Transitive dependency versions are not locked because the source archive has no package lock.
- A supported Linux x86_64 environment for Linux packages.

## Commands

```sh
npm install
npm test
npm start
npm run web
npm run release:linux
```

`npm run web` serves the browser app at `http://127.0.0.1:4173`. `npm start` opens the desktop app. `npm run release:linux` runs tests, builds AppImage, DEB, RPM and Flatpak targets, and writes checksums under `dist/linux/`. No generated Linux packages are included. The CI workflow is in `.github/workflows/linux.yml`.

Tests use a mocked browser environment for UI/data behavior and direct request-handler checks for the local server. They do not replace packaged-app, installer, distribution or graphical desktop testing.
