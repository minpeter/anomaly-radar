import fs from "node:fs";
import path from "node:path";
import type {
  AnomalyDataset,
  BuilderCredit,
  BuilderProfile,
  DispatchItem,
  MediaAssetItem,
  ProductCategory,
  ProductItem,
  ProductStatus,
  StackLayer,
  WorkerCatalog,
} from "../src/data/types";

const ROOT = process.cwd();
const PUBLIC = path.join(ROOT, "public");

function assetExists(relPath: string | null | undefined): string | null {
  if (!relPath) return null;
  const clean = relPath.startsWith("/") ? relPath : `/${relPath}`;
  const full = path.join(PUBLIC, clean.slice(1));
  try {
    const st = fs.statSync(full);
    if (st.isFile() && st.size > 200) return clean;
  } catch {
    return null;
  }
  return null;
}

function readJson<T = any>(relPath: string): T {
  return JSON.parse(fs.readFileSync(path.join(ROOT, relPath), "utf8"));
}

const ghData = readJson<any>("research/github_and_sites.json");
const foundersData = readJson<any>("research/x_founders_core.json");
const labsData = readJson<any>("research/x_labs_builders.json");
const engData = readJson<any>("research/x_engineers.json");
const dec20Data = fs.existsSync(path.join(ROOT, "research/x_dec20_update.json"))
  ? readJson<any>("research/x_dec20_update.json")
  : { accounts: [] };
const dec25Data = fs.existsSync(path.join(ROOT, "research/x_dec25_update.json"))
  ? readJson<any>("research/x_dec25_update.json")
  : { accounts: [] };

const GITHUB_TO_X: Record<string, string> = {
  thdxr: "thdxr",
  jayair: "jayair",
  fwang: "fanjie",
  adamdotdevin: "adamdotdev",
  iamdavidhill: "iamdavidhill",
  kitlangton: "kitlangton",
  R44VC0RP: "ryanvogel",
  kommander: "kmdrfx",
  jlongster: "jlongster",
  hearnadam: "adamhearn",
  gsimone: "Gsimone",
  "rekram1-node": "rekram11",
  Brendonovich: "brendonovich",
  Hona: "LukeParkerDev",
  neriousy: "Neriousy",
  simonklee: "simonklee",
  Tarquinen: "Tarquinen",
  nexxeln: "nexxeln",
  arvsrn: "arvsrn",
  vaprdev: "alan__rice",
  vimtor: "vimtor",
  MrMushrooooom: "MrMushrooooom",
};

const X_TO_GITHUB: Record<string, string> = Object.fromEntries(
  Object.entries(GITHUB_TO_X).map(([gh, x]) => [x.toLowerCase(), gh]),
);

const CURATED_BUILDERS: Record<
  string,
  { name: string; role: string; bioOverride?: string; githubLogin?: string; xHandleOverride?: string; isOrg?: boolean; noX?: boolean }
> = {
  anomalyco: { name: "Anomaly", role: "Parent Lab & Studio", isOrg: true },
  opencode: { name: "OpenCode", role: "Flagship Coding Agent", isOrg: true },
  blood_lang: { name: "BLOOD", role: "Systems Programming Language", isOrg: true },
  thdxr: { name: "Dax Raad", role: "Co-founder · Core Systems & Infra", githubLogin: "thdxr" },
  jayair: { name: "Jay V", role: "Co-founder & CEO", githubLogin: "jayair" },
  fanjie: { name: "Frank Wang", role: "Co-founder · Inference & Cloud", githubLogin: "fwang" },
  adamdotdev: { name: "Adam Elmore", role: "Core Engineer · DevTools & TextJS", githubLogin: "adamdotdevin" },
  iamdavidhill: { name: "David Hill", role: "Head of Design · OpenMono & Brand", githubLogin: "iamdavidhill" },
  kitlangton: { name: "Kit Langton", role: "Systems & Language · Blood, Blood Watch, Hex, Spaceman", githubLogin: "kitlangton" },
  ryanvogel: { name: "Ryan Vogel", role: "Native Apps & Labs · Crypt, Nightmail, IsoCast, Bloodshot, BLOOM", githubLogin: "R44VC0RP" },
  kmdrfx: { name: "Sebastian Herrlinger", role: "Staff Software Chef · Darkline, Baku, OpenTUI", githubLogin: "kommander" },
  jlongster: { name: "James Long", role: "Runtime & Verification · Tear, Psychoscript, Grim, SUNSTRING", githubLogin: "jlongster" },
  LukeParkerDev: { name: "Luke Parker", role: "Native UI & Runtime · Rune, OpenCode Desktop, Strobe, taskmgr-blood", githubLogin: "Hona" },
  rekram11: { name: "Aiden Cline", role: "Core Engineer · OpenCode, Code Mode, models.dev, Blood", githubLogin: "rekram1-node" },
  brendonovich: { name: "Brendan Allan", role: "Software Engineer · OpenCode Desktop, Rune a11y & Furiten", githubLogin: "Brendonovich" },
  Neriousy: { name: "Filip Hejmowski", role: "Software Developer · /goal, Extensions & Windows", githubLogin: "neriousy" },
  simonklee: { name: "Simon Klee", role: "TUI & Native CLI · OpenTUI, OpenCode Native", githubLogin: "simonklee" },
  adamhearn: { name: "Adam Hearn", role: "Blood Staff · Blood Compilers, Blood Duo & Wrath", githubLogin: "hearnadam" },
  Gsimone: { name: "gsimone", role: "Product Engineer · Blood GPU, Bloodshot, Blood QBSP, Parabox", githubLogin: "gsimone" },
  alan__rice: { name: "Alan Rice", role: "Software & Counter-Intelligence · Psychoscript, OpenCode Go & Subscriptions", githubLogin: "vaprdev" },
  Tarquinen: { name: "Dan Smolsky", role: "Core & Mobile Engineer · OpenCode, iOS, Android & Blood", bioOverride: "Software Dev @opencode @anomalyco", githubLogin: "Tarquinen", xHandleOverride: "DanielSmolsky" },
  vimtor: { name: "Victor", role: "Core & Enterprise Engineer · OpenCode Gateways, LiteLLM & models.dev", githubLogin: "vimtor" },
  MrMushrooooom: { name: "Jack", role: "Models & Console Data Engineer · models.dev, OpenCode Go & Data", bioOverride: "Models & Console Data Engineer @opencode @anomalyco", githubLogin: "MrMushrooooom", noX: true },
  ludvigrask_: { name: "Ludvig Rask", role: "Design · OpenCode & Anomaly" },
  nexxeln: { name: "Shoubhit Dash", role: "Systems Engineer · Rift & btorrent (Blood)", githubLogin: "nexxeln" },
  arvsrn: { name: "Aarav Sareen", role: "Design Engineer (prev @opencode) · OpenCode UI & Browse", bioOverride: "Design engineer building @runicdesign · prev @opencode", githubLogin: "arvsrn" },
};

interface ProductOverride {
  name?: string;
  tagline?: string;
  description?: string;
  category: ProductCategory;
  status?: ProductStatus;
  featured?: boolean;
  language?: string;
  heroImage?: string;
  logo?: string;
  wordmark?: string;
  gallery?: string[];
  video?: string;
  xUrl?: string;
  homepage?: string;
  highlights?: string[];
  stackLayer?: string;
  extraBuilders?: string[];
}

