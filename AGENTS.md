# KidKit

- Run `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` after functional changes.
- Keep the runtime local-first. Avoid requests to external services and avoid storing family data in the asset cache.
- Escape user-editable strings before rendering them. Validate imports before any write.
- Changes to persisted data require a compatible upgrade path and a backup-version decision.
- Respect reduced motion, keep sounds optional, and keep completion under the child's control.
- Keep the routine puzzle centered at the bottom of the visible routine content, above the bottom navigation. Size and position it independently of the task shelves.
- Give the unfinished and finished task shelves stable positions and heights as cards move between them. Keep each shelf to one horizontally scrollable row, including when it is empty.
- Show a faint puzzle outline before any task is finished. Reveal picture color and brighten each piece's border as tasks are completed.
