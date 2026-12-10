# Architecture

The workspace cannot resolve the npm registry and has no cached copies of the requested stack. The current build uses strict TypeScript, browser modules, CSS and native browser APIs. Node's test runner covers domain logic.

- `src/core` holds the data model, timer math, audio, localization, database, and UI primitives.
- `src/features` holds routine screens, timer visuals, and the tool registry and views. Register metadata in the registry and add a view for the new tool ID. Tool routes use `#tool/<id>`.
- `src/app.ts` coordinates routes, events, and persistence. Timers refresh their display from timestamps and persist only at lifecycle transitions.
- IndexedDB schema version 1 stores the family's snapshot atomically. A revision check prevents one tab from silently overwriting changes saved by another. The backup wrapper is versioned independently. localStorage stores lightweight preferences.
- Local-calendar dates and routine IDs identify daily completion records. Manual routines use a stable session key.
- The build fingerprints the app shell and generates a service worker with a new cache on each content change. Updates wait for a user action outside an open routine or running timer.
