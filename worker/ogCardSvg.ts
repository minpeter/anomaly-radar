import type {
  WorkerCatalog,
  WorkerCatalogBuilder,
  WorkerCatalogProduct,
} from "../src/data/types";

export interface ProductCardInput {
  product: WorkerCatalogProduct;
  liveStars?: number;
  liveRelease?: string | null;
  builderAvatars?: Record<string, string>; // handle.toLowerCase() -> data URI
}

export interface BuilderCardInput {
  builder: WorkerCatalogBuilder;
  productNames: string[];
  avatarDataUri?: string;
}

export interface PageCardInput {
  page: "index" | "graph" | "feed" | "team" | "media" | "stack";
  catalog: WorkerCatalog;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatStars(n: number | null | undefined): string {
  if (!n || n <= 0) return "—";
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString("en-US");
}

function formatRelease(tag: string | null | undefined): string | null {
  if (!tag) return null;
  const stripped = tag.replace(/-[0-9a-f]{7,40}$/i, "");
  if (/^ios-beta$/i.test(stripped)) return "iOS Beta";
  const short = stripped.includes("/")
    ? stripped.split("/")[stripped.split("/").length - 1]
    : stripped;
  return short.length > 16 ? `${short.slice(0, 15)}…` : short;
}

function formatStatus(status: WorkerCatalogProduct["status"]): string {
  switch (status) {
    case "flagship":
      return "FLAGSHIP";
    case "new":
      return "DEC '26 DROP";
    case "active":
      return "ACTIVE";
    case "experimental":
      return "LABS";
    case "archived":
      return "ARCHIVED";
  }
}

function wrapText(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) {
        break;
      }
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  // Add ellipsis if truncated (strip dangling punctuation before ellipsis)
  const joined = lines.join(" ");
  if (joined.length < text.trim().length && lines.length > 0) {
    const last = lines[lines.length - 1].replace(/[\s,&·\-–—]+$/, "");
    lines[lines.length - 1] =
      last.length > maxChars - 1 ? `${last.slice(0, maxChars - 2).replace(/[\s,&·\-–—]+$/, "")}…` : `${last}…`;
  }
  return lines;
}

const SANS_FONT =
  "Nimbus Sans, Liberation Sans, DejaVu Sans, Helvetica Neue, Arial, sans-serif";
const MONO_FONT =
  "Liberation Mono, DejaVu Sans Mono, IBM Plex Mono, Menlo, monospace";

