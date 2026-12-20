# Studyline 2.0 architecture

## Application

- The UI remains static HTML, CSS and vanilla JavaScript; the original page-state routing and reusable render helpers are retained.
- `schedule-data.js` contains the generated, date-wise schedule seed. `schedule.json` is the human-readable audit/import source.
- `scheduler.js`, `academics.js`, `ai.js` and `tutor.js` retain the original planning, syllabus, mistake and optional tutor modules.
- `server.cjs` serves the app on loopback and supplies the optional AI proxy. `desktop/main.cjs` is the sandboxed Electron wrapper.

## Local data

Browser data uses versioned LocalStorage (`studyline-data-v1`, schema version 7). It includes imported tasks, completion percentages, notes, original due dates, reschedule history, independently tracked revision reminders, timer sessions, syllabus states, mistakes and settings. Browser and Electron profiles remain separate. JSON backups allow the user to move data between them.

The imported schedule is merged into an older profile once. Existing task records are retained; matching imported work is not duplicated. A schedule update is validated in full before a recovery snapshot is made and records are merged. Progress and manually changed due dates are retained.

Timer sessions count only while active. They pause when the window is hidden or when Studyline is reopened, so closed or background-idle time is not added. Session records store focused seconds and can link to a scheduled task.

## Schedule and date facts

The source plan covers 22 November 2026–15 February 2027, with 516 subject tasks and exactly 500 planned hours. Individual subject exam dates are unknown in the supplied schedule; Studyline counts down to the stated official start date of 16 February 2027 and lets the user add subject dates later. The plan’s final 15-hour day and missing per-session revision dates are documented in `schedule.json` validation notes.

## Build and limitations

The source package targets Electron 45 and Linux AppImage, DEB, RPM and Flatpak packages. Run `npm install`, `npm test` and `npm start`; use `npm run release:linux` to build packages. Tests cover app routes, migrations, schedule totals, academic privacy defaults, AI output validation and server behavior.

The current workspace does not have Node.js/npm and the sandbox blocks loopback port binding. Source parsing and application-route behavior were checked in an isolated JS runtime, and schedule totals were independently verified; the npm suite, running local web server and Linux package build could not be executed here.
