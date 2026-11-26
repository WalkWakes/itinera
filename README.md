# Itinera

A cozy desktop game about planning theme park vacations. Starts with Walt Disney World; more destinations arrive in updates.

## Run it
- **Players:** download the latest `Itinera_x.y.z_x64-setup.exe` from [Releases](https://github.com/WalkWakes/itinera/releases/latest). The launcher updates itself after that.
- **Developers:** `npm install`, then `npm run tauri dev` (needs Rust). `npm run dev` previews the UI in a browser.

## Ship an update
1. Bump `version` in `package.json` and `src-tauri/Cargo.toml`.
2. Write patch notes in `release-notes/vX.Y.Z.md`.
3. Commit, then `git tag vX.Y.Z && git push --tags`.
4. GitHub Actions builds the signed Windows installer and publishes the release. Every installed copy sees the update on its next launch.

Signing needs two repo secrets: `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (empty).

## Project layout
- `src/data` - pricing and park data (seasons, tickets, resorts, travel). See `SOURCES.md`.
- `src/screens` - Home, Saves, Settings and the plan flow.
- `src/components` - Dot, motion primitives, effects layer.
- `src-tauri` - the Windows app shell and updater.