function baseFrame(topRightLabel: string, inner: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="glow" cx="85%" cy="18%" r="65%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.065"/>
      <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="60" height="60" patternUnits="userSpaceOnUse">
      <path d="M 60 0 L 0 0 0 60" fill="none" stroke="#ffffff" stroke-opacity="0.032" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="#000000"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>
  <rect x="36" y="36" width="1128" height="558" fill="#060608" fill-opacity="0.72" stroke="#ffffff" stroke-opacity="0.14" stroke-width="1"/>
  <!-- Corner precision ticks -->
  <path d="M36 52 V36 H52 M1148 36 H1164 V52 M36 578 V594 H52 M1148 594 H1164 V578" fill="none" stroke="#ffffff" stroke-opacity="0.55" stroke-width="1.5"/>
  <!-- Header bar -->
  <line x1="72" y1="104" x2="1128" y2="104" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1"/>
  <rect x="72" y="66" width="12" height="12" fill="#ffffff"/>
  <text x="96" y="77" fill="#fafafa" font-family="${MONO_FONT}" font-size="14" font-weight="700" letter-spacing="2.4">ANOMALY INDEX</text>
  <text x="1128" y="77" text-anchor="end" fill="#ffffff" fill-opacity="0.48" font-family="${MONO_FONT}" font-size="13" letter-spacing="1.8">${escapeXml(topRightLabel)}</text>
  ${inner}
  <!-- Footer bar -->
  <line x1="72" y1="528" x2="1128" y2="528" stroke="#ffffff" stroke-opacity="0.12" stroke-width="1"/>
  <text x="72" y="566" fill="#ffffff" fill-opacity="0.42" font-family="${MONO_FONT}" font-size="14" letter-spacing="0.8">anomaly.minpeter.com</text>
  <text x="1128" y="566" text-anchor="end" fill="#ffffff" fill-opacity="0.34" font-family="${MONO_FONT}" font-size="13" letter-spacing="1.2">LIVE FIELD ARCHIVE · @ANOMALYCO</text>
</svg>`;
}

export function renderProductOgSvg(input: ProductCardInput): string {
  const { product, liveStars, liveRelease, builderAvatars = {} } = input;
  const stars = Math.max(product.stars, liveStars ?? 0);
  const release = formatRelease(liveRelease || product.latestRelease);
  const statusLabel = formatStatus(product.status);

  const titleLen = product.name.length;
  const titleSize = titleLen > 24 ? 48 : titleLen > 16 ? 58 : 72;
  const titleLines = wrapText(product.name, titleLen > 24 ? 28 : 20, 2);
  const taglineLines = wrapText(product.tagline, 56, 3);
  const taglineStartY = titleLines.length > 1 ? 316 : 272;

  const shownBuilders = product.builders.slice(0, 3);
  const clips: string[] = [];
  const avatarElems: string[] = [];

  shownBuilders.forEach((b, i) => {
    const cx = 92 + i * 32;
    const cy = 472;
    const key = b.handle.toLowerCase();
    const dataUri = builderAvatars[key];
    const clipId = `av-${i}`;
    clips.push(`<clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="18"/></clipPath>`);
    if (dataUri) {
      avatarElems.push(
        `<circle cx="${cx}" cy="${cy}" r="19" fill="#000000" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.2"/>`,
        `<image href="${dataUri}" x="${cx - 18}" y="${cy - 18}" width="36" height="36" clip-path="url(#${clipId})" preserveAspectRatio="xMidYMid slice"/>`,
      );
    } else {
      const initials = b.name
        .split(" ")
        .map((w) => w[0])
        .join("")
        .slice(0, 2)
        .toUpperCase();
      avatarElems.push(
        `<circle cx="${cx}" cy="${cy}" r="18" fill="#16161a" stroke="#ffffff" stroke-opacity="0.35" stroke-width="1.2"/>`,
        `<text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#fafafa" font-family="${MONO_FONT}" font-size="11" font-weight="700">${escapeXml(initials)}</text>`,
      );
    }
  });

  // Build right-side metrics blocks with dynamic column widths to prevent overlap
  const metrics: Array<{ label: string; value: string }> = [];
  if (stars > 0) metrics.push({ label: "STARS", value: formatStars(stars) });
  if (release) metrics.push({ label: "RELEASE", value: release });
  metrics.push({ label: "LANG", value: product.language });

  const metricPositions: Array<{ label: string; value: string; rightX: number; width: number }> = [];
  let cursorRight = 1128;
  for (let i = metrics.length - 1; i >= 0; i--) {
    const m = metrics[i];
    const estWidth = Math.max(m.value.length * 14, m.label.length * 9, 64);
    metricPositions.unshift({ ...m, rightX: cursorRight, width: estWidth });
    cursorRight -= estWidth + 36;
  }

  const handleOffsetX = shownBuilders.length
    ? 92 + shownBuilders.length * 32 + 12
    : 72;

  const metricsLeftEdge =
    metricPositions.length > 0
      ? metricPositions[0].rightX - metricPositions[0].width
      : 1128;
  const maxHandleChars = Math.max(
    14,
    Math.min(42, Math.floor((metricsLeftEdge - handleOffsetX - 28) / 9.2)),
  );
  const rawHandlesText = shownBuilders.length
    ? shownBuilders.map((b) => `@${b.handle}`).join(" · ")
    : "@anomalyco";
  const handlesText =
    rawHandlesText.length > maxHandleChars
      ? `${rawHandlesText.slice(0, maxHandleChars - 1).replace(/[\s·]+$/, "")}…`
      : rawHandlesText;

  const metricSvg = metricPositions
    .map(
      (m) => `
      <text x="${m.rightX}" y="458" text-anchor="end" fill="#ffffff" fill-opacity="0.38" font-family="${MONO_FONT}" font-size="11" letter-spacing="1.6">${escapeXml(m.label)}</text>
      <text x="${m.rightX}" y="486" text-anchor="end" fill="#fafafa" font-family="${MONO_FONT}" font-size="22" font-weight="700">${escapeXml(m.value)}</text>`,
    )
    .join("");

  const inner = `
  <defs>${clips.join("")}</defs>
  <!-- Category & status pills -->
  <rect x="72" y="132" width="10" height="10" fill="#ffffff" fill-opacity="${product.status === "flagship" || product.status === "new" ? "0.95" : "0.45"}"/>
  <text x="92" y="142" fill="#ffffff" fill-opacity="0.72" font-family="${MONO_FONT}" font-size="14" letter-spacing="2">${escapeXml(product.category.toUpperCase())}</text>
  <text x="1128" y="142" text-anchor="end" fill="#ffffff" fill-opacity="0.48" font-family="${MONO_FONT}" font-size="13" letter-spacing="2">${escapeXml(statusLabel)}</text>

  <!-- Title -->
  ${titleLines
    .map(
      (line, i) =>
        `<text x="72" y="${214 + i * (titleSize + 10)}" fill="#fafafa" font-family="${SANS_FONT}" font-size="${titleSize}" font-weight="700" letter-spacing="-1.6">${escapeXml(line)}</text>`,
    )
    .join("\n  ")}

  <!-- Tagline -->
  ${taglineLines
    .map(
      (line, i) =>
        `<text x="72" y="${taglineStartY + i * 36}" fill="#ffffff" fill-opacity="0.66" font-family="${SANS_FONT}" font-size="25" font-weight="400">${escapeXml(line)}</text>`,
    )
    .join("\n  ")}

  <!-- Builders & Telemetry row -->
  ${avatarElems.join("\n  ")}
  <text x="${handleOffsetX}" y="477" fill="#ffffff" fill-opacity="0.78" font-family="${MONO_FONT}" font-size="15">${escapeXml(handlesText)}</text>
  ${metricSvg}
  `;

  return baseFrame(`PRODUCT FILE · /P/${product.slug.toUpperCase()}`, inner);
}