const PRODUCT_META: Record<string, ProductOverride> = {
  opencode: {
    name: "OpenCode",
    tagline: "The open source coding agent for any model — Terminal, Native Desktop (Rune), Mobile, Code Mode & SDK.",
    category: "Flagship",
    status: "flagship",
    featured: true,
    heroImage: "/assets/products/opencode-desktop.webp",
    wordmark: "/assets/wordmarks/opencode.svg",
    logo: "/assets/logos/opencode.png",
    gallery: [
      "/assets/products/opencode-desktop.webp",
      "/assets/demos/opencode-codemode.png",
      "/assets/demos/opencode-rune-hero.png",
      "/assets/products/opencode-terminal.webp",
      "/assets/products/opencode-mobile.webp",
      "/assets/products/opencode-sdk.webp",
      "/assets/demos/opencode-62t.jpg",
      "/assets/products/opencode-screenshot.png",
      "/assets/demos/opencode-desktop-dec17.jpg",
      "/assets/demos/opencode-264.jpg",
      "/assets/demos/opencode-automations.jpg",
      "/assets/demos/opencode-go.jpg",
    ],
    video: "/assets/videos/opencode-native-tui.mp4",
    xUrl: "https://x.com/opencode/status/2135839794999496852",
    stackLayer: "flagship",
    extraBuilders: ["vimtor", "ludvigrask_", "arvsrn"],
    highlights: [
      "236k+ GitHub stars · 22M+ developers · 64T peak daily tokens · 1Q+ monthly tokens",
      "Dec 22–23 2026: v2.6.7 (Persistent Responses mode, Markdown export, HTML preview, a11y), Native Rust CLI preview.9 & Code Mode deep-dive (anoma.ly/notes/codemode)",
      "Zero-Electron native Desktop built on Rune (consolidated from archived 2.9k★ opencode-rune) + 200+ providers, Automations, MCP & Browse",
    ],
  },
  darkline: {
    name: "Darkline",
    tagline: "100% free, open-source native PDF viewer & editor across macOS, Linux, Windows, Web, iOS & MCP.",
    category: "Native Apps",
    status: "new",
    featured: true,
    heroImage: "/assets/products/darkline.png",
    wordmark: "/assets/wordmarks/darkline.svg",
    logo: "/assets/logos/darkline.svg",
    gallery: ["/assets/products/darkline.png", "/assets/demos/darkline-og-v2.png"],
    video: "/assets/videos/darkline-launch.mp4",
    xUrl: "https://x.com/anomalyco/status/2133918292561789087",
    stackLayer: "apps",
    highlights: [
      "Open-sourced Dec 18, 2026 — rapid sprint to v1.5.17 (25+ releases in 7 days, 1.76k+ stars) + daily iOS TestFlight betas",
      "Sandboxed local plugin.toml plugins, handwritten & offline PAdES digital signatures, cross-PDF clipboard & Start tab",
      "3.7× faster dense vector rendering, >64 MiB mmap & 4K/8K presentation mode — built in Rust by @kmdrfx",
    ],
  },
  rune: {
    name: "Rune",
    tagline: "Anomaly's native Rust GPU/CPU UI framework (<100MB RAM, <5ms p99.5 frames) replacing Electron.",
    category: "Core Stack",
    status: "flagship",
    featured: true,
    heroImage: "/assets/products/rune.png",
    gallery: ["/assets/products/rune.png", "/assets/products/rune-session.png", "/assets/demos/rune-perf.jpg"],
    video: "/assets/videos/rune-updater.mp4",
    xUrl: "https://x.com/opencode/status/2126435418942181568",
    stackLayer: "ui",
    highlights: [
      "14.6k+ stars — powers native OpenCode Desktop (incubated in 2.9k★ opencode-rune), Graft, Hokum, Clip & Darkline",
      "GPU & CPU renderers with sub-5ms frame times, synchronized canvas DOM accessibility (a11y) for screen readers, and rune-updater",
      "Lead architecture by Luke Parker (@LukeParkerDev), Kit Langton (@kitlangton) & Brendan Allan (@brendonovich)",
    ],
  },
  blood: {
    name: "Blood",
    tagline: "Safe systems programming language with zero unsafe, typed algebraic effects, value semantics & self-hosting compiler.",
    category: "Systems & Blood",
    status: "flagship",
    featured: true,
    language: "Blood",
    heroImage: "/assets/products/blood-card.png",
    logo: "/assets/logos/blood.svg",
    gallery: [
      "/assets/products/blood-card.png",
      "/assets/products/blood-ui.png",
      "/assets/products/blood-beat.png",
      "/assets/products/blood.png",
    ],
    video: "/assets/videos/blood-launch.mp4",
    xUrl: "https://x.com/kitlangton/status/2135472599459320165",
    stackLayer: "foundation",
    extraBuilders: ["adamhearn", "rekram11", "Tarquinen", "thdxr"],
    highlights: [
      "Publicly launched Dec 22, 2026 (v0.0.19 → v0.0.23) — surged to 10.7k+ GitHub stars & #1 on Hacker News (623 pts) in 72 hours",
      "52.4M+ deduplicated lines of Blood across 1,631+ public GitHub repos within 3 days · Windows x86-64 builds · @blood_lang (14.2k followers) · tree-sitter-blood",
      "Self-hosting zero-unsafe compiler with typed effects, incremental 0.2s checks, native pkg/ui, WASM & Discord (discord.gg/blood-lang)",
    ],
  },
  "blood-watch": {
    name: "Blood Watch",
    tagline: "Live tracker of all public Blood code & repositories on GitHub — written 100% in Blood with zero-import WASM.",
    category: "Systems & Blood",
    status: "new",
    featured: true,
    language: "Blood",
    heroImage: "/assets/products/blood-watch.png",
    logo: "/assets/logos/blood-watch.svg",
    gallery: ["/assets/products/blood-watch.png", "/assets/demos/blood-watch-52m.jpg"],
    xUrl: "https://x.com/kitlangton/status/2136374083315269708",
    homepage: "https://blood-watch.kit-langton.workers.dev",
    stackLayer: "foundation",
    highlights: [
      "Tracks 52.4M+ deduplicated lines of Blood across 1,631+ public GitHub repos and 1,051+ owners within 3 days of launch",
      "Collector, SSG, TrueType OG PNG renderer, HTTP server & zero-import WASM client all written in pure Blood (94.3% Blood, zero JS/npm/Python)",
      "Publishes open hourly JSON/CSV telemetry datasets at blood-watch.kit-langton.workers.dev",
    ],
  },
  "blood-benchmarks": {
    name: "Blood Benchmarks",
    tagline: "Reproducible, zero-unsafe Blood benchmark suite vs Rust, C, C++, Go, Zig & Rattle with honest gap disclosures.",
    category: "Systems & Blood",
    status: "new",
    language: "Blood",
    heroImage: "/assets/products/blood-benchmarks.png",
    logo: "/assets/logos/blood.svg",
    gallery: [
      "/assets/products/blood-benchmarks.png",
      "/assets/demos/blood-benchmarks-stdlib.png",
      "/assets/demos/blood-benchmarks-gaps.png",
    ],
    xUrl: "https://x.com/kitlangton/status/2135472601015427407",
    homepage: "https://blood-lang.org/#bench",
    stackLayer: "foundation",
    highlights: [
      "42 reproducible benchmark suites with 0 unsafe across 113 .blood files (57.8k LOC) gated by bbench statistical A/A checks",
      "Headline results: 2.37× faster than ripgrep, 15× faster than jq, 3.24× faster 4K PNG decode than libpng, 1.36× smaller gzipped WASM than Rust",
      "Publishes raw bbench.v1 JSON receipts and an explicit 'Where Blood still trails' honest-gaps chart",
    ],
  },
  hex: {
    name: "Hex",
    tagline: "Free, local-first voice dictation & visual screen annotation for macOS, Windows & Linux — 100k+ DAU.",
    category: "Native Apps",
    status: "flagship",
    featured: true,
    heroImage: "/assets/products/hex-hero.webp",
    logo: "/assets/logos/hex.svg",
    gallery: [
      "/assets/products/hex-hero.webp",
      "/assets/demos/hex-annotate.png",
      "/assets/demos/blood-hex.jpg",
      "/assets/products/hex.png",
      "/assets/products/hex-output.png",
    ],
    video: "/assets/videos/hex-demo.mp4",
    xUrl: "https://x.com/anomalyco/status/2135216913902919959",
    stackLayer: "apps",
    extraBuilders: ["Neriousy"],
    highlights: [
      "11.8k+ stars · v3.9.1 · 100k+ DAU · offline Whisper & Parakeet models + Remote Dictation & local screen OCR",
      "Dec 22 2026: Hex Annotate (anoma.ly/hex/annotate) lets you draw on screen while speaking to send marked contact sheets straight to OpenCode, Claude Code, Codex or Pi",
      "Blood Hex rewrite & expanded iOS/Android Hex keyboard actively previewed by Kit Langton & Ryan Vogel",
    ],
  },
  opentui: {
    name: "OpenTUI",
    tagline: "High-performance Zig + TypeScript library for building rich terminal user interfaces with C-ABI plugins.",
    category: "Core Stack",
    status: "flagship",
    featured: true,
    heroImage: "/assets/products/opentui.png",
    wordmark: "/assets/wordmarks/opentui.svg",
    logo: "/assets/logos/opentui.svg",
    gallery: ["/assets/products/opentui.png"],
    xUrl: "https://x.com/anomalyco",
    stackLayer: "ui",
    highlights: [
      "14.1k+ stars — listed in @anomalyco's official bio alongside OpenCode & Hex",
      "Powers OpenCode Terminal, inline Kitty video/PiP player, and OpenTUI games",
      "Led by Simon Klee (@simonklee) and Sebastian Herrlinger (@kmdrfx)",
    ],
  },
  baku: {
    name: "Baku",
    tagline: "Warm, headless Blender for AI agents with snapshots, rollback, GPU fluid/cloth physics & Psychoscript/Blood API.",
    category: "Creative & Media",
    status: "new",
    featured: true,
    heroImage: "/assets/demos/baku-demo.jpg",
    wordmark: "/assets/wordmarks/baku.svg",
    logo: "/assets/logos/baku.svg",
    gallery: ["/assets/demos/baku-demo.jpg", "/assets/demos/baku-fluid.jpg", "/assets/demos/blood-motion-blender.jpg"],
    video: "/assets/videos/baku-launch.mp4",
    xUrl: "https://x.com/anomalyco/status/2131826451477320068",
    homepage: "https://anoma.ly/baku",
    stackLayer: "apps",
    highlights: [
      "v0.7.5 (1.55k+ stars) — warm headless Blender daemon + MCP with Psychoscript & new Blood scripting bindings (18.4k LOC Blood)",
      "Pure-Rust wgpu GPU fluid sim (148–563× faster than Manta), GPU XPBD garment cloth (ba-cloth-gpu), FEM soft-body & rig clip posing",
      "Pairs with Bloodshot & Blood Motion for 100% agent-produced 3D launch films & P2P Cycles render farms",
    ],
  },
  tear: {
    name: "Tear",
    tagline: "Deterministic simulation & model-based testing engine that finds deep concurrency bugs automatically.",
    category: "Agent Tools",
    status: "new",
    featured: true,
    heroImage: "/assets/products/tear.png",
    logo: "/assets/logos/tear.svg",
    gallery: ["/assets/products/tear.png", "/assets/demos/tear-demo.jpg"],
    video: "/assets/videos/tear-launch.mp4",
    xUrl: "https://x.com/anomalyco/status/2131079724319506701",
    stackLayer: "verification",
    highlights: [
      "2.27k+ stars · v0.4.0 — open-sourced Dec 10, 2026 by James Long (@jlongster, creator of Prettier & Actual Budget)",
      "Verifies agent-written code without formal proofs via fault injection & statement reordering",
      "Supports Bun.serve, Effect HTTP, WebSockets, node:http aborts & MySQL protocol proxy race-condition hunting",
    ],
  },
  psychoscript: {
    name: "Psychoscript",
    tagline: "Confined, pausable/resumable JavaScript bytecode runtime powering OpenCode Code Mode & agent tool scripting.",
    category: "Core Stack",
    status: "new",
    featured: true,
    heroImage: "/assets/products/psychoscript.jpg",
    wordmark: "/assets/wordmarks/psychoscript.png",
    logo: "/assets/logos/psychoscript.svg",
    gallery: ["/assets/products/psychoscript.jpg", "/assets/products/psychoscript-tab.webp", "/assets/demos/opencode-codemode.png"],
    xUrl: "https://x.com/opencode/status/2135839794999496852",
    stackLayer: "runtime",
    extraBuilders: ["alan__rice"],
    highlights: [
      "v0.21.0 — powers OpenCode Code Mode (anoma.ly/notes/codemode) with durable suspend/resume scripts & zero WebAssembly",
      "Includes Rust VM + 100k+ LOC Blood implementation with exported embedding API and secret-label enforcement (used by Thermite & Baku)",
      "Built by Aiden Cline (@rekram11), Sebastian (@kmdrfx), Alan Rice (@alan__rice), Kit Langton & James Long",
    ],
  },
  openmono: {
    name: "OpenMono",
    tagline: "Anomaly's open-source monospace typeface for code & terminals — 90 styles, code ligatures, SIL OFL 1.1.",
    category: "Creative & Media",
    status: "new",
    featured: true,
    heroImage: "/assets/products/openmono-cover.png",
    logo: "/assets/logos/openmono.png",
    gallery: ["/assets/products/openmono-cover.png", "/assets/products/openmono.png"],
    video: "/assets/videos/openmono-launch.mp4",
    xUrl: "https://x.com/anomalyco/status/2127905395503251521",
    stackLayer: "ui",
    highlights: [
      "Designed by David Hill (@iamdavidhill, Head of Design at Anomaly)",
      "90 styles across weights, widths, italics & ligatures — 100% free & open source",
      "Launched Dec 1, 2026 with promo film voiced by Kit Langton",
    ],
  },
  "models.dev": {
    name: "models.dev",
    tagline: "The open-source database of AI models — pricing, context windows, capabilities & provider specs.",
    category: "Core Stack",
    status: "flagship",
    heroImage: "/assets/products/models-dev.png",
    wordmark: "/assets/wordmarks/models.dev.svg",
    logo: "/assets/logos/models-dev.svg",
    gallery: ["/assets/products/models-dev.png"],
    stackLayer: "runtime",
    extraBuilders: ["vimtor", "MrMushrooooom"],
    highlights: [
      "8.1k+ stars — powers model metadata across OpenCode and 200+ LLM providers",
      "Day-zero indexing of Opus/Sonnet 5.6, Kimi K3.2 Flash, SubQ Savant 1.5 & Hy4.1 Flash",
    ],
  },
  sst: {
    name: "SST",
    tagline: "Build full-stack apps on your own cloud infrastructure — Anomaly's iconic IaC framework.",
    category: "Dev & Infra",
    status: "flagship",
    heroImage: "/assets/products/sst.png",
    wordmark: "/assets/wordmarks/sst.svg",
    logo: "/assets/logos/sst.svg",
    gallery: ["/assets/products/sst.png"],
    stackLayer: "infra",
    highlights: [
      "26.5k+ stars · v4.17.2 · where Dax, Jay, and Frank started before becoming Anomaly",
      "Deploy to AWS, Cloudflare, and more with type-safe resource linking",
    ],
  },
  openauth: {
    name: "OpenAuth",
    tagline: "Universal, standards-based OAuth/OIDC auth provider you deploy in your own infrastructure.",
    category: "Dev & Infra",
    status: "active",
    heroImage: "/assets/products/openauth.png",
    wordmark: "/assets/wordmarks/openauth.svg",
    logo: "/assets/logos/openauth.svg",
    gallery: ["/assets/products/openauth.png", "/assets/products/openauth-themes.png"],
    stackLayer: "infra",
    highlights: [
      "7.4k+ stars · self-hostable standards-compliant auth server by Dax Raad & Jay V",
    ],
  },
  browse: {
    name: "Browse",
    tagline: "Let AI agents use your real Chromium browser (tabs, logins, cookies) via MCP server & extension.",
    category: "Agent Tools",
    status: "active",
    heroImage: "/assets/products/browse.png",
    logo: "/assets/logos/browse.svg",
    gallery: ["/assets/products/browse.png", "/assets/products/browse-how.png"],
    stackLayer: "runtime",
    extraBuilders: ["kitlangton", "arvsrn"],
    highlights: [
      "1.6k+ stars · v0.5.2 (signed Windows binaries + skill://browse/SKILL.md MCP resource)",
      "Evolved from archived anomalyco/browser-control (496★) — built by Kit Langton, Dax Raad, Ryan Vogel & Aiden Cline",
    ],
  },
  nightmail: {
    name: "Nightmail",
    tagline: "Email, finally fixed — multi-domain SMTP/IMAP platform with Subtenants, collaborative editor & BYO AWS.",
    category: "Native Apps",
    status: "active",
    heroImage: "/assets/products/nightmail-dashboard.png",
    wordmark: "/assets/wordmarks/nightmail.svg",
    logo: "/assets/logos/nightmail.svg",
    gallery: ["/assets/products/nightmail-dashboard.png", "/assets/products/nightmail-scene.webp", "/assets/products/nightmail.png"],
    stackLayer: "apps",
    highlights: [
      "4,766+ commits by Ryan Vogel (@ryanvogel) with Subtenants, collaborative campaign editor & own inbound mail infra ($0.20/1k, 5k free/mo)",
      "Pairs with Crypt (Blood mail client) and Sidetone (formerly Hark, iPhone paging & approvals)",
    ],
  },
  isocast: {
    name: "IsoCast",
    tagline: "Free, open-source OBS alternative (Mac/Linux/Win) — half the CPU, per-source ISO recording, Zoom-to-Mouse & MCP.",
    category: "Creative & Media",
    status: "new",
    heroImage: "/assets/products/isocast-app.png",
    logo: "/assets/logos/isocast.svg",
    gallery: ["/assets/products/isocast-app.png", "/assets/demos/isocast-og-v11.jpg", "/assets/products/isocast.jpg"],
    stackLayer: "apps",
    highlights: [
      "v0.0.12–v0.0.16 (Dec 22–23): Cover/Uncover panic button, Hide apps from Mac screen capture & one-key Zoom-to-Mouse sidecar",
      "Records every scene/source as its own isolated track (ISO) at ~50% OBS CPU with mic clock-drift correction & 60Hz preview pacing",
    ],
  },
  spaceman: {
    name: "Spaceman",
    tagline: "macOS tiling window manager in Rust with stable logical windows across 3+ monitors and CLI control.",
    category: "Native Apps",
    status: "active",
    heroImage: "/assets/products/spaceman-intro.jpg",
    logo: "/assets/logos/spaceman.png",
    gallery: ["/assets/products/spaceman-intro.jpg", "/assets/products/spaceman.png"],
    stackLayer: "apps",
    highlights: [
      "1.14k+ stars · v0.3.11 — built in Rust by Kit Langton (@kitlangton)",
      "Assign workspaces via CLI without losing window positions across displays",
    ],
  },
  hokum: {
    name: "Hokum",
    tagline: "Notifications for Linux Wayland that look like they belong in this decade — drawn natively with Rune.",
    category: "Native Apps",
    status: "new",
    heroImage: "/assets/products/hokum-settings.webp",
    logo: "/assets/logos/hokum.svg",
    gallery: ["/assets/products/hokum-settings.webp", "/assets/products/hokum.png"],
    stackLayer: "apps",
    highlights: [
      "Built in Rust + Rune by Dax Raad (@thdxr) for Linux Wayland desktops",
    ],
  },
  crypt: {
    name: "Crypt",
    tagline: "Local-first, agent-first mail client rebuilt in pure Blood (~14 MB) with a custom 1ms zero-browser HTML email engine.",
    category: "Native Apps",
    status: "new",
    featured: true,
    language: "Blood",
    heroImage: "/assets/products/crypt-og.png",
    logo: "/assets/logos/crypt.svg",
    gallery: ["/assets/products/crypt-og.png", "/assets/demos/crypt-demo.jpg"],
    homepage: "https://anoma.ly/crypt",
    stackLayer: "apps",
    highlights: [
      "v0.2.0–v0.3.2 (Dec 20–23): Full Blood rewrite (193K LOC Blood) shrank macOS app >11× (158 MB → ~14 MB) across macOS/Linux/Windows",
      "v0.3.0 ships a custom ~1ms HTML/CSS email layout engine with zero embedded browser, smart dark mode & tracking-pixel blocking",
      "Includes IMAP IDLE push, OpenTunnel webhooks, CLI/MCP server & embedded zero-framework browser UI by Ryan Vogel (@ryanvogel)",
    ],
  },
  strobe: {
    name: "Strobe",
    tagline: "Agent-native profiler that measures & explains performance across web pages, Electron, Bun/Node & any process.",
    category: "Agent Tools",
    status: "new",
    heroImage: "/assets/products/strobe.png",
    gallery: ["/assets/products/strobe.png"],
    stackLayer: "verification",
    highlights: [
      "933 commits by Luke Parker (@LukeParkerDev) — Rust CLI + MCP server",
    ],
  },
  textjs: {
    name: "TextJS",
    tagline: "A React framework for building interactive apps (even OpenCode & Doom!) inside the browser console.",
    category: "Labs & Arcade",
    status: "active",
    heroImage: "/assets/products/textjs-console.png",
    logo: "/assets/logos/textjs.svg",
    gallery: ["/assets/products/textjs-console.png", "/assets/products/textjs.png", "/assets/demos/devtools-opencode.jpg"],
    stackLayer: "apps",
    highlights: [
      "Built by Adam Elmore (@adamdotdev) — 1,042 commits",
      "Runs real React components, OpenCode, and even Doom inside Chrome DevTools console",
    ],
  },
  deadbolt: {
    name: "Deadbolt",
    tagline: "Rust security & encrypted local-first sync utility from the Anomaly Labs team.",
    category: "Systems & Blood",
    status: "active",
    heroImage: "/assets/products/deadbolt.png",
    gallery: ["/assets/products/deadbolt.png"],
    stackLayer: "foundation",
    highlights: ["979+ stars · built by Kit Langton, Ryan Vogel & Dax Raad"],
  },
  rift: {
    name: "Rift",
    tagline: "High-speed Rust systems utility from Shoubhit Dash (@nexxeln), Dax Raad & James Long.",
    category: "Systems & Blood",
    status: "active",
    stackLayer: "foundation",
    highlights: ["1,408+ stars · Rust systems tooling"],
  },
  opentunnel: {
    name: "OpenTunnel",
    tagline: "Fast, open-source Rust tunneling tool for exposing local services securely.",
    category: "Dev & Infra",
    status: "active",
    heroImage: "/assets/products/opentunnel.png",
    gallery: ["/assets/products/opentunnel.png"],
    homepage: "https://opentunnel.xyz",
    stackLayer: "infra",
    highlights: ["681+ stars · Rust local tunnel by Dax Raad & Kit Langton"],
  },
  "terminal-control": {
    name: "Terminal Control",
    tagline: "Let AI agents drive real interactive terminal sessions cleanly from Rust.",
    category: "Agent Tools",
    status: "active",
    heroImage: "/assets/products/terminal-control.png",
    gallery: ["/assets/products/terminal-control.png"],
    stackLayer: "runtime",
    highlights: ["446+ stars · by Kit Langton & James Long"],
  },
  grim: {
    name: "Grim",
    tagline: "'Don't think for yourself' — a place to think with your agents (markdown, shared FS, hosted git).",
    category: "Agent Tools",
    status: "new",
    heroImage: "/assets/products/grim.png",
    logo: "/assets/logos/grim.png",
    gallery: ["/assets/products/grim.png"],
    homepage: "https://grimnotes.app",
    stackLayer: "apps",
    highlights: ["482 commits by James Long (@jlongster)"],
  },
  wrath: {
    name: "Wrath",
    tagline: "Rust plugin-first home automation & orchestration platform where everything is a plugin.",
    category: "Systems & Blood",
    status: "new",
    heroImage: "/assets/products/wrath.png",
    gallery: ["/assets/products/wrath.png"],
    stackLayer: "apps",
    highlights: ["1,143 commits by Adam Hearn (@adamhearn)"],
  },
  clip: {
    name: "Clip",
    tagline: "Double-tap ⌃ to record your macOS screen, trim, crop and paste instantly — a native Rune app.",
    category: "Native Apps",
    status: "new",
    heroImage: "/assets/products/clip.png",
    gallery: ["/assets/products/clip.png", "/assets/products/clip-review.png"],
    stackLayer: "apps",
    highlights: ["Built with Rune in Rust by Ryan Vogel (@ryanvogel)"],
  },
  flicks: {
    name: "Flicks",
    tagline: "Lightweight Plex alternative in Rust — own your folders, merge any servers into one library, zero accounts.",
    category: "Native Apps",
    status: "new",
    heroImage: "/assets/products/flicks.png",
    gallery: ["/assets/products/flicks.png", "/assets/products/flicks-detail.png"],
    stackLayer: "apps",
    highlights: ["293 commits by Ryan Vogel (@ryanvogel) — nothing hosted, pure local media"],
  },
  graft: {
    name: "Graft",
    tagline: "GitHub Desktop rebuilt 1:1 in Rust with Rune.",
    category: "Native Apps",
    status: "new",
    stackLayer: "apps",
    highlights: ["Native Git GUI built on Rune by Ryan Vogel (@ryanvogel)"],
  },
  bellhop: {
    name: "Bellhop",
    tagline: "Realtime support sites where users report issues and AI agents investigate & answer them live.",
    category: "Agent Tools",
    status: "new",
    heroImage: "/assets/products/bellhop.png",
    logo: "/assets/logos/bellhop.svg",
    gallery: ["/assets/products/bellhop.png"],
    stackLayer: "apps",
    highlights: ["Live at blhp.app — built by Ryan Vogel (@ryanvogel)"],
  },
  phonecall: {
    name: "Phonecall",
    tagline: "Let your AI agent make real phone calls via Grok Voice + Twilio on Cloudflare with mid-call questions.",
    category: "Agent Tools",
    status: "new",
    heroImage: "/assets/products/phonecall.png",
    gallery: ["/assets/products/phonecall.png"],
    stackLayer: "runtime",
    highlights: ["CLI + MCP server for autonomous voice calls by Ryan Vogel"],
  },
  "opencode-mobile": {
    name: "OpenCode Mobile",
    tagline: "Native iOS & Android apps for approving and driving OpenCode sessions from your pocket.",
    category: "Flagship",
    status: "new",
    heroImage: "/assets/demos/opencode-mobile.jpg",
    logo: "/assets/logos/opencode.png",
    gallery: ["/assets/demos/opencode-mobile.jpg", "/assets/products/opencode-mobile.webp"],
    stackLayer: "flagship",
    highlights: [
      "ios/v0.575.12 & android/v0.9.15 (consolidated from archived 202★ opencode-android) with hold-to-dictate voice key & O(1) transcript diffs",
      "Built by Dan Smolsky (@Tarquinen), Ryan Vogel (@ryanvogel), Adam Hearn (@adamhearn) & Kit Langton",
    ],
  },
  "opencode-drive": {
    name: "OpenCode Drive",
    tagline: "Shared file & workspace sync layer for OpenCode sessions.",
    category: "Agent Tools",
    status: "active",
    stackLayer: "runtime",
    highlights: ["Built by Kit Langton & James Long"],
  },
  "opencode-console-cli": {
    name: "OpenCode Console CLI",
    tagline: "Connect Claude Code, Codex, Pi, DeepSeek Harness & Hermes Agent into one OpenCode Console workspace.",
    category: "Agent Tools",
    status: "new",
    stackLayer: "flagship",
    highlights: ["Universal multi-harness workspace connector by Adam Elmore & Dax Raad"],
  },
  "opencode-plugin-lane": {
    name: "OpenCode Plugin: Lane",
    tagline: "Copy-on-write git worktree isolation strategy for parallel OpenCode V2 agents.",
    category: "Agent Tools",
    status: "new",
    stackLayer: "runtime",
    highlights: ["Built by James Long (@jlongster)"],
  },
  "ghostty-web": {
    name: "Ghostty Web",
    tagline: "Ghostty terminal running in the browser with drop-in xterm.js API compatibility.",
    category: "Core Stack",
    status: "new",
    heroImage: "/assets/products/ghostty-web.gif",
    gallery: ["/assets/products/ghostty-web.gif"],
    stackLayer: "ui",
    highlights: ["Real Ghostty rendering in the web with xterm.js compatibility"],
  },
  "anomaly-rune-ui": {
    name: "Anomaly Rune UI",
    tagline: "Alpha shared Anomaly design system components and interactive showcase built natively on Rune.",
    category: "Core Stack",
    status: "new",
    stackLayer: "ui",
    highlights: ["Shared Rust/Rune UI kit by Kit Langton"],
  },
  thorn: {
    name: "Thorn",
    tagline: "A package manager and build system with JavaScript recipes, written in Blood.",
    category: "Systems & Blood",
    status: "new",
    language: "Blood",
    stackLayer: "foundation",
    highlights: [
      "v0.3.14 — ~25× faster warm `thorn run` (~1.5ms), public Blood 0.0.19 toolchain & paired `anomalyco/thorn-packages` default registry",
      "Built in Blood by Dax Raad (@thdxr) with macOS/Linux & initial Windows amd64 support",
    ],
  },
  bpack: {
    name: "bpack",
    tagline: "Build Linux OCI container images from Dockerfiles in Blood — without Docker, BuildKit or a daemon.",
    category: "Systems & Blood",
    status: "new",
    language: "Blood",
    stackLayer: "foundation",
    highlights: ["Rootless single-binary Docker builder written in Blood (0.0.19 toolchain) by Dax Raad"],
  },
  casket: {
    name: "Casket",
    tagline: "Native build isolation for Linux and macOS, written in Blood.",
    category: "Systems & Blood",
    status: "new",
    language: "Blood",
    stackLayer: "foundation",
    highlights: ["v0.1.0 — sandboxed native build isolation written in Blood by Dax Raad"],
  },
  thermite: {
    name: "Thermite",
    tagline: "Infrastructure as code designed specifically for AI agents.",
    category: "Dev & Infra",
    status: "new",
    stackLayer: "infra",
    highlights: [
      "v0.0.7 — Psychoscript VM secret labels enforced in plugin drivers & automatic hardened S3 state bucket bootstrap by Dax Raad",
    ],
  },
  torpedo: {
    name: "Torpedo",
    tagline: "Connect securely to databases inside private VPCs with zero VPN setup.",
    category: "Dev & Infra",
    status: "active",
    stackLayer: "infra",
    highlights: ["116+ stars · Go VPC tunnel by Dax Raad"],
  },
  justice: {
    name: "Justice",
    tagline: "Paragraph justification engine and interactive typography playground.",
    category: "Creative & Media",
    status: "active",
    heroImage: "/assets/products/justice.png",
    logo: "/assets/logos/justice.svg",
    gallery: ["/assets/products/justice.png"],
    stackLayer: "ui",
    highlights: ["106+ stars · typographic layout engine by Kit Langton"],
  },
  knobs: {
    name: "Knobs",
    tagline: "Keyboard-first real-time tuning panels for React, Solid, DOM, and remote values.",
    category: "Creative & Media",
    status: "new",
    heroImage: "/assets/products/knobs.jpg",
    gallery: ["/assets/products/knobs.jpg"],
    stackLayer: "ui",
    highlights: ["794 commits by Kit Langton — instant parameter tweaking UI"],
  },
  radiant: {
    name: "Radiant",
    tagline: "Agent-native personal financial data hub with Plaid sync, non-destructive overlays, SQL & MCP.",
    category: "Agent Tools",
    status: "new",
    logo: "/assets/logos/radiant.svg",
    stackLayer: "apps",
    highlights: ["Plaid + SQL + MCP finance workspace by Dax Raad"],
  },
  furiten: {
    name: "Furiten",
    tagline: "Native Rust spaced-repetition flashcards app built for fast daily recall.",
    category: "Native Apps",
    status: "new",
    logo: "/assets/logos/furiten.svg",
    stackLayer: "apps",
    highlights: ["Built in Rust by Brendan Allan (@brendonovich)"],
  },
  jobmail: {
    name: "Jobmail",
    tagline: "File incoming job applications directly into Git via Cloudflare Email Routing + Workers.",
    category: "Dev & Infra",
    status: "new",
    heroImage: "/assets/products/jobmail.png",
    gallery: ["/assets/products/jobmail.png"],
    stackLayer: "infra",
    highlights: ["Commits emails & attachments straight to Git branches by Ryan Vogel"],
  },
  bank: {
    name: "Bank",
    tagline: "A tiny internal currency and ledger economy for your Slack workspace.",
    category: "Labs & Arcade",
    status: "experimental",
    heroImage: "/assets/products/bank.jpg",
    logo: "/assets/logos/bank-coin.png",
    gallery: ["/assets/products/bank.jpg"],
    homepage: "https://anoma.ly/labs/bank",
    stackLayer: "labs",
    highlights: ["Anomaly Labs Slack micro-economy by Dax Raad"],
  },
  fiend: {
    name: "Fiend",
    tagline: "Anomaly Labs experiment hosted at anoma.ly/labs/fiend.",
    category: "Labs & Arcade",
    status: "experimental",
    homepage: "https://anoma.ly/labs/fiend",
    stackLayer: "labs",
    highlights: ["Experimental Anomaly Labs drop by Dax Raad"],
  },
  blackout: {
    name: "BLACKOUT",
    tagline: "Top-down multiplayer stealth/office shooter in the browser — WebGPU, TypeScript & Cloudflare Durable Objects.",
    category: "Labs & Arcade",
    status: "experimental",
    featured: true,
    heroImage: "/assets/products/blackout.png",
    gallery: ["/assets/products/blackout.png", "/assets/products/blackout-env.png"],
    homepage: "https://anoma.ly/arcade/blackout/",
    stackLayer: "labs",
    highlights: ["Anomaly Arcade WebGPU multiplayer stealth game by Dax Raad"],
  },
};

