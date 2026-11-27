# Itinera - notes for Claude

- Owner: Walker (knows basic Python + git; Claude writes most code). Windows-only Tauri 2 app, React 19 + TypeScript + motion + zustand.
- Spec lives in the claude.ai project doc "Itinera - Game Design Spec".
- Motion is a core feature: every new UI element should react to the mouse, animate in/out, and pair with a sound from `src/audio/sound.ts`. Respect `settings.reduceMotion`.
- Dot (`src/components/Dot.tsx`) reacts to game state via `dot(mood, text)` from `src/lib/fx.ts`.
- Use official Disney prices where published; tag modeled values `est`. Record sources in SOURCES.md.
- Check before pushing: `npx tsc -p tsconfig.json && npx vite build`; `cd src-tauri && cargo check`.
- Release: bump versions in package.json and src-tauri/Cargo.toml, add `release-notes/vX.Y.Z.md`, push to main. Walker pushes the tag `vX.Y.Z` (Claude's sandbox can't push tags).
- Saves: every load/import goes through `src/state/migrate.ts`. Never remove fields; add defaults there and bump SAVE_SCHEMA when shapes change.
