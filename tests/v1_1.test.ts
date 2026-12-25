import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "bun:test";
import rawDataset from "../src/data/generated.json";
import type { AnomalyDataset, LiveSnapshot } from "../src/data/types";
import { buildConstellationGraph } from "../src/lib/graphModel";
import { mergeLiveSnapshot } from "../src/lib/liveMerge";
import {
  matchesDispatchFacets,
  matchesProductFacets,
  parseSearchFacets,
} from "../src/lib/searchFacets";
import { renderDynamicOgSvgForPath, resolveOgMeta } from "../worker/og";

const dataset = rawDataset as AnomalyDataset;

describe("v1.1 live delta merge", () => {
  test("overlays stars, new releases, new repos, and deduplicated X posts", () => {
    const opencode = dataset.products.find((p) => p.slug === "opencode")!;
    const laterPush = new Date(
      Math.max(Date.parse(opencode.pushedAt), Date.now()) + 3_600_000,
    ).toISOString();
    const mockLive: LiveSnapshot = {
      version: 1,
      syncedAt: laterPush,
      baselineGeneratedAt: dataset.generatedAt,
      repos: {
        opencode: {
          fullName: "anomalyco/opencode",
          name: "opencode",
          owner: "anomalyco",
          stars: opencode.stars + 420,
          forks: opencode.forks + 15,
          pushedAt: laterPush,
          htmlUrl: "https://github.com/anomalyco/opencode",
          latestRelease: "v9.9.9-live",
        },
      },
      newRepos: [
        {
          fullName: "anomalyco/phantom-probe",
          name: "phantom-probe",
          owner: "anomalyco",
          stars: 88,
          forks: 4,
          pushedAt: "2026-12-19T11:00:00.000Z",
          description: "Zero-overhead live profiler",
          language: "Rust",
          htmlUrl: "https://github.com/anomalyco/phantom-probe",
        },
      ],
      xPosts: [
        {
          id: "999999999999",
          handle: "anomalyco",
          text: "Shipping phantom-probe today.",
          url: "https://x.com/anomalyco/status/999999999999",
          createdAt: laterPush,
        },
      ],
      builderActivity: {},
      sources: {
        github: { state: "ok", checkedAt: "2026-12-19T12:00:00.000Z" },
        x: { state: "ok", checkedAt: "2026-12-19T12:00:00.000Z" },
      },
    };

    const { dataset: merged, liveChangeCount } = mergeLiveSnapshot(
      dataset,
      mockLive,
    );
    const updated = merged.products.find((p) => p.slug === "opencode")!;
    expect(updated.stars).toBe(opencode.stars + 420);
    expect(updated.live?.starDelta).toBe(420);
    expect(updated.live?.hasNewRelease).toBe(true);
    expect(updated.latestRelease).toBe("v9.9.9-live");
    expect(updated.live?.recentlyPushed).toBe(true);

    const discovered = merged.products.find((p) => p.slug === "phantom-probe");
    expect(discovered).toBeDefined();
    expect(discovered?.live?.isNewlyDiscovered).toBe(true);

    expect(merged.dispatches[0].id).toBe("live-x-999999999999");
    expect(liveChangeCount).toBeGreaterThanOrEqual(2);
  });
});