export function renderBuilderOgSvg(input: BuilderCardInput): string {
  const { builder, productNames, avatarDataUri } = input;
  const distinctBio =
    builder.bio && builder.bio.trim().toLowerCase() !== builder.role.trim().toLowerCase()
      ? builder.bio
      : "";
  const roleLine = wrapText(builder.role, 58, 1)[0] || builder.role;
  const bioLines = distinctBio ? wrapText(distinctBio, 46, 3) : [];
  const rawWorksLine = productNames.slice(0, 5).join("  ·  ");
  const worksLine =
    rawWorksLine.length > 86
      ? `${rawWorksLine.slice(0, 85).replace(/[\s·]+$/, "")}…`
      : rawWorksLine;

  const avatarSvg = avatarDataUri
    ? `
    <defs><clipPath id="b-av"><circle cx="1010" cy="274" r="96"/></clipPath></defs>
    <circle cx="1010" cy="274" r="99" fill="#0a0a0c" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1.5"/>
    <image href="${avatarDataUri}" x="914" y="178" width="192" height="192" clip-path="url(#b-av)" preserveAspectRatio="xMidYMid slice"/>`
    : `
    <circle cx="1010" cy="274" r="96" fill="#121216" stroke="#ffffff" stroke-opacity="0.25" stroke-width="1.5"/>
    <text x="1010" y="294" text-anchor="middle" fill="#fafafa" font-family="${MONO_FONT}" font-size="44" font-weight="700">${escapeXml(builder.name.slice(0, 2).toUpperCase())}</text>`;

  const inner = `
  <text x="72" y="142" fill="#ffffff" fill-opacity="0.55" font-family="${MONO_FONT}" font-size="14" letter-spacing="2">BUILDER PROFILE · @${escapeXml(builder.handle.toUpperCase())}</text>
  <text x="72" y="220" fill="#fafafa" font-family="${SANS_FONT}" font-size="66" font-weight="700" letter-spacing="-1.8">${escapeXml(builder.name)}</text>
  <text x="72" y="264" fill="#ffffff" fill-opacity="0.62" font-family="${MONO_FONT}" font-size="17">${escapeXml(roleLine)}</text>
  ${bioLines
    .map(
      (line, i) =>
        `<text x="72" y="${320 + i * 32}" fill="#ffffff" fill-opacity="0.72" font-family="${SANS_FONT}" font-size="22">${escapeXml(line)}</text>`,
    )
    .join("\n  ")}
  ${avatarSvg}
  <text x="72" y="458" fill="#ffffff" fill-opacity="0.38" font-family="${MONO_FONT}" font-size="11" letter-spacing="1.8">INDEXED WORKS (${builder.productSlugs.length})</text>
  <text x="72" y="488" fill="#fafafa" font-family="${MONO_FONT}" font-size="17">${escapeXml(worksLine || "Anomaly Core Team")}</text>
  `;

  return baseFrame(`BUILDERS · @${builder.handle.toUpperCase()}`, inner);
}

