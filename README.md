# Anomaly Index (`anomaly-radar`)

An independent, dark-deep field archive tracking everything shipped across **Anomaly (`@anomalyco`)**, **OpenCode**, and their builders — live at **[anomaly.minpeter.com](https://anomaly.minpeter.com)**.

> **Unofficial archive.** `anomaly.minpeter.com` is an independent personal project and is not affiliated with, associated with, endorsed by, or sponsored by Anomaly or OpenCode. All product names, logos, films, and trademarks belong to their respective owners.

## What's Inside (v1.1)

- **Static Baseline + Live Delta Overlay** via Cloudflare Worker (`worker/index.ts`) + Cron Trigger (`0 */6 * * *`) + KV (`LIVE_KV`) + Edge Cache API serving `/api/live` with conditional GitHub ETag caching and graceful best-effort X detection
- **77+ indexed releases** across Flagship, Core Stack, Native Apps, Systems & Blood, Agent Tools, Creative & Media, Dev & Infra, and Labs & Arcade (plus automatic detection of newly published `@anomalyco` repos)
- **Interactive Constellation Graph (`/graph`)** visualizing all 23 builders × 77+ releases across 6 architectural layers with 60fps Canvas rendering, Constellation & Stack Orbit modes, hover isolation, drag/zoom/pan, and instant drawer inspection
- **Supercharged `⌘K` Command Palette & Global Keyboard Navigation**:
  - Searches Releases, Builders, Navigation, and **all 240+ Field Dispatches**
  - Facet shorthand filters (`by:thdxr`, `cat:flagship`, `status:shipped`, `lang:blood`, `has:video`, `is:live`)
  - Global shortcuts: `j`/`k` + `Enter`, `g i`/`g f`/`g t`/`g m`/`g s`/`g g`, `/`, and `?` cheatsheet modal
- **Dynamic Shareable OG Cards & Meta Injection**:
  - `HTMLRewriter` injects route/query-aware `og:*` & `twitter:*` meta tags for `/`, `/?product=<slug>`, `/p/<slug>`, `/team?builder=<handle>`, `/graph`, `/feed`, `/stack`
  - Pre-rendered dark-deep PNG OG cards (`/og/product/:slug.png`, `/og/builder/:handle.png`, `/og/page/:page.png`) + live-aware dynamic SVG cards (`/og/product/:slug.svg`)

## Stack

- **React 19** + **TypeScript** + **Vite 7** + **Tailwind CSS v4**
- **TanStack Router / Query / Table** + **nuqs**
- **Cloudflare Workers + Static Assets + Cron + KV** (`cloudflare.config.ts`, `@cloudflare/vite-plugin`, deployed via `cf deploy`)

## Local Development

```bash
bun install
cf dev
```

## Sync, Test, Build & Deploy

```bash
# Refresh GitHub snapshot, recompile catalog & regenerate OG PNGs
bun run sync

# Run unit tests
bun test

# Typecheck & build client + Worker bundle
bun run build

# Deploy to anomaly.minpeter.com
cf deploy
```

## Contributing

PRs are welcome — please open one focused PR per feature or data layer so reviews stay clean.

- **Data pipeline**: Raw inputs live in `research/*.json` and compile via `scripts/compile-data.ts` into `src/data/generated.json` (client bundle) and `src/data/workerCatalog.json` (Cloudflare Worker). Keep `src/data/generated.json` compact; put large or optional payloads under `public/` and load them on demand.
- **Types & live sync**: Extend `AnomalyDataset` in `src/data/types.ts` compatibly and keep `worker/live.ts` within GitHub REST API rate limits (ETag + KV caching; heavy historical/PR aggregation belongs in `scripts/sync-live.ts` / GitHub Actions).
- **Routing & UI state**: Match the monochrome dark-deep visual style, persist filter/view state in URL query params via `nuqs` (omitting defaults), and register any new top-level routes in `cloudflare.config.ts` (`runWorkerFirst`) + `worker/og.ts` for OG injection.
- **Verification**: Run `bun test` and `bun run build` before opening a PR (plus `bun run generate-og` if products or builders change).

## License

The source code, data pipeline, and build scripts in this repository are licensed under the [MIT License](./LICENSE).

Third-party product names, logos, wordmarks, screenshots, films, and trademarks in `public/assets/` remain the property of their respective owners (Anomaly, OpenCode, and individual builders).