describe("v1.1 Cmd+K facet shorthand & dispatch search", () => {
  test("parses by:, cat:, status:, lang:, has:video facets", () => {
    const parsed = parseSearchFacets(
      "by:thdxr cat:flagship status:shipped lang:rust has:video rune",
    );
    expect(parsed.by).toBe("thdxr");
    expect(parsed.cat).toBe("Flagship");
    expect(parsed.status).toBe("shipped");
    expect(parsed.lang).toBe("rust");
    expect(parsed.hasVideo).toBe(true);
    expect(parsed.text).toBe("rune");
  });

  test("filters products by facet shorthand", () => {
    const byThdxr = dataset.products.filter((p) =>
      matchesProductFacets(p, parseSearchFacets("by:thdxr")),
    );
    expect(byThdxr.length).toBeGreaterThan(10);

    const flagships = dataset.products.filter((p) =>
      matchesProductFacets(p, parseSearchFacets("cat:flagship status:shipped")),
    );
    expect(flagships.some((p) => p.slug === "opencode")).toBe(true);
  });

  test("searches across 170 field dispatches", () => {
    const hits = dataset.dispatches.filter((d) =>
      matchesDispatchFacets(d, parseSearchFacets("blender")),
    );
    expect(hits.length).toBeGreaterThan(0);

    const byKit = dataset.dispatches.filter((d) =>
      matchesDispatchFacets(d, parseSearchFacets("by:kitlangton blood")),
    );
    expect(byKit.length).toBeGreaterThan(0);
  });
});

describe("v1.1 Constellation Graph model", () => {
  test("builds all human builders + indexed releases with finite coordinates & symmetric edges", () => {
    const graph = buildConstellationGraph(dataset);
    const builders = graph.nodes.filter((n) => n.kind === "builder");
    const products = graph.nodes.filter((n) => n.kind === "product");
    const expectedBuilders = dataset.builders.filter((b) => !b.isOrg).length;

    expect(builders.length).toBe(expectedBuilders);
    expect(builders.length).toBeGreaterThanOrEqual(19);
    expect(products.length).toBe(dataset.products.length);
    expect(graph.edges.length).toBeGreaterThan(50);
    expect(graph.stackRings.length).toBe(6);

    for (const n of graph.nodes) {
      expect(Number.isFinite(n.x)).toBe(true);
      expect(Number.isFinite(n.y)).toBe(true);
      expect(Number.isFinite(n.orbitX)).toBe(true);
      expect(Number.isFinite(n.orbitY)).toBe(true);
    }

    for (const e of graph.edges) {
      expect(graph.neighbors.get(e.source)?.has(e.target)).toBe(true);
      expect(graph.neighbors.get(e.target)?.has(e.source)).toBe(true);
    }
  });
});

describe("v1.1 dynamic OG meta & SVG renderer", () => {
  test("resolves route- and query-aware OG tags", () => {
    const prodMeta = resolveOgMeta(
      new URL("https://anomaly.minpeter.com/?product=opencode"),
    );
    expect(prodMeta.title).toContain("OpenCode");
    expect(prodMeta.image).toBe(
      "https://anomaly.minpeter.com/og/product/opencode.png",
    );

    const pathProdMeta = resolveOgMeta(
      new URL("https://anomaly.minpeter.com/p/darkline"),
    );
    expect(pathProdMeta.title).toContain("Darkline");
    expect(pathProdMeta.image).toBe(
      "https://anomaly.minpeter.com/og/product/darkline.png",
    );

    const builderMeta = resolveOgMeta(
      new URL("https://anomaly.minpeter.com/team?builder=thdxr"),
    );
    expect(builderMeta.title).toContain("Dax Raad");
    expect(builderMeta.image).toBe(
      "https://anomaly.minpeter.com/og/builder/thdxr.png",
    );

    const graphMeta = resolveOgMeta(
      new URL("https://anomaly.minpeter.com/graph"),
    );
    expect(graphMeta.title).toContain("Constellation Graph");
    expect(graphMeta.image).toBe(
      "https://anomaly.minpeter.com/og/page/graph.png",
    );
  });

  test("renders dynamic dark-deep SVG cards with live stars", () => {
    const svg = renderDynamicOgSvgForPath("/og/product/opencode.svg");
    expect(svg).toBeTruthy();
    expect(svg).toContain("<svg");
    expect(svg).toContain("OpenCode");
    expect(svg).toContain("anomaly.minpeter.com");
  });
});

