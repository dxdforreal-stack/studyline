# Studyline

A local-first academic planner for the web and Electron desktop, originally prototyped around a CBSE Class 10 study plan.

**Status:** Development snapshot (package version 7.0.0), not an official CBSE product.

## Features

- Schedule and backlog, with explicit rescheduling
- Subject progress, revision reminders and focus timer
- Mistake notebook, analytics and local JSON backups
- Optional AI integration; core planning works locally
- Desktop packaging for Linux and a local web server

## Run locally

Install Node.js and npm. From this directory:

```sh
npm ci
npm run web
```

For the Electron desktop version, use `npm start`. Run `npm test` for the existing automated suite.

The bundled schedule is an anonymized historical planning dataset, not a recommended daily workload or an official exam timetable. Adjust it to your own needs and current school information. Do not enter credentials into committed files.

See [the project overview](Documentation/User-Guide/Project-Overview.md), [building guide](Documentation/Developer-Guide/BUILDING.md) and [licensing status](LICENSES/README.md). No new project license has been assigned.
