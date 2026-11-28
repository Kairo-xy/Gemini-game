# GeminIsland

Shared sunlit 3D voxel island where anyone can sculpt interactive creations and explore live together.

## Prerequisites

- **Node.js** `22+`
- **Bun** `1.2+` (or `npm`)
- A Gemini API key (`GEMINI_API_KEY`) for AI sculpting and minigame moves

## Quick Start

1. Install dependencies:

   ```bash
   bun install --frozen-lockfile
   ```

2. Configure environment variables:

   ```bash
   cp .env.example .env
   # Set GEMINI_API_KEY in .env
   ```

3. Start the development server on `http://localhost:3000`:

   ```bash
   bun run dev
   ```

## Scripts

| Script | Description |
| --- | --- |
| `npm run dev` / `bun run dev` | Start development server (`tsx server.ts`) with Vite middleware on port `3000` |
| `npm run lint` / `bun run lint` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npm run build` / `bun run build` | Build production frontend assets into `dist/` |
| `npm run smoke` / `bun run smoke` | Start production server on an ephemeral port and verify HTML + API endpoints |
| `npm run verify` / `bun run verify` | Run `lint`, `build`, and `smoke` end-to-end |
| `npm run start` / `bun run start` | Run production server (`NODE_ENV=production tsx server.ts`) |

## GitHub Actions CI & Release

- **CI (`.github/workflows/ci.yml`)**: Runs on pushes and pull requests to `main`/`master` (`bun install --frozen-lockfile`, `lint`, `build`, `smoke`).
- **Build & Release (`.github/workflows/release.yml`)**: Runs on version tags (`v*`) or manual `workflow_dispatch`. Verifies lint, production build, and smoke tests, packages `.tar.gz` / `.zip` bundles with `SHA256SUMS.txt`, uploads workflow artifacts, and publishes a GitHub Release when triggered with a tag.

### Android APK builds

- **Android APK Build & Release**: Every push to `main` (and manual runs) builds a debug APK, uploads it as a workflow artifact, and publishes a prerelease on the GitHub Releases page.
- The Android package is a Capacitor WebView wrapper around the built web client. The bundled-only APK has no server backend, so Gemini API, shared multiplayer, and server-backed features require a deployed GeminIsland server.
- To make the APK use a deployed server/web app, set the repository variable `GEMINISLAND_SERVER_URL` to its HTTPS URL (Settings → Secrets and variables → Actions → Variables). The workflow then configures the wrapper to load that URL.
- Download APKs from the latest Android prerelease: https://github.com/Kairo-xy/Gemini-game/releases

### Creating a Release

```bash
git tag v1.0.0
git push origin v1.0.0
```