describe("Dec 25 Blood launch-week catalog, roster & asset invariants", () => {
  test("indexes all 11 newly discovered products with OG meta & dynamic SVG parity", () => {
    const slugs = [
      "blood-watch",
      "blood-benchmarks",
      "bloom",
      "blood-duo",
      "bloodshot",
      "sidetone",
      "sunstring",
      "blood-qbsp",
      "taskmgr-blood",
      "btorrent",
      "opencode-boxes",
    ];
    for (const slug of slugs) {
      const prod = dataset.products.find((p) => p.slug === slug);
      expect(prod).toBeDefined();
      const meta = resolveOgMeta(
        new URL(`https://anomaly.minpeter.com/p/${slug}`),
      );
      expect(meta.image).toBe(
        `https://anomaly.minpeter.com/og/product/${slug}.png`,
      );
      const svg = renderDynamicOgSvgForPath(`/og/product/${slug}.svg`);
      expect(svg).toContain("<svg");
    }
  });

  test("overrides GitHub Linguist misclassification so Blood ecosystem matches lang:blood", () => {
    const bloodSlugs = [
      "blood",
      "crypt",
      "blood-watch",
      "blood-benchmarks",
      "bpack",
      "casket",
      "thorn",
      "bloom",
      "blood-duo",
      "blood-qbsp",
      "taskmgr-blood",
      "btorrent",
      "sunstring",
    ];
    const parsed = parseSearchFacets("lang:blood");
    const matchedSlugs = new Set(
      dataset.products
        .filter((p) => matchesProductFacets(p, parsed))
        .map((p) => p.slug),
    );
    for (const slug of bloodSlugs) {
      const prod = dataset.products.find((p) => p.slug === slug);
      expect(prod?.language).toBe("Blood");
      expect(matchedSlugs.has(slug)).toBe(true);
    }
  });

  test("updates builder roster cleanly including GitHub-only noX builder and @blood_lang org", () => {
    const vimtor = dataset.builders.find((b) => b.handle === "vimtor");
    const jack = dataset.builders.find((b) => b.handle === "MrMushrooooom");
    const alan = dataset.builders.find((b) => b.handle === "alan__rice");
    const bloodOrg = dataset.builders.find((b) => b.handle === "blood_lang");

    expect(vimtor?.githubLogin).toBe("vimtor");
    expect(vimtor?.isOrg).toBeFalsy();
    expect(jack?.xUrl).toBeNull();
    expect(jack?.githubUrl).toBe("https://github.com/MrMushrooooom");
    expect(alan?.githubLogin).toBe("vaprdev");
    expect(bloodOrg?.isOrg).toBe(true);
    expect(bloodOrg?.followers).toBeGreaterThan(10000);
  });

  test("every local asset path referenced in generated.json exists on disk (>200B) and dispatches have unique tweet URLs", () => {
    const publicDir = path.join(process.cwd(), "public");
    const assetPaths = new Set<string>();
    for (const p of dataset.products) {
      for (const rel of [p.heroImage, p.logo, p.wordmark, p.video, ...p.gallery]) {
        if (rel) assetPaths.add(rel);
      }
    }
    for (const b of dataset.builders) {
      if (b.avatar) assetPaths.add(b.avatar);
    }
    for (const m of dataset.mediaVault) {
      if (m.src) assetPaths.add(m.src);
      if (m.poster) assetPaths.add(m.poster);
    }
    for (const rel of assetPaths) {
      const full = path.join(publicDir, rel.replace(/^\/+/, ""));
      expect(fs.existsSync(full)).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(200);
    }

    const seenUrls = new Set<string>();
    for (const d of dataset.dispatches) {
      const key = d.tweetUrl.toLowerCase();
      expect(seenUrls.has(key)).toBe(false);
      seenUrls.add(key);
    }

    // Text-only dispatches must not be falsely promoted to mediaType:"video" just because their product has a launch film
    const textOnlyDispatch = dataset.dispatches.find((d) =>
      d.tweetUrl.includes("2136115095973532103"),
    );
    expect(textOnlyDispatch?.mediaType).toBe("none");
  });
});