// Non-repo or special Anomaly projects discovered from anoma.ly & X mega-swarm!
const EXTRA_PRODUCTS: ProductItem[] = [
  {
    slug: "blood-motion",
    name: "Blood Motion",
    tagline: "Programmatic 3D motion-graphics & VFX video engine in Blood, paired with Blender + Baku for agent-made launch films.",
    description:
      "Built inside Anomaly on top of Blood & WebGPU, Blood Motion enables AI agents (and OpenCode) to choreograph 3D camera rigs, character IK, typography, and launch films programmatically alongside Baku.",
    category: "Creative & Media",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Internal Preview",
    pushedAt: "2026-12-18T12:00:00Z",
    createdAt: "2026-12-05T00:00:00Z",
    homepage: "https://blood-lang.org",
    githubUrl: "https://github.com/anomalyco/blood",
    xUrl: "https://x.com/ryanvogel",
    builders: [
      { handle: "kitlangton", name: "Kit Langton" },
      { handle: "ryanvogel", name: "Ryan Vogel" },
      { handle: "Gsimone", name: "gsimone" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/demos/blood-motion.jpg"),
    gallery: [
      assetExists("/assets/demos/blood-motion.jpg"),
      assetExists("/assets/demos/blood-motion-blender.jpg"),
    ].filter(Boolean) as string[],
    video: assetExists("/assets/videos/blood-motion-demo.mp4"),
    highlights: [
      "Powers Anomaly's viral '100% made by opencode' 3D product launch videos",
      "Combines Blood GPU rendering, character IK, and Baku headless Blender",
    ],
    topics: ["blood", "vfx", "motion-graphics", "webgpu", "blender"],
    stackLayer: "apps",
  },
  {
    slug: "blood-cli-suite",
    name: "Blood CLI Suite & blood-tools",
    tagline: "Zero-unsafe Blood drop-in Unix tools (bgrep, bdu, bfd, bawk, bjq, bcsv, bdiff, bsort, btoml, bpm) + PATH-shim switcher.",
    description:
      "Kit Langton's suite of pure-Blood Unix power tools distributed via anomalyco/homebrew-tap and blood-lang.org, proving zero-unsafe systems performance with SHA-256 verified native binaries, `bpm` process manager, and the `blood-tools` PATH-shim switcher.",
    category: "Systems & Blood",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "v0.2.1",
    pushedAt: "2026-12-22T18:00:00Z",
    createdAt: "2026-12-11T00:00:00Z",
    homepage: "https://blood-lang.org/bgrep",
    githubUrl: "https://github.com/anomalyco/homebrew-tap",
    xUrl: "https://x.com/kitlangton",
    builders: [{ handle: "kitlangton", name: "Kit Langton" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/blood.png"),
    gallery: [assetExists("/assets/products/blood.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Ships bgrep, bdu, bfd, bawk, bjq, bcsv, bdiff, bsort, btoml & bpm in pure zero-unsafe Blood",
      "bgrep benchmarks 2.37× faster than ripgrep on 50 MB regex logs; bjq 15× faster than jq",
      "Includes `blood-tools` v0.2.1 PATH-shim switcher (`brew install anomalyco/tap/blood-tools`)",
    ],
    topics: ["blood", "cli", "homebrew", "systems", "benchmarks"],
    stackLayer: "foundation",
  },
  {
    slug: "rebase",
    name: "Rebase",
    tagline: "Live trivia. Real prizes. Featured #01 on anoma.ly under Anomaly Entertainment.",
    description:
      "Anomaly's live interactive trivia game show experience — featured as the #01 showcase card on anoma.ly with full-bleed motion design.",
    category: "Labs & Arcade",
    status: "active",
    featured: true,
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-15T00:00:00Z",
    createdAt: "2026-09-01T00:00:00Z",
    homepage: "https://rebase.tv",
    githubUrl: null,
    xUrl: "https://x.com/anomalyco",
    builders: [{ handle: "anomalyco", name: "Anomaly" }],
    wordmark: null,
    logo: assetExists("/assets/logos/rebase.png"),
    heroImage: assetExists("/assets/products/rebase.png"),
    gallery: [assetExists("/assets/products/rebase.png")].filter(Boolean) as string[],
    video: assetExists("/assets/brand/rebase-title.mp4"),
    highlights: [
      "Featured card 01 / Entertainment on anoma.ly",
      "Live interactive broadcasts at app.rebase.tv",
    ],
    topics: ["entertainment", "live", "trivia"],
    stackLayer: "labs",
  },
  {
    slug: "antarctica",
    name: "Antarctica Challenge",
    tagline: "A bike challenge at the edge of the world — featured #02 / Adventure on anoma.ly.",
    description:
      "Anomaly's wild real-world adventure project: biking at the South Pole, complete with custom Anomaly cold-weather gear and a shipping-container Antarctica simulator.",
    category: "Labs & Arcade",
    status: "active",
    featured: true,
    stars: 0,
    forks: 0,
    language: "IRL",
    license: null,
    latestRelease: "In Progress",
    pushedAt: "2026-12-10T00:00:00Z",
    createdAt: "2026-10-01T00:00:00Z",
    homepage: "https://anoma.ly",
    githubUrl: null,
    xUrl: "https://x.com/anomalyco/status/2125679879102579100",
    builders: [{ handle: "anomalyco", name: "Anomaly" }],
    wordmark: null,
    logo: assetExists("/assets/brand/icon-512.png"),
    heroImage: assetExists("/assets/brand/og-image.png"),
    gallery: [],
    video: assetExists("/assets/brand/antarctica-title.m4v"),
    highlights: [
      "Featured card 02 / Adventure on anoma.ly",
      "Custom Anomaly expedition jacket & South Pole bike challenge",
    ],
    topics: ["adventure", "irl", "expedition"],
    stackLayer: "labs",
  },
  {
    slug: "parabox",
    name: "Parabox (blood-gpu)",
    tagline: "Recursive Sokoban puzzle game built in blood-gpu + WebGPU by gsimone.",
    description:
      "An interactive Sokoban / spatial puzzle prototype showcasing Anomaly's blood-gpu rendering pipeline and real-time biome/water shaders.",
    category: "Labs & Arcade",
    status: "experimental",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Demo",
    pushedAt: "2026-12-17T00:00:00Z",
    createdAt: "2026-12-10T00:00:00Z",
    homepage: "https://github.com/gsimone",
    githubUrl: null,
    xUrl: "https://x.com/Gsimone",
    builders: [{ handle: "Gsimone", name: "gsimone" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/demos/parabox.jpg"),
    gallery: [assetExists("/assets/demos/parabox.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: ["Real-time blood-gpu game demo by @Gsimone"],
    topics: ["gamedev", "blood-gpu", "webgpu"],
    stackLayer: "labs",
  },
  {
    slug: "bon-voyage",
    name: "Bon Voyage",
    tagline: "Multiplayer travel game built by Sebastian Herrlinger (@kmdrfx) on the flight to the Anomaly offsite.",
    description:
      "A playful multiplayer web experience crafted mid-flight to Anomaly's company offsite and playable live at bonvoyage.game.",
    category: "Labs & Arcade",
    status: "experimental",
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-12T00:00:00Z",
    createdAt: "2026-12-01T00:00:00Z",
    homepage: "https://bonvoyage.game",
    githubUrl: null,
    xUrl: "https://x.com/kmdrfx",
    builders: [{ handle: "kmdrfx", name: "Sebastian Herrlinger" }],
    wordmark: null,
    logo: null,
    heroImage: null,
    gallery: [],
    video: null,
    highlights: ["Built on the plane to the Anomaly offsite by @kmdrfx"],
    topics: ["game", "multiplayer"],
    stackLayer: "labs",
  },
  // Newly discovered Anomaly team projects (Dec 20, 2026 X + GitHub + anoma.ly sweep)
  {
    slug: "bpsx",
    name: "bpsx",
    tagline: "Clean-room 32-bit PlayStation 1 emulator written in pure, zero-unsafe Blood — 117 KB gzipped WebAssembly + macOS.",
    description:
      "An MIT-licensed clean-room R3000A 32-bit disc console emulator written entirely in safe Blood with zero unsafe blocks and zero per-frame heap allocations. Ships an interactive 3D WebGL2 pop-open-lid console in the browser, an embeddable C11 library, a native macOS Metal/CoreAudio shell, and 3 built-in bare-metal 3D games (CRIMSON DROP, RED VECTOR, BLOOD VIGIL).",
    category: "Labs & Arcade",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "Web + macOS",
    pushedAt: "2026-12-19T23:33:00Z",
    createdAt: "2026-12-19T00:00:00Z",
    homepage: "https://psx.kitlangton.com/",
    githubUrl: null,
    xUrl: "https://x.com/kitlangton/status/2134431989038272753",
    builders: [{ handle: "kitlangton", name: "Kit Langton" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/bpsx.jpg"),
    gallery: [assetExists("/assets/products/bpsx.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "~117 KB gzipped WASM compiled from pure zero-unsafe Blood with 0 per-frame heap allocations",
      "Passes 55,000/55,000 SingleStepTests/r3000 CPU tests and 1,150/1,150 GTE tests",
      "Ships 3 original bare-metal 3D executables (CRIMSON DROP, RED VECTOR, BLOOD VIGIL) plus native macOS Metal shell",
    ],
    topics: ["blood", "emulator", "psx", "wasm", "webgl2"],
    stackLayer: "labs",
  },
  {
    slug: "blood-boy",
    name: "Blood Boy (bgba)",
    tagline: "Clean-room 32-bit Game Boy Advance emulator written in pure safe Blood — 66 KB gzipped WebAssembly + macOS.",
    description:
      "A clean-room 32-bit handheld (GBA) emulator written in pure Blood with zero unsafe blocks, compiling to a 207 KB WASM module (66 KB gzipped) using 2.4 MiB RAM. Playable in the browser or as a native macOS app with arbitrary ROMs and 3 original built-in games (Zero RC, Blood Ball, Blood Ware).",
    category: "Labs & Arcade",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "Web + macOS",
    pushedAt: "2026-12-19T08:00:00Z",
    createdAt: "2026-12-19T00:00:00Z",
    homepage: "https://gba.kitlangton.com/",
    githubUrl: null,
    xUrl: "https://x.com/kitlangton/status/2134204572772270321",
    builders: [{ handle: "kitlangton", name: "Kit Langton" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/blood-boy.jpg"),
    gallery: [assetExists("/assets/products/blood-boy.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "207 KB raw / 66 KB gzipped WebAssembly compiled from pure zero-unsafe Blood using 2.4 MiB RAM",
      "Ships as both interactive web handheld and native macOS app supporting arbitrary GBA ROMs",
      "Includes 3 original built-in games: Zero RC, Blood Ball, and Blood Ware",
    ],
    topics: ["blood", "emulator", "gba", "wasm"],
    stackLayer: "labs",
  },
  {
    slug: "anomaly-arcade",
    name: "Anomaly Arcade",
    tagline: "Multiplayer browser game portal at anoma.ly/arcade with shared accounts, friends, party lobbies & 8 games.",
    description:
      "Anomaly's browser gaming hub uniting shared player profiles, friend invites, and party lobbies across eight browser games: Blackout, Getaway (cops-and-robbers chase), Carrier (3D naval combat), Tank You Very Much (tank brawl), Battle Golf, Boom, Mechline (3D mech arena), and Sod Off (dig and destroy).",
    category: "Labs & Arcade",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-25T00:00:00Z",
    createdAt: "2026-11-15T00:00:00Z",
    homepage: "https://anoma.ly/arcade/",
    githubUrl: null,
    xUrl: "https://x.com/anomalyco",
    builders: [
      { handle: "anomalyco", name: "Anomaly" },
      { handle: "thdxr", name: "Dax Raad" },
    ],
    wordmark: null,
    logo: assetExists("/assets/brand/icon-512.png"),
    heroImage: assetExists("/assets/products/anomaly-arcade.webp"),
    gallery: [
      assetExists("/assets/products/anomaly-arcade.webp"),
      assetExists("/assets/products/anomaly-arcade-carrier.webp"),
      assetExists("/assets/products/anomaly-arcade-tank-you.webp"),
      assetExists("/assets/products/anomaly-arcade-battle-golf.webp"),
      assetExists("/assets/products/anomaly-arcade-sod-off.webp"),
      assetExists("/assets/products/anomaly-arcade-tank.jpg"),
    ].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Hosts 8 multiplayer browser games: Blackout, Getaway, Carrier, Tank You Very Much, Battle Golf, Boom, Mechline & Sod Off",
      "Shared Arcade accounts, friend search by @username, and party lobbies where friends follow the host",
      "Dogfoods Anomaly's own WebGPU pipelines and Knobs tuning panels live in the browser",
    ],
    topics: ["arcade", "webgpu", "multiplayer", "games"],
    stackLayer: "labs",
  },
  {
    slug: "opencode-console",
    name: "OpenCode Console & Go",
    tagline: "Anomaly's AI inference gateway (1Q+ tokens/mo), 34-model OpenCode Go subscriptions, personal spend alerts & enterprise SSO/SCIM.",
    description:
      "OpenCode Console is Anomaly's cloud platform serving over 1 quadrillion tokens/month across 30+ providers, 34-model flat-rate OpenCode Go subscriptions ($10/mo Go, $40/mo Go Plus, $20/seat Go Teams), personal email/Slack spend alerts, and enterprise team governance with Okta/Entra/Google SSO, SCIM, LiteLLM gateways, and usage policies.",
    category: "Flagship",
    status: "flagship",
    featured: true,
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-24T12:00:00Z",
    createdAt: "2026-10-10T00:00:00Z",
    homepage: "https://opencode.ai/console",
    githubUrl: null,
    xUrl: "https://x.com/fanjie/status/2128576826515607970",
    builders: [
      { handle: "fanjie", name: "Frank Wang" },
      { handle: "thdxr", name: "Dax Raad" },
      { handle: "jayair", name: "Jay V" },
      { handle: "alan__rice", name: "Alan Rice" },
      { handle: "vimtor", name: "Victor" },
      { handle: "MrMushrooooom", name: "Jack" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: assetExists("/assets/products/opencode-console.png"),
    gallery: [
      assetExists("/assets/products/opencode-console.png"),
      assetExists("/assets/demos/opencode-go.jpg"),
    ].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Serves 1 quadrillion+ tokens/month; OpenCode Go now includes 34 models (Kimi K3.2 Flash, SubQ Savant 1.4 & 1.5 — 106T promo tokens / 144.7K users)",
      "Shipped Personal Spend Alerts (Dec 22) via email, Slack DM & Management API v2 for budget limits, daily thresholds, and 3× spike alerts",
      "Enterprise workspace controls with Okta/Entra/Google SSO, SCIM, reservations, and named LiteLLM gateways",
    ],
    topics: ["opencode", "inference", "go", "enterprise", "gateway"],
    stackLayer: "flagship",
  },
  {
    slug: "opencode-data",
    name: "OpenCode Data",
    tagline: "Public real-time AI model usage rankings tracking 64T+ peak daily tokens, cache ratios & cost analytics across OpenCode.",
    description:
      "OpenCode Data is Anomaly's public analytics dashboard tracking which AI models developers actually use inside OpenCode. Updated hourly, it publishes live model leaderboards across 60T–64T daily token peaks, session costs, cache ratios, market share, and regional breakdowns.",
    category: "Dev & Infra",
    status: "active",
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: null,
    latestRelease: "Live",
    pushedAt: "2026-12-25T00:00:00Z",
    createdAt: "2026-11-26T00:00:00Z",
    homepage: "https://opencode.ai/data",
    githubUrl: null,
    xUrl: "https://x.com/thdxr/status/2135251188841173305",
    builders: [
      { handle: "opencode", name: "OpenCode" },
      { handle: "anomalyco", name: "Anomaly" },
      { handle: "MrMushrooooom", name: "Jack" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: assetExists("/assets/products/opencode-data.jpg"),
    gallery: [
      assetExists("/assets/products/opencode-data.jpg"),
      assetExists("/assets/demos/opencode-62t.jpg"),
    ].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Surged to 62T daily tokens on Dec 20 and a 64T peak on Dec 21 across 22M+ developers",
      "Publishes hourly open model leaderboards (DeepSeek V4.1 Flash, SubQ Savant 1.4, Muse Ember 1.1), cache hit ratios, and token costs",
      "One of OpenCode's four official core platform surfaces on opencode.ai",
    ],
    topics: ["opencode", "analytics", "models", "leaderboard"],
    stackLayer: "infra",
  },
  {
    slug: "opencode-ai",
    name: "@opencode/ai",
    tagline: "Unified multi-provider AI SDK across 38 language & media providers in TypeScript and Rust, plus Vercel AI SDK provider.",
    description:
      "@opencode/ai (npm) and opencode-ai (Cargo) provide one unified API to invoke language and media models and run tool-calling agent loops across 38 providers, paired with @opencode/ai-sdk-provider for Vercel AI SDK with per-response cost metadata.",
    category: "Core Stack",
    status: "new",
    stars: 0,
    forks: 0,
    language: "TypeScript",
    license: "MIT",
    latestRelease: null,
    pushedAt: "2026-12-09T15:59:53Z",
    createdAt: "2026-12-08T13:41:50Z",
    homepage: "https://opencode.ai/ai",
    githubUrl: "https://github.com/anomalyco/opencode-ai-sdk-provider",
    xUrl: null,
    builders: [
      { handle: "thdxr", name: "Dax Raad" },
      { handle: "opencode", name: "OpenCode" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: assetExists("/assets/products/opencode-sdk.webp"),
    gallery: [assetExists("/assets/products/opencode-sdk.webp")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Ships as both npm `@opencode/ai` and Cargo crate `opencode-ai` across 38 model providers",
      "Built-in `ai.loop()` agent runner with typed tools and media model support",
      "Companion `anomalyco/opencode-ai-sdk-provider` integrates OpenCode & Go directly with Vercel AI SDK",
    ],
    topics: ["opencode", "ai-sdk", "sdk", "typescript", "rust"],
    stackLayer: "runtime",
  },
  {
    slug: "opentui-index",
    name: "OpenTUI Package Index",
    tagline: "Official package directory and community registry powering opentui.com/packages.",
    description:
      "The official OpenTUI package index maintained under @anomalyco, cataloging terminal UI components, renderers, math/motion libraries, and plugins built on OpenTUI.",
    category: "Core Stack",
    status: "active",
    stars: 26,
    forks: 13,
    language: "MDX",
    license: null,
    latestRelease: null,
    pushedAt: "2026-12-20T02:23:09Z",
    createdAt: "2026-08-14T13:32:29Z",
    homepage: "https://opentui.com/packages",
    githubUrl: "https://github.com/anomalyco/opentui-index",
    xUrl: null,
    builders: [
      { handle: "anomalyco", name: "Anomaly" },
      { handle: "simonklee", name: "Simon Klee" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/opentui.svg"),
    heroImage: assetExists("/assets/products/opentui.png"),
    gallery: [assetExists("/assets/products/opentui.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Official @anomalyco registry powering opentui.com/packages",
      "Continuously updated with community and first-party OpenTUI components",
    ],
    topics: ["opentui", "registry", "tui"],
    stackLayer: "ui",
  },
  {
    slug: "blood-gpu",
    name: "blood-gpu",
    tagline: "Real-time WebGPU graphics & shader library written for Anomaly's Blood systems language.",
    description:
      "A real-time GPU rendering pipeline for Blood built by Gianmarco Simone (@Gsimone) and integrated into Blood Motion by Ryan Vogel (@ryanvogel), powering interactive games like Parabox and agent-rendered CGI launch films.",
    category: "Systems & Blood",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Internal Preview",
    pushedAt: "2026-12-17T00:00:00Z",
    createdAt: "2026-12-14T00:00:00Z",
    homepage: "https://blood-lang.org",
    githubUrl: null,
    xUrl: "https://x.com/ryanvogel/status/2132655630506680821",
    builders: [
      { handle: "Gsimone", name: "gsimone" },
      { handle: "ryanvogel", name: "Ryan Vogel" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/demos/parabox.jpg"),
    gallery: [assetExists("/assets/demos/parabox.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Real-time WebGPU rendering and custom shader support natively inside Blood",
      "Integrated into Blood Motion for VFX/launch videos and powers the Parabox puzzle demo",
    ],
    topics: ["blood", "webgpu", "graphics", "shaders"],
    stackLayer: "foundation",
  },
  {
    slug: "bpm",
    name: "bpm",
    tagline: "Interactive terminal process manager (sort, filter, navigate & signal) written in pure safe Blood via anomalyco/homebrew-tap.",
    description:
      "Shipped as prebuilt MIT-licensed binaries at anoma.ly/release/bpm via Anomaly's official Homebrew tap, bpm provides a fast interactive terminal process manager you can sort, filter, move through, and signal in pure safe Blood.",
    category: "Systems & Blood",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "v0.1.3",
    pushedAt: "2026-12-16T00:00:00Z",
    createdAt: "2026-12-16T00:00:00Z",
    homepage: "https://blood-lang.org",
    githubUrl: "https://github.com/anomalyco/homebrew-tap/blob/master/bpm.rb",
    xUrl: "https://x.com/kitlangton",
    builders: [
      { handle: "kitlangton", name: "Kit Langton" },
      { handle: "anomalyco", name: "Anomaly" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/blood.png"),
    gallery: [assetExists("/assets/products/blood.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "bpm v0.1.3: interactive safe-Blood process list for sorting, filtering, and signaling processes",
      "Prebuilt MIT binaries hosted on anoma.ly/release/bpm for macOS arm64 & Linux arm64/x64",
      "Distributed directly via `brew install anomalyco/tap/bpm`",
    ],
    topics: ["blood", "cli", "homebrew", "systems"],
    stackLayer: "foundation",
  },
  // Newly discovered Anomaly team & Blood launch-week projects (Dec 20–25, 2026 sweep)
  {
    slug: "bloom",
    name: "BLOOM",
    tagline: "DOOM shareware rewritten from scratch in a single Blood file — 34 KB WASM (16.7 KB Brotli) playable inside an X post.",
    description:
      "Ryan Vogel's clean-room DOOM engine written from scratch in one 2,359-line Blood file (`doom.blood`), compiling to a 34.7 KB WebAssembly module (16.7 KB Brotli) and a 7.6 KB zero-library HTML shell. Reads unmodified `doom1.wad` and plays all 9 Episode 1 maps with monsters, weapons, automap, SFX, music, and touch controls directly inline inside an X Player Card.",
    category: "Labs & Arcade",
    status: "new",
    featured: true,
    stars: 6,
    forks: 0,
    language: "Blood",
    license: "GPL-2.0",
    latestRelease: "Web + X Card",
    pushedAt: "2026-12-23T12:00:00Z",
    createdAt: "2026-12-23T00:00:00Z",
    homepage: "https://bloom.vogel.dev",
    githubUrl: "https://github.com/R44VC0RP/bloom",
    xUrl: "https://x.com/ryanvogel/status/2135532155027763220",
    builders: [{ handle: "ryanvogel", name: "Ryan Vogel" }],
    wordmark: null,
    logo: assetExists("/assets/logos/bloom.png"),
    heroImage: assetExists("/assets/products/bloom.png"),
    gallery: [
      assetExists("/assets/products/bloom.png"),
      assetExists("/assets/demos/bloom-play.gif"),
    ].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Complete DOOM engine in one 2,359-line Blood file compiling to 34 KB WASM (16.7 KB Brotli)",
      "Playable directly inside an X post via Twitter Player Card at bloom.vogel.dev/play",
      "Full Episode 1 (all 9 maps), keyboard/mouse + dual-thumb mobile touch controls",
    ],
    topics: ["blood", "doom", "wasm", "gamedev", "showcase"],
    stackLayer: "labs",
  },
  {
    slug: "blood-duo",
    name: "Blood Duo",
    tagline: "Clean-room Nintendo DS emulator written from scratch in Blood — 216 KB zero-import WASM in a 3D ruby glass shell.",
    description:
      "Adam Hearn's clean-room dual-screen Nintendo DS handheld emulator written from scratch in Blood (`bdual.wasm`, 216 KB zero-import WebAssembly), running locally in any WebGL2 browser inside an interactive 3D translucent ruby 'Blood Glass' shell with 4 themes and 6 bundled `.nds` games.",
    category: "Labs & Arcade",
    status: "new",
    featured: true,
    stars: 0,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "WebGL2 + WASM",
    pushedAt: "2026-12-22T22:00:00Z",
    createdAt: "2026-12-22T00:00:00Z",
    homepage: "https://ds.hearn.ai/",
    githubUrl: null,
    xUrl: "https://x.com/adamhearn/status/2135520547253747749",
    builders: [{ handle: "adamhearn", name: "Adam Hearn" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood-duo.png"),
    heroImage: assetExists("/assets/products/blood-duo.png"),
    gallery: [assetExists("/assets/products/blood-duo.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Clean-room Nintendo DS emulator compiled from Blood to 216 KB zero-import WebAssembly",
      "Interactive WebGL2 3D 'Blood Glass' shell with crimson, chalk, obsidian, and titanium themes",
      "Ships with 6 bundled .nds games, local ROM vault, and zero server uploads",
    ],
    topics: ["blood", "emulator", "nds", "wasm", "webgl2"],
    stackLayer: "labs",
  },
  {
    slug: "bloodshot",
    name: "Bloodshot",
    tagline: "Anomaly's agent-directed 3D VFX & compositing engine powering Hollywood-grade CGI shots without AI video models.",
    description:
      "Built by Ryan Vogel and gsimone alongside Baku, Blender, and OpenCode, Bloodshot composites custom-rendered 3D CGI into live-action footage directed via sketches and prompts rather than manual node graphs — powering the viral Blood launch teaser and 'cutting edge AI lab' VFX films (270k+ views), with a standalone camera-tracking & environment-mapping companion app in development.",
    category: "Creative & Media",
    status: "experimental",
    featured: true,
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Internal Preview",
    pushedAt: "2026-12-23T18:00:00Z",
    createdAt: "2026-12-21T00:00:00Z",
    homepage: null,
    githubUrl: null,
    xUrl: "https://x.com/ryanvogel/status/2135377512997822832",
    builders: [
      { handle: "ryanvogel", name: "Ryan Vogel" },
      { handle: "Gsimone", name: "gsimone" },
    ],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/bloodshot.jpg"),
    gallery: [
      assetExists("/assets/products/bloodshot.jpg"),
      assetExists("/assets/demos/bloodshot-vfx.jpg"),
      assetExists("/assets/demos/bloodshot-app.jpg"),
    ].filter(Boolean) as string[],
    video: assetExists("/assets/videos/bloodshot-vfx.mp4"),
    highlights: [
      "Composites custom 3D CGI + Baku/Blender scenes into live-action footage without video diffusion models",
      "Produced the Dec 22 Blood launch teaser and Anomaly 'cutting edge AI lab' VFX film (270k+ views)",
      "Companion standalone VFX, camera-tracking & environment-mapping app actively previewed Dec 22–23",
    ],
    topics: ["blood", "vfx", "compositing", "blender", "cgi"],
    stackLayer: "apps",
  },
  {
    slug: "sidetone",
    name: "Sidetone",
    tagline: "The Everything App for Developer Teams (renamed from Hark) — webhook alerts, agent approvals, Live Activities & iPhone mini apps.",
    description:
      "Ryan Vogel's MIT-licensed mobile & CLI command companion for developer teams (renamed from Hark to Sidetone on Dec 21–22), combining webhook notifications, coding-agent approval prompts, iOS Live Activities, on-call paging, and signed-in mini apps via `npm install -g sidetone` and `sidetone.page/mcp`.",
    category: "Native Apps",
    status: "new",
    stars: 263,
    forks: 30,
    language: "TypeScript",
    license: "MIT",
    latestRelease: "Live",
    pushedAt: "2026-12-22T15:00:00Z",
    createdAt: "2026-12-10T00:00:00Z",
    homepage: "https://sidetone.page",
    githubUrl: "https://github.com/R44VC0RP/sidetone",
    xUrl: "https://x.com/ryanvogel",
    builders: [{ handle: "ryanvogel", name: "Ryan Vogel" }],
    wordmark: null,
    logo: assetExists("/assets/logos/sidetone.svg"),
    heroImage: assetExists("/assets/products/sidetone.png"),
    gallery: [assetExists("/assets/products/sidetone.png")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "Renamed from Hark to Sidetone (Dec 21–22) with 263 GitHub stars under MIT license",
      "Unifies webhook notifications, agent approval prompts, iOS Live Activities, and on-call paging",
      "Ships CLI (`npm install -g sidetone`) and MCP server at `https://sidetone.page/mcp`",
    ],
    topics: ["ios", "notifications", "mcp", "devtools", "agents"],
    stackLayer: "apps",
  },
  {
    slug: "sunstring",
    name: "SUNSTRING: The Held Hour",
    tagline: "Native 120 FPS first-person magical archery game + 50-module 3D editor & shader/rigging studio in Blood + pure Metal 3.2.",
    description:
      "James Long's native macOS 3D game and in-engine studio (`Sunstring.app`, ~34 MB signed bundle) built in Blood 0.0.21 + pure AppKit/Metal 3.2 with zero SDL3 or Dawn. Includes 5 playable alpine/eclipse maps, 35 Blender/GLB assets, 50 built-in editor modules (visual MSL 3.2 shader graph, procedural SFX lab, 2D animation blendspace, light rig studio), and 1080p horde benchmarks hitting 68 FPS at 100,000 entities.",
    category: "Labs & Arcade",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "v15 (macOS Metal)",
    pushedAt: "2026-12-24T20:00:00Z",
    createdAt: "2026-12-24T00:00:00Z",
    homepage: "https://github.com/jlongster/sunstring",
    githubUrl: "https://github.com/jlongster/sunstring",
    xUrl: "https://x.com/jlongster/status/2135101506957570531",
    builders: [{ handle: "jlongster", name: "James Long" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "Built in Blood 0.0.21 + pure Metal 3.2 (zero SDL3/Dawn) hitting 132.9 FPS idle & 68 FPS at 100k entities",
      "Ships 50 in-engine editor modules: Visual MSL 3.2 Shader Graph, Procedural SFX Lab, 2D Blendspace & Light Rig Studio",
      "Includes 5 playable maps, 35 Blender/GLB assets, and 100/100 passing Blood tests",
    ],
    topics: ["blood", "metal", "gamedev", "3d", "macos"],
    stackLayer: "labs",
  },
  {
    slug: "blood-qbsp",
    name: "Blood QBSP",
    tagline: "Incremental Quake BSP29/BSP2 map compiler written 100% in Blood with collision hulls, parallel vis & bounced RGB lightmaps.",
    description:
      "Gianmarco Simone's single-process incremental Quake `.map` compiler written in 5,074 lines of pure Blood (0.0.20) for TrenchBroom mappers. Compiles geometry, beveled collision hulls, parallel PVS visibility, and diffuse-bounced RGB lightmaps (`.bsp` + `.lit`) in one `--watch` daemon with leak-safe rollback.",
    category: "Systems & Blood",
    status: "new",
    stars: 1,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Blood 0.0.20",
    pushedAt: "2026-12-23T18:00:00Z",
    createdAt: "2026-12-23T00:00:00Z",
    homepage: "https://github.com/gsimone/blood-qbsp",
    githubUrl: "https://github.com/gsimone/blood-qbsp",
    xUrl: "https://x.com/Gsimone",
    builders: [{ handle: "Gsimone", name: "gsimone" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood-qbsp.svg"),
    heroImage: assetExists("/assets/products/blood-qbsp.jpg"),
    gallery: [assetExists("/assets/products/blood-qbsp.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "100% pure Blood (5,074 lines across 29 files) supporting Classic Quake & Valve 220 BSP29/BSP2 maps",
      "Live incremental `--watch` mode reuses unchanged BSP nodes, portals, vis, and light samples on save",
      "Generates colored RGB lightmaps (.lit) with diffuse bounce and leak-safe rollback",
    ],
    topics: ["blood", "quake", "bsp", "compiler", "gamedev"],
    stackLayer: "foundation",
  },
  {
    slug: "taskmgr-blood",
    name: "taskmgr-blood",
    tagline: "Native Windows 11 Task Manager replica in Blood (`pkg/ui`) with zero GPU DLLs — 10× faster launch & 2.5× lower RAM.",
    description:
      "Luke Parker's drop-in native Windows 11 Task Manager replica built in 10,624 lines of Blood (`pkg/ui`) paired with a software GDI DIB + DirectWrite CPU renderer (zero GPU DLLs). Covers all 8 Task Manager tabs at 63.5 ms window creation (vs 630.3 ms stock), 36.4 MB RAM (vs 89.5 MB), and a 1.65 MiB binary.",
    category: "Native Apps",
    status: "new",
    stars: 0,
    forks: 0,
    language: "Blood",
    license: null,
    latestRelease: "Windows 11",
    pushedAt: "2026-12-24T12:00:00Z",
    createdAt: "2026-12-24T00:00:00Z",
    homepage: "https://github.com/Hona/taskmgr-blood",
    githubUrl: "https://github.com/Hona/taskmgr-blood",
    xUrl: "https://x.com/LukeParkerDev/status/2134887636380901483",
    builders: [{ handle: "LukeParkerDev", name: "Luke Parker" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/taskmgr-blood.jpg"),
    gallery: [assetExists("/assets/products/taskmgr-blood.jpg")].filter(Boolean) as string[],
    video: null,
    highlights: [
      "9.9× faster window creation (63.5 ms vs 630.3 ms) and 6.8× faster first paint vs stock Windows 11 Task Manager",
      "Uses 36.4 MB RAM (vs 89.5 MB) and a 1.65 MiB binary with zero GPU DLL dependencies",
      "Implements all 8 Task Manager tabs in 10,624 lines of Blood via `pkg/ui` + CPU GDI/DirectWrite backend",
    ],
    topics: ["blood", "windows", "native-ui", "systems"],
    stackLayer: "apps",
  },
  {
    slug: "btorrent",
    name: "btorrent",
    tagline: "Full libtorrent-class BitTorrent library rewritten in pure Blood — cuts Torrential RAM from 362 MB to 30 MB.",
    description:
      "Shoubhit Dash's pure-Blood BitTorrent engine (155,898 lines of Blood, targeting libtorrent 2.1.2 feature parity with zero C/C++). Shipping inside Torrential v0.9.0 (184★, 106K lines of Blood), it slashed peak download RAM from 362 MB to 30 MB and shrank the app binary from 34 MB to 12.5 MB.",
    category: "Systems & Blood",
    status: "new",
    stars: 61,
    forks: 0,
    language: "Blood",
    license: "MIT",
    latestRelease: "v0.1.0",
    pushedAt: "2026-12-25T00:00:00Z",
    createdAt: "2026-12-23T00:00:00Z",
    homepage: "https://github.com/nexxeln/btorrent",
    githubUrl: "https://github.com/nexxeln/btorrent",
    xUrl: "https://x.com/nexxeln/status/2136012481235755095",
    builders: [{ handle: "nexxeln", name: "Shoubhit Dash" }],
    wordmark: null,
    logo: assetExists("/assets/logos/blood.svg"),
    heroImage: assetExists("/assets/products/btorrent.jpg"),
    gallery: [
      assetExists("/assets/products/btorrent.jpg"),
      assetExists("/assets/demos/torrential-home.webp"),
    ].filter(Boolean) as string[],
    video: null,
    highlights: [
      "155,898 lines of pure Blood targeting libtorrent 2.1.2 feature parity with zero C/C++",
      "Powers Torrential v0.9.0 (184★), cutting peak download RAM 362 → 30 MB and binary size 34 → 12.5 MB",
      "Built in ~14 hours by a 46-agent swarm on Blood launch week",
    ],
    topics: ["blood", "bittorrent", "networking", "systems"],
    stackLayer: "foundation",
  },
  {
    slug: "opencode-boxes",
    name: "opencode-boxes",
    tagline: "OpenCode plugin to lease a fleet of worker machines to agents — verified with Tear MBT & live Rune desktop panel.",
    description:
      "James Long's OpenCode plugin exposing a `boxes` tool namespace (`boxes.pick`, `boxes.claim`, `boxes.release`, `boxes.list`) for exclusive or read-only worker-machine leases with SQLite state, heartbeats, wait queues, stale worktree GC, a live Rune desktop panel, and Tear model-based verification (`mbt/fleet.tear.ts`).",
    category: "Agent Tools",
    status: "new",
    stars: 4,
    forks: 0,
    language: "TypeScript",
    license: "MIT",
    latestRelease: "Plugin",
    pushedAt: "2026-12-22T18:00:00Z",
    createdAt: "2026-12-14T00:00:00Z",
    homepage: "https://github.com/jlongster/opencode-boxes",
    githubUrl: "https://github.com/jlongster/opencode-boxes",
    xUrl: "https://x.com/jlongster",
    builders: [{ handle: "jlongster", name: "James Long" }],
    wordmark: null,
    logo: assetExists("/assets/logos/opencode.png"),
    heroImage: null,
    gallery: [],
    video: null,
    highlights: [
      "Leases paired OpenCode worker machines with exclusive/read-only locks, heartbeats & wait queues",
      "Includes a live Rune desktop panel (`rune/`) for real-time fleet status",
      "Verified with a Tear model-based test specification (`mbt/fleet.tear.ts`)",
    ],
    topics: ["opencode", "plugin", "fleet", "tear", "rune"],
    stackLayer: "runtime",
  },
];

// Build ProductItem list from github_and_sites.json for all curated slugs
const ghBySlug = new Map<string, any>();
for (const p of ghData.products || []) {
  ghBySlug.set(p.slug, p);
}

const products: ProductItem[] = [];
for (const [slug, meta] of Object.entries(PRODUCT_META)) {
  const gh = ghBySlug.get(slug);
  if (!gh) continue;

  const humanContribs: BuilderCredit[] = [];
  const seenHandles = new Set<string>();

  for (const c of gh.human_contributors_top5 || gh.contributors_top3 || []) {
    if (!c || c.type === "Bot" || String(c.login).includes("[bot]")) continue;
    const mappedHandle = GITHUB_TO_X[c.login] || c.twitter_username || c.login;
    const key = mappedHandle.toLowerCase();
    if (seenHandles.has(key)) continue;
    seenHandles.add(key);
    const curated = CURATED_BUILDERS[mappedHandle];
    humanContribs.push({
      handle: curated ? mappedHandle : mappedHandle,
      name: curated?.name || c.name || c.login,
      commits: c.contributions,
    });
    if (humanContribs.length >= 4) break;
  }

  for (const extra of meta.extraBuilders || []) {
    if (!seenHandles.has(extra.toLowerCase())) {
      seenHandles.add(extra.toLowerCase());
      humanContribs.push({
        handle: extra,
        name: CURATED_BUILDERS[extra]?.name || extra,
      });
    }
  }

  const ghLocalLogo = gh.local_assets?.logo || gh.local_assets?.icon || null;
  const ghLocalHero = gh.local_assets?.og || gh.local_assets?.hero || gh.local_assets?.screenshot || null;

  const wordmark =
    assetExists(meta.wordmark) ||
    assetExists(`/assets/wordmarks/${slug}.svg`) ||
    assetExists(`/assets/wordmarks/${slug}.png`);
  const logo = assetExists(meta.logo) || assetExists(ghLocalLogo) || assetExists(`/assets/logos/${slug}.svg`) || assetExists(`/assets/logos/${slug}.png`);
  const heroImage =
    assetExists(meta.heroImage) ||
    assetExists(ghLocalHero) ||
    assetExists(`/assets/products/${slug}.png`) ||
    assetExists(`/assets/products/${slug}.jpg`) ||
    assetExists(`/assets/products/${slug}.webp`) ||
    assetExists(`/assets/products/${slug}.gif`);

  const gallerySet = new Set<string>();
  if (heroImage) gallerySet.add(heroImage);
  for (const g of meta.gallery || []) {
    const ok = assetExists(g);
    if (ok) gallerySet.add(ok);
  }
  for (const val of Object.values(gh.local_assets || {})) {
    if (typeof val === "string" && val.includes("/products/")) {
      const ok = assetExists(val);
      if (ok) gallerySet.add(ok);
    }
  }

  const video = assetExists(meta.video);
  const homepage = meta.homepage || (gh.homepage && gh.homepage !== "-" ? (gh.homepage.startsWith("http") ? gh.homepage : `https://${gh.homepage}`) : null);

  let status: ProductStatus = meta.status || "active";
  if (gh.archived) status = "archived";

  const cleanDesc =
    meta.description ||
    gh.description ||
    meta.tagline ||
    `${meta.name || slug} by Anomaly.`;

  products.push({
    slug,
    name: meta.name || slug,
    tagline: meta.tagline || cleanDesc,
    description: cleanDesc,
    category: meta.category,
    status,
    featured: Boolean(meta.featured),
    stars: gh.stars || 0,
    forks: gh.forks_count || 0,
    language: meta.language || gh.language || "Rust",
    license: gh.license || null,
    latestRelease: gh.latest_release?.tag_name || null,
    pushedAt: gh.pushed_at || gh.updated_at || "2026-12-18T00:00:00Z",
    createdAt: gh.created_at || "2026-01-01T00:00:00Z",
    homepage,
    githubUrl: gh.html_url || null,
    xUrl: meta.xUrl || null,
    builders: humanContribs,
    wordmark,
    logo,
    heroImage,
    gallery: Array.from(gallerySet),
    video,
    highlights: meta.highlights || [],
    topics: gh.topics || [],
    stackLayer: meta.stackLayer,
  });
}

for (const extra of EXTRA_PRODUCTS) {
  if (!products.some((p) => p.slug === extra.slug)) {
    products.push(extra);
  }
}

// Sort products: featured & stars & recency weighted cleanly (default order is flagship + high signal)
products.sort((a, b) => {
  if (a.slug === "opencode") return -1;
  if (b.slug === "opencode") return 1;
  if (a.featured && !b.featured) return -1;
  if (!a.featured && b.featured) return 1;
  return b.stars - a.stars;
});

// Helper to match product slug from dispatch text/productName
const SLUG_KEYWORDS: Array<[string, RegExp]> = [
  ["darkline", /\bdarkline\b/i],
  ["baku", /\bbaku\b/i],
  ["bpsx", /\bbpsx\b|psx\.kitlangton/i],
  ["blood-boy", /\b(blood\s*boy|bgba)\b|gba\.kitlangton/i],
  ["blood-duo", /\bblood\s*duo\b|ds\.hearn\.ai/i],
  ["blood-watch", /\bblood[\s-]?watch\b/i],
  ["blood-benchmarks", /\bblood[\s-]?benchmarks?\b/i],
  ["blood-qbsp", /\bblood[\s-]?qbsp\b/i],
  ["bloodshot", /\bbloodshot\b/i],
  ["bloom", /\bbloom\b|bloom\.vogel\.dev/i],
  ["taskmgr-blood", /\btaskmgr[\s-]?blood\b|task\s*manager/i],
  ["sunstring", /\bsunstring\b/i],
  ["btorrent", /\b(btorrent|torrential)\b/i],
  ["sidetone", /\b(sidetone|hark)\b/i],
  ["opencode-boxes", /\bopencode[\s-]?boxes\b/i],
  ["blood-gpu", /\bblood[\s-]?gpu\b/i],
  ["bpm", /\bbpm\b/i],
  ["blood-motion", /\bblood[\s-]?motion\b/i],
  ["blood-cli-suite", /\b(bgrep|bdu|bfd|bawk|bjq|blood-tools|bcsv|bdiff|bsort|btoml)\b/i],
  ["blood", /\bblood\b/i],
  ["anomaly-arcade", /\b(anomaly arcade|getaway|tank you very much|mechline|battle golf|sod off)\b/i],
  ["opencode-data", /\bopencode\.ai\/data\b|\bopencode data\b/i],
  ["opencode-console", /\bopencode\s+(console|go|api)\b/i],
  ["opencode-ai", /@opencode\/ai|opencode-ai-sdk-provider/i],
  ["tear", /\btear\b/i],
  ["psychoscript", /\b(psychoscript|normalscript|codemode|code\s*mode)\b/i],
  ["openmono", /\bopenmono\b/i],
  ["nightmail", /\bnightmail\b/i],
  ["isocast", /\bisocast\b/i],
  ["spaceman", /\bspaceman\b/i],
  ["hokum", /\bhokum\b/i],
  ["crypt", /\bcrypt\b/i],
  ["strobe", /\bstrobe\b/i],
  ["textjs", /\b(textjs|devtools)\b/i],
  ["deadbolt", /\bdeadbolt\b/i],
  ["wrath", /\bwrath\b/i],
  ["grim", /\bgrim\b/i],
  ["clip", /\bclip\b/i],
  ["flicks", /\bflicks\b/i],
  ["graft", /\bgraft\b/i],
  ["bellhop", /\bbellhop\b/i],
  ["phonecall", /\bphonecall\b/i],
  ["furiten", /\bfuriten\b/i],
  ["knobs", /\bknobs\b/i],
  ["justice", /\bjustice\b/i],
  ["blackout", /\bblackout\b/i],
  ["parabox", /\bparabox\b/i],
  ["bon-voyage", /\bbon\s*voyage\b/i],
  ["rebase", /\brebase\b/i],
  ["antarctica", /\b(antarctica|south pole)\b/i],
  ["opentui", /\bopentui\b/i],
  ["rune", /\b(rune|rune-updater)\b/i],
  ["hex", /\bhex\b/i],
  ["browse", /\bbrowse\b/i],
  ["models.dev", /\bmodels\.dev\b/i],
  ["openauth", /\bopenauth\b/i],
  ["sst", /\bsst\b/i],
  ["opencode-mobile", /\bopencode\s+(mobile|ios|android)\b/i],
  ["opencode", /\bopencode\b/i],
];

function inferProductSlug(productName: string, summary: string): string | null {
  for (const [slug, rx] of SLUG_KEYWORDS) {
    if (rx.test(productName)) return slug;
  }
  for (const [slug, rx] of SLUG_KEYWORDS) {
    if (rx.test(summary)) return slug;
  }
  return null;
}

const productBySlug = new Map(products.map((p) => [p.slug, p]));

// Collect ALL X accounts & dispatches across the X worker JSONs (oldest -> newest so dec25Data wins on profile metrics)
const allXAccounts: any[] = [
  ...(engData.accounts || []),
  ...(labsData.accounts || []),
  ...(foundersData.accounts || []),
  ...(dec20Data.accounts || []),
  ...(dec25Data.accounts || []),
];

const xAccountByHandle = new Map<string, any>();
for (const a of allXAccounts) {
  const h = String(a.handle || "").replace(/^@/, "");
  if (!h) continue;
  const key = h.toLowerCase();
  const prev = xAccountByHandle.get(key) || {};
  xAccountByHandle.set(key, {
    ...prev,
    ...a,
    followerCount: a.followerCount ?? prev.followerCount,
    bio: a.bio || prev.bio,
    website: a.website || prev.website,
    location: a.location || prev.location,
  });
}

const dispatches: DispatchItem[] = [];
const seenTweetUrls = new Set<string>();

function addDispatch(item: Omit<DispatchItem, "id">) {
  const key = (item.tweetUrl || `${item.builderHandle}:${item.date}:${item.summary.slice(0, 40)}`).toLowerCase();
  if (seenTweetUrls.has(key)) return;
  seenTweetUrls.add(key);
  dispatches.push({
    ...item,
    id: `disp-${dispatches.length + 1}`,
  });
}

// Add key @anomalyco official dispatches we directly verified via Aside MCP
const OFFICIAL_ANOMALY_DISPATCHES: Array<{
  date: string;
  productSlug: string | null;
  productName: string;
  summary: string;
  tweetUrl: string;
  mediaType: "video" | "image" | "none";
  thumbnail?: string;
  video?: string;
}> = [
  {
    date: "2026-12-23",
    productSlug: "blood",
    productName: "Blood (Public Launch)",
    summary: "Officially amplified Kit Langton's Blood public launch film ('BLOOD', 1.64M+ views) as Blood surged past 10.7k GitHub stars and #1 on Hacker News.",
    tweetUrl: "https://x.com/anomalyco/status/2135558064417730569",
    mediaType: "video",
    thumbnail: "/assets/products/blood-card.png",
    video: "/assets/videos/blood-launch.mp4",
  },
  {
    date: "2026-12-22",
    productSlug: "hex",
    productName: "Hex Annotate",
    summary: "Officially announced the interactive Hex Annotate microsite (anoma.ly/hex/annotate/) — draw on screen while speaking to send marked contact sheets and transcripts straight into OpenCode ('we shipped this 3 weeks ago and forgot to post it').",
    tweetUrl: "https://x.com/anomalyco/status/2135216913902919959",
    mediaType: "image",
    thumbnail: "/assets/demos/hex-annotate.png",
  },
  {
    date: "2026-12-22",
    productSlug: "blood",
    productName: "Blood — Tomorrow Teaser",
    summary: "'tomorrow' — 20.6s 3D VFX countdown teaser film for Blood's public launch, produced with OpenCode + Baku + Blender + Bloodshot.",
    tweetUrl: "https://x.com/anomalyco/status/2135188979251351613",
    mediaType: "video",
    thumbnail: "/assets/demos/blood-teaser-poster.jpg",
    video: "/assets/videos/blood-teaser.mp4",
  },
  {
    date: "2026-12-18",
    productSlug: "darkline",
    productName: "Darkline",
    summary: "darkline is now open source — a 100% free native PDF viewer and editor working across macOS, Linux, Windows, Web & MCP. Seeya Adobe.",
    tweetUrl: "https://x.com/anomalyco/status/2133918292561789087",
    mediaType: "video",
    thumbnail: "/assets/products/darkline.png",
    video: "/assets/videos/darkline-launch.mp4",
  },
  {
    date: "2026-12-17",
    productSlug: "opencode",
    productName: "OpenCode Desktop (Rune)",
    summary: "No more Electron! OpenCode Desktop has been rewritten from scratch in Rust on Rune to be 100% native across macOS, Windows, and Linux.",
    tweetUrl: "https://x.com/anomalyco/status/2133566358075904294",
    mediaType: "video",
    thumbnail: "/assets/demos/opencode-desktop-dec17.jpg",
    video: "/assets/videos/opencode-rune-clip.mp4",
  },
  {
    date: "2026-12-17",
    productSlug: "opencode",
    productName: "GPT-6.3 Astra Moon Landing Enhancement",
    summary: "Used GPT-6.3 Astra inside Anomaly tooling to enhance original Apollo moon landing footage and extract astronaut audio conversations.",
    tweetUrl: "https://x.com/anomalyco/status/2133674329522991115",
    mediaType: "video",
    thumbnail: "/assets/brand/og-image.png",
  },
  {
    date: "2026-12-14",
    productSlug: "baku",
    productName: "Baku v0.6.1 / v0.7",
    summary: "Baku on Windows + multi-agent production niceties, native GPU fluid simulation, and cross-OS P2P Cycles render farms.",
    tweetUrl: "https://x.com/anomalyco/status/2132539204752347305",
    mediaType: "video",
    thumbnail: "/assets/demos/baku-fluid.jpg",
    video: "/assets/videos/baku-launch.mp4",
  },
  {
    date: "2026-12-12",
    productSlug: "baku",
    productName: "Baku",
    summary: "Meet Baku — warm, headless Blender for AI agents with snapshots, exact rollback, and Psychoscript bpy API (no Python).",
    tweetUrl: "https://x.com/anomalyco/status/2131826451477320068",
    mediaType: "video",
    thumbnail: "/assets/demos/baku-demo.jpg",
    video: "/assets/videos/baku-launch.mp4",
  },
  {
    date: "2026-12-11",
    productSlug: "blood",
    productName: "Blood",
    summary: "First blood — Kit Langton unveils Blood, Anomaly's zero-unsafe systems language with algebraic effects & self-hosting compiler.",
    tweetUrl: "https://x.com/anomalyco/status/2131452152216248737",
    mediaType: "video",
    thumbnail: "/assets/products/blood.png",
    video: "/assets/videos/blood-motion-demo.mp4",
  },
  {
    date: "2026-12-11",
    productSlug: "opencode",
    productName: "OpenCode Go Gifting",
    summary: "You can now gift OpenCode Go subscriptions ($10/mo for $100+ inference value) directly to other builders.",
    tweetUrl: "https://x.com/anomalyco/status/2131442553320853782",
    mediaType: "video",
    thumbnail: "/assets/demos/opencode-go.jpg",
  },
  {
    date: "2026-12-10",
    productSlug: "tear",
    productName: "Tear",
    summary: "Tear is now open source — runs your program in deterministic simulated environments under fault injection to catch concurrency bugs.",
    tweetUrl: "https://x.com/anomalyco/status/2131079724319506701",
    mediaType: "video",
    thumbnail: "/assets/demos/tear-demo.jpg",
    video: "/assets/videos/tear-launch.mp4",
  },
  {
    date: "2026-12-09",
    productSlug: "hex",
    productName: "Hex 100K DAU",
    summary: "Hex local voice dictation hits 100,000 daily active users and ships a tiny built-in local autocorrect cleanup model.",
    tweetUrl: "https://x.com/anomalyco/status/2130768595273560560",
    mediaType: "image",
    thumbnail: "/assets/products/hex-hero.webp",
  },
  {
    date: "2026-12-01",
    productSlug: "openmono",
    productName: "OpenMono",
    summary: "O P E N M O N O — Anomaly releases its open-source 90-style monospace font family for code and terminals under SIL OFL 1.1.",
    tweetUrl: "https://x.com/anomalyco/status/2127905395503251521",
    mediaType: "video",
    thumbnail: "/assets/products/openmono-cover.png",
    video: "/assets/videos/openmono-launch.mp4",
  },
];

for (const d of OFFICIAL_ANOMALY_DISPATCHES) {
  addDispatch({
    date: d.date,
    builderHandle: "anomalyco",
    builderName: "Anomaly",
    builderAvatar: assetExists("/assets/avatars/anomalyco.jpg") || "/assets/brand/icon-512.png",
    productSlug: d.productSlug,
    productName: d.productName,
    summary: d.summary,
    tweetUrl: d.tweetUrl,
    externalLinks: [],
    mediaType: d.mediaType,
    thumbnail: assetExists(d.thumbnail),
    video: assetExists(d.video),
  });
}

// Parse all posts/products from the 3 X worker JSONs
for (const acct of allXAccounts) {
  const rawHandle = String(acct.handle || "").replace(/^@/, "");
  if (!rawHandle) continue;
  const curated = CURATED_BUILDERS[rawHandle] || CURATED_BUILDERS[Object.keys(CURATED_BUILDERS).find((k) => k.toLowerCase() === rawHandle.toLowerCase()) || ""];
  const canonicalHandle = Object.keys(CURATED_BUILDERS).find((k) => k.toLowerCase() === rawHandle.toLowerCase()) || rawHandle;
  const avatar = assetExists(`/assets/avatars/${canonicalHandle}.jpg`) || assetExists(`/assets/avatars/${rawHandle}.jpg`) || "/assets/brand/icon-512.png";
  const entries = acct.posts || acct.products || [];

  for (const e of entries) {
    const summary = String(e.summary || "").trim();
    if (!summary || summary.length < 12) continue;
    const productName = String(e.productName || "Anomaly Update").trim();
    const date = String(e.date || "2026-12-01").slice(0, 10);
    const tweetUrl = String(e.tweetUrl || `https://x.com/${canonicalHandle}`);
    const slug = inferProductSlug(productName, summary);
    const prod = slug ? productBySlug.get(slug) : null;

    const mediaType: "video" | "image" | "none" =
      e.mediaType === "video"
        ? "video"
        : e.mediaType === "image"
          ? "image"
          : "none";

    addDispatch({
      date,
      builderHandle: canonicalHandle,
      builderName: curated?.name || acct.realName || acct.displayName || canonicalHandle,
      builderAvatar: avatar,
      productSlug: slug,
      productName,
      summary,
      tweetUrl,
      externalLinks: Array.isArray(e.externalLinks) ? e.externalLinks.filter((u: any) => typeof u === "string" && u.startsWith("http")) : [],
      mediaType,
      thumbnail: prod?.heroImage || null,
      video: e.mediaType === "video" ? prod?.video || null : null,
    });
  }
}

// Sort dispatches newest-first
dispatches.sort((a, b) => b.date.localeCompare(a.date));

// Build Builders Roster
const builders: BuilderProfile[] = [];
for (const [handle, info] of Object.entries(CURATED_BUILDERS)) {
  const xAcct = xAccountByHandle.get(handle.toLowerCase());
  const ghLogin = info.githubLogin || X_TO_GITHUB[handle.toLowerCase()] || null;
  const ghProfile = ghLogin ? ghData.contributor_profiles?.[ghLogin] : null;
  const avatar = assetExists(`/assets/avatars/${handle}.jpg`) || "/assets/brand/icon-512.png";

  const ownedProducts = products
    .filter((p) => p.builders.some((b) => b.handle.toLowerCase() === handle.toLowerCase()))
    .map((p) => p.slug);

  const postCount = dispatches.filter((d) => d.builderHandle.toLowerCase() === handle.toLowerCase()).length;

  let followers: number | null = null;
  if (xAcct?.followerCount != null) {
    const raw = String(xAcct.followerCount).trim();
    const firstMatch = raw.match(/([\d,.]+)\s*([kKmM])?/);
    if (firstMatch) {
      let num = Number(firstMatch[1].replace(/,/g, ""));
      const suffix = (firstMatch[2] || "").toLowerCase();
      if (suffix === "k") num *= 1000;
      else if (suffix === "m") num *= 1000000;
      if (!Number.isNaN(num) && num > 0) followers = Math.round(num);
    }
  }
  if (handle === "anomalyco" && followers == null) followers = 32201;
  if (handle === "opencode" && followers == null) followers = 261872;
  if (handle === "blood_lang" && followers == null) followers = 14243;

  builders.push({
    handle,
    githubLogin: ghLogin,
    name: info.name,
    role: info.role,
    bio: info.bioOverride || xAcct?.bio || ghProfile?.bio || info.role,
    avatar,
    followers,
    website: xAcct?.website || ghProfile?.blog || null,
    location: xAcct?.location || null,
    xUrl: info.noX ? null : `https://x.com/${info.xHandleOverride || handle}`,
    githubUrl: ghLogin ? `https://github.com/${ghLogin}` : handle === "anomalyco" ? "https://github.com/anomalyco" : handle === "blood_lang" ? "https://github.com/anomalyco/blood" : null,
    productSlugs: ownedProducts,
    postCount,
    isOrg: info.isOrg,
  });
}

// Build Media Vault
const mediaVault: MediaAssetItem[] = [];
const seenSrc = new Set<string>();

function addMedia(item: Omit<MediaAssetItem, "id">) {
  if (!assetExists(item.src) || seenSrc.has(item.src)) return;
  seenSrc.add(item.src);
  mediaVault.push({ ...item, id: `media-${mediaVault.length + 1}` });
}

// 1. Videos first!
const VIDEO_ITEMS: Array<{ title: string; subtitle: string; productSlug: string; src: string; poster: string }> = [
  {
    title: "Blood — Official Public Launch Film",
    subtitle: "Zero-unsafe self-hosting systems language launch by Kit Langton (1.64M+ views · 10.7k★ in 72h) · Dec 22, 2026",
    productSlug: "blood",
    src: "/assets/videos/blood-launch.mp4",
    poster: "/assets/products/blood-card.png",
  },
  {
    title: "Blood — 'Tomorrow' 3D VFX Countdown Teaser",
    subtitle: "Produced with OpenCode + Baku + Blender + Bloodshot ahead of Blood public launch · Dec 22, 2026",
    productSlug: "blood",
    src: "/assets/videos/blood-teaser.mp4",
    poster: "/assets/demos/blood-teaser-poster.jpg",
  },
  {
    title: "Bloodshot — Inside Anomaly's Cutting-Edge AI Lab",
    subtitle: "Hollywood-grade 3D VFX & compositing film directed by Ryan Vogel + gsimone (270k+ views) · Dec 22, 2026",
    productSlug: "bloodshot",
    src: "/assets/videos/bloodshot-vfx.mp4",
    poster: "/assets/products/bloodshot.jpg",
  },
  {
    title: "Darkline Open Source Launch",
    subtitle: "Free native PDF viewer & editor across macOS, Linux, Windows, Web & MCP · Dec 18, 2026",
    productSlug: "darkline",
    src: "/assets/videos/darkline-launch.mp4",
    poster: "/assets/products/darkline.png",
  },
  {
    title: "Baku — Headless Blender for Agents",
    subtitle: "Warm daemon, Psychoscript bpy API, GPU fluid sim & snapshots · Dec 12, 2026",
    productSlug: "baku",
    src: "/assets/videos/baku-launch.mp4",
    poster: "/assets/demos/baku-demo.jpg",
  },
  {
    title: "Blood Motion — 3D / VFX Engine",
    subtitle: "100% agent-choreographed 3D launch film pipeline in Blood + Blender",
    productSlug: "blood-motion",
    src: "/assets/videos/blood-motion-demo.mp4",
    poster: "/assets/demos/blood-motion.jpg",
  },
  {
    title: "Tear — Deterministic Simulation Testing",
    subtitle: "Model-based fault-injection verification for agent-written systems · Dec 10, 2026",
    productSlug: "tear",
    src: "/assets/videos/tear-launch.mp4",
    poster: "/assets/demos/tear-demo.jpg",
  },
  {
    title: "OpenMono — 90-Style Monospace Typeface",
    subtitle: "Open-source font family designed by David Hill, voiced by Kit Langton · Dec 1, 2026",
    productSlug: "openmono",
    src: "/assets/videos/openmono-launch.mp4",
    poster: "/assets/products/openmono-cover.png",
  },
  {
    title: "OpenCode Native Terminal (Rust TUI)",
    subtitle: "1:1 Rust CLI/TUI port & OpenTUI performance showcase by Simon Klee (@simonklee)",
    productSlug: "opencode",
    src: "/assets/videos/opencode-native-tui.mp4",
    poster: "/assets/products/opencode-terminal.webp",
  },
  {
    title: "Rune Instant Updater — Zero-Electron Desktop",
    subtitle: "Sub-second native Rune update & GPU/CPU renderer demo by Luke Parker (@LukeParkerDev)",
    productSlug: "rune",
    src: "/assets/videos/rune-updater.mp4",
    poster: "/assets/products/rune.png",
  },
  {
    title: "Hex — Local Voice Dictation",
    subtitle: "Offline dictation hitting 100k DAU across macOS, Windows & Linux",
    productSlug: "hex",
    src: "/assets/videos/hex-demo.mp4",
    poster: "/assets/products/hex-hero.webp",
  },
  {
    title: "OpenCode Rune — Native Desktop Clip",
    subtitle: "Native Rust GPU renderer clip by Luke Parker (@LukeParkerDev)",
    productSlug: "rune",
    src: "/assets/videos/opencode-rune-clip.mp4",
    poster: "/assets/demos/rune-perf.jpg",
  },
  {
    title: "Rebase — Official anoma.ly Title Loop",
    subtitle: "01 / Entertainment · Live trivia. Real prizes.",
    productSlug: "rebase",
    src: "/assets/brand/rebase-title.mp4",
    poster: "/assets/products/rebase.png",
  },
  {
    title: "Antarctica — Official anoma.ly Title Loop",
    subtitle: "02 / Adventure · A bike challenge at the edge of the world.",
    productSlug: "antarctica",
    src: "/assets/brand/antarctica-title.m4v",
    poster: "/assets/brand/og-image.png",
  },
];

for (const v of VIDEO_ITEMS) {
  addMedia({
    title: v.title,
    subtitle: v.subtitle,
    productSlug: v.productSlug,
    kind: "video",
    src: v.src,
    poster: assetExists(v.poster),
    url: productBySlug.get(v.productSlug)?.xUrl || productBySlug.get(v.productSlug)?.homepage || null,
  });
}

// 2. Brand marks
addMedia({
  title: "Anomaly Flip Wordmark (Official GIF)",
  subtitle: "Primary animated identity from anoma.ly",
  productSlug: null,
  kind: "brand",
  src: "/assets/brand/anomaly-logo-flip.gif",
  url: "https://anoma.ly",
});
addMedia({
  title: "OpenCode Dark Wordmark",
  subtitle: "Official vector wordmark from opencode.ai",
  productSlug: "opencode",
  kind: "brand",
  src: "/assets/brand/opencode-wordmark-dark.svg",
  url: "https://opencode.ai",
});

// 3. Product screenshots & animated demos
for (const p of products) {
  for (const img of p.gallery) {
    addMedia({
      title: p.name,
      subtitle: p.tagline,
      productSlug: p.slug,
      kind: "screenshot",
      src: img,
      url: p.homepage || p.githubUrl,
    });
  }
}

// 4. Product SVG/PNG Logos
for (const p of products) {
  if (p.logo) {
    addMedia({
      title: `${p.name} Mark`,
      subtitle: `${p.category} · ${p.language}`,
      productSlug: p.slug,
      kind: "logo",
      src: p.logo,
      url: p.homepage || p.githubUrl,
    });
  }
}

// The Anomaly Vertical Stack (derived directly from Jay's tweet & repo architecture!)
const stackLayers: StackLayer[] = [
  {
    id: "flagship",
    index: "01",
    name: "Flagship Coding Platform",
    subtitle: "OpenCode · Console & Go · Desktop (Rune) · Mobile · Drive",
    description:
      "The center of gravity: 236k+ star open-source coding agent used by 22M+ developers driving 64T+ peak daily tokens (1Q+/mo) across native desktop, Rust CLI, mobile, 34-model OpenCode Go subscriptions, and Code Mode.",
    productSlugs: ["opencode", "opencode-console", "opencode-mobile", "opencode-console-cli", "opencode-drive", "opencode-plugin-lane"],
  },
  {
    id: "apps",
    index: "02",
    name: "Native Apps & Agent-First Software",
    subtitle: "Darkline · Hex · Baku · Bloodshot · Crypt (Blood) · IsoCast · Nightmail · Sidetone · taskmgr-blood",
    description:
      "Why Anomaly feels impossible to keep up with: powered by Rune, Blood, and Psychoscript, their team is rewriting legacy bloated desktop software (Adobe PDF, Outlook/Apple Mail, OBS, Windows Task Manager, VFX compositing, Blender scripting, Dictation) into tiny, instant native apps.",
    productSlugs: ["darkline", "hex", "baku", "bloodshot", "blood-motion", "crypt", "nightmail", "isocast", "sidetone", "taskmgr-blood", "spaceman", "hokum", "clip", "flicks", "graft", "grim", "bellhop", "radiant", "furiten"],
  },
  {
    id: "ui",
    index: "03",
    name: "UI, Terminal & Typography Engines",
    subtitle: "Rune · OpenTUI · OpenTUI Index · OpenMono · Ghostty Web · Knobs · Justice",
    description:
      "Zero-Electron native rendering across GPU, CPU, terminal, and accessible `<canvas>` web — paired with Anomaly's 90-style monospace typeface OpenMono and official OpenTUI package registry.",
    productSlugs: ["rune", "opentui", "opentui-index", "openmono", "ghostty-web", "anomaly-rune-ui", "knobs", "justice"],
  },
  {
    id: "runtime",
    index: "04",
    name: "Agent Runtimes, Tools & Verification",
    subtitle: "Psychoscript · Tear · @opencode/ai · Browse · models.dev · opencode-boxes · Strobe · Phonecall",
    description:
      "How Anomaly makes agents reliable in the real world: resumable in-process JS powering Code Mode (Psychoscript), deterministic fault-injection testing (Tear), worker-fleet leasing (opencode-boxes), unified 38-provider SDK (@opencode/ai), real-browser MCP (Browse), and live model specs (models.dev).",
    productSlugs: ["psychoscript", "tear", "opencode-ai", "browse", "models.dev", "opencode-boxes", "strobe", "terminal-control", "phonecall"],
  },
  {
    id: "foundation",
    index: "05",
    name: "Blood Language & Systems Foundation",
    subtitle: "Blood (10.7k★) · Blood Watch · Blood Benchmarks · blood-gpu · btorrent · Blood QBSP · Thorn · bpack · Casket",
    description:
      "Anomaly's defining vertical bet: a safe, zero-unsafe self-hosting systems language with algebraic effects & `pkg/ui` — exploding to 10.7k+ stars and 52.4M+ public LOC across 1,631 repos in 72 hours, powering btorrent, Blood QBSP, GPU rendering, rootless Docker builds (bpack), sandboxing (Casket), and package management (Thorn).",
    productSlugs: ["blood", "blood-watch", "blood-benchmarks", "blood-gpu", "btorrent", "blood-qbsp", "blood-cli-suite", "bpm", "bpack", "casket", "thorn", "deadbolt", "rift", "wrath"],
  },
  {
    id: "infra",
    index: "06",
    name: "Cloud, Analytics & Labs / Arcade",
    subtitle: "SST · OpenAuth · OpenCode Data · BLOOM · Blood Duo · SUNSTRING · bpsx · Blood Boy · Anomaly Arcade",
    description:
      "From SST, OpenAuth, and 64T/day live analytics (OpenCode Data) to jaw-dropping Blood game/emulator showcases (34 KB DOOM in an X post, 216 KB Nintendo DS, 120 FPS Metal 3.2 SUNSTRING, pure-Blood PS1/GBA emulators), Anomaly Arcade's 8 multiplayer games, Rebase, and biking Antarctica.",
    productSlugs: ["sst", "openauth", "opencode-data", "opentunnel", "thermite", "torpedo", "jobmail", "bloom", "blood-duo", "sunstring", "bpsx", "blood-boy", "anomaly-arcade", "blackout", "rebase", "antarctica", "textjs", "parabox", "bank", "fiend", "bon-voyage"],
  },
];

// Count total local assets
function countFiles(dir: string): number {
  let n = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) n += countFiles(p);
    else if (fs.statSync(p).size > 200) n++;
  }
  return n;
}

const totalStars = (ghData.all_repos_index || []).reduce((acc: number, r: any) => acc + (r.stars || 0), 0);

const dataset: AnomalyDataset = {
  generatedAt: new Date().toISOString(),
  asOfDate:
    typeof ghData.generated_at === "string"
      ? ghData.generated_at.slice(0, 10)
      : "2026-12-18",
  stats: {
    totalOrgRepos: (ghData.all_repos_index || []).length || 110,
    indexedProducts: products.length,
    totalStars,
    buildersCount: builders.filter((b) => !b.isOrg).length,
    dispatchesCount: dispatches.length,
    localAssetsCount: countFiles(path.join(PUBLIC, "assets")),
    videosCount: mediaVault.filter((m) => m.kind === "video").length,
  },
  products,
  builders,
  dispatches,
  mediaVault,
  stackLayers,
};

fs.mkdirSync(path.join(ROOT, "src/data"), { recursive: true });
fs.writeFileSync(path.join(ROOT, "src/data/generated.json"), JSON.stringify(dataset, null, 2));

const workerCatalog: WorkerCatalog = {
  generatedAt: dataset.generatedAt,
  asOfDate: dataset.asOfDate,
  stats: dataset.stats,
  products: dataset.products.map((p) => ({
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    category: p.category,
    status: p.status,
    stars: p.stars,
    forks: p.forks,
    language: p.language,
    latestRelease: p.latestRelease,
    pushedAt: p.pushedAt,
    githubUrl: p.githubUrl,
    homepage: p.homepage,
    heroImage: p.heroImage,
    logo: p.logo,
    builders: p.builders.map((b) => ({ handle: b.handle, name: b.name })),
    stackLayer: p.stackLayer,
  })),
  builders: dataset.builders.map((b) => ({
    handle: b.handle,
    githubLogin: b.githubLogin,
    name: b.name,
    role: b.role,
    bio: b.bio,
    avatar: b.avatar,
    productSlugs: b.productSlugs,
    isOrg: b.isOrg,
  })),
};

fs.writeFileSync(
  path.join(ROOT, "src/data/workerCatalog.json"),
  JSON.stringify(workerCatalog),
);
console.log("Compiled dataset:", dataset.stats);