export function renderPageOgSvg(input: PageCardInput): string {
  const { page, catalog } = input;

  const meta: Record<
    PageCardInput["page"],
    { eyebrow: string; title: string; subtitle: string; route: string }
  > = {
    index: {
      eyebrow: "ANOMALY FIELD ARCHIVE",
      title: "Looking for anomalies.",
      subtitle: `${catalog.stats.indexedProducts} releases, ${catalog.stats.buildersCount} builders, and ${catalog.stats.dispatchesCount} field dispatches tracked live from @anomalyco.`,
      route: "/",
    },
    graph: {
      eyebrow: "INTERACTIVE CONSTELLATION",
      title: "Builder × Project Graph.",
      subtitle: `Explore how ${catalog.stats.buildersCount} builders collaborate across ${catalog.stats.indexedProducts} releases and 6 architectural layers.`,
      route: "/GRAPH",
    },
    feed: {
      eyebrow: "CHRONOLOGICAL DISPATCHES",
      title: "Field log.",
      subtitle: `${catalog.stats.dispatchesCount} release notes, launch clips, and engineering updates from Anomaly and its builders.`,
      route: "/FEED",
    },
    team: {
      eyebrow: `DIRECTORY · ${catalog.stats.buildersCount} MONOGRAPHS`,
      title: "The builders.",
      subtitle:
        "Founders, systems engineers, and designers shipping OpenCode, Rune, Blood, Darkline, Hex, and Baku.",
      route: "/TEAM",
    },
    media: {
      eyebrow: "CINEMA & STILLS VAULT",
      title: "Films & stills.",
      subtitle: `${catalog.stats.videosCount} launch films and ${catalog.stats.localAssetsCount} curated visual artifacts from the Anomaly universe.`,
      route: "/MEDIA",
    },
    stack: {
      eyebrow: "VERTICAL ARCHITECTURE",
      title: "The Anomaly stack.",
      subtitle:
        "Blood → Psychoscript & Tear → Rune & OpenTUI → Native Apps & OpenCode. One vertical stack replacing legacy software.",
      route: "/STACK",
    },
  };

  const info = meta[page];
  const subLines = wrapText(info.subtitle, 54, 3);

  const motif =
    page === "graph"
      ? `
      <!-- Subtle constellation motif -->
      <g stroke="#ffffff" stroke-opacity="0.22" stroke-width="1">
        <line x1="910" y1="205" x2="1020" y2="175"/>
        <line x1="910" y1="205" x2="985" y2="285"/>
        <line x1="910" y1="205" x2="860" y2="300"/>
        <line x1="1020" y1="175" x2="1095" y2="255"/>
        <line x1="985" y1="285" x2="1095" y2="255"/>
        <line x1="985" y1="285" x2="1045" y2="380"/>
        <line x1="860" y1="300" x2="940" y2="395"/>
        <line x1="940" y1="395" x2="1045" y2="380"/>
        <line x1="1095" y1="255" x2="1045" y2="380"/>
      </g>
      <circle cx="910" cy="205" r="9" fill="#fafafa"/>
      <circle cx="1020" cy="175" r="5" fill="#fafafa" fill-opacity="0.7"/>
      <circle cx="985" cy="285" r="11" fill="#fafafa"/>
      <circle cx="1095" cy="255" r="6" fill="#fafafa" fill-opacity="0.75"/>
      <circle cx="860" cy="300" r="6" fill="#fafafa" fill-opacity="0.65"/>
      <circle cx="940" cy="395" r="5" fill="#fafafa" fill-opacity="0.6"/>
      <circle cx="1045" cy="380" r="8" fill="#fafafa" fill-opacity="0.9"/>
      <circle cx="985" cy="285" r="46" fill="none" stroke="#ffffff" stroke-opacity="0.12" stroke-dasharray="3 5"/>
      <circle cx="985" cy="285" r="96" fill="none" stroke="#ffffff" stroke-opacity="0.08"/>`
      : page === "stack"
        ? `
      <!-- Architectural stack layers motif -->
      ${[0, 1, 2, 3, 4, 5]
        .map(
          (i) =>
            `<rect x="${872 + i * 8}" y="${178 + i * 38}" width="${248 - i * 16}" height="24" fill="#ffffff" fill-opacity="${(0.14 - i * 0.015).toFixed(3)}" stroke="#ffffff" stroke-opacity="0.28" stroke-width="1"/>`,
        )
        .join("\n      ")}`
        : "";

  const statsRow = [
    { label: "RELEASES", value: String(catalog.stats.indexedProducts) },
    { label: "BUILDERS", value: String(catalog.stats.buildersCount) },
    { label: "DISPATCHES", value: String(catalog.stats.dispatchesCount) },
    { label: "GITHUB STARS", value: formatStars(catalog.stats.totalStars) },
  ]
    .map((s, i) => {
      const x = 72 + i * 190;
      return `
      <text x="${x}" y="458" fill="#ffffff" fill-opacity="0.38" font-family="${MONO_FONT}" font-size="11" letter-spacing="1.8">${s.label}</text>
      <text x="${x}" y="490" fill="#fafafa" font-family="${MONO_FONT}" font-size="24" font-weight="700">${s.value}</text>`;
    })
    .join("");

  const inner = `
  <text x="72" y="148" fill="#ffffff" fill-opacity="0.55" font-family="${MONO_FONT}" font-size="14" letter-spacing="2.2">${escapeXml(info.eyebrow)}</text>
  <text x="72" y="230" fill="#fafafa" font-family="${SANS_FONT}" font-size="68" font-weight="700" letter-spacing="-2">${escapeXml(info.title)}</text>
  ${subLines
    .map(
      (line, i) =>
        `<text x="72" y="${290 + i * 34}" fill="#ffffff" fill-opacity="0.65" font-family="${SANS_FONT}" font-size="24">${escapeXml(line)}</text>`,
    )
    .join("\n  ")}
  ${motif}
  ${statsRow}
  `;

  return baseFrame(`ROUTE · ${info.route}`, inner);
}
