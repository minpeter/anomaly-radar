import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQueryStates } from "nuqs";
import { Play, Search, X } from "lucide-react";
import { CinemaPlayer } from "../components/CinemaPlayer";
import { MinimalSelect } from "../components/MinimalSelect";
import { ProductBrandTitle } from "../components/ProductBrandTitle";
import { SmoothImage } from "../components/SmoothImage";
import type { AnomalyDataset, BuilderProfile, ProductItem } from "../data/types";
import {
  CATEGORIES,
  formatNumber,
  formatReleaseTag,
  formatShortDate,
} from "../lib/format";
import { useProductNav } from "../lib/productNavContext";
import {
  isProductLive,
  matchesFreeTextWords,
  matchesLanguageFacet,
  matchesStatusFacet,
} from "../lib/searchFacets";
import { catalogParsers } from "../lib/urlState";

const ProductTable = lazy(() =>
  import("../components/ProductTable").then((m) => ({
    default: m.ProductTable,
  })),
);

interface IndexPageProps {
  dataset: AnomalyDataset;
  builderMap: Map<string, BuilderProfile>;
  isLiveSynced?: boolean;
  syncedAgo?: string | null;
  liveChangeCount?: number;
}

const ERA_GROUPS: Array<{
  id: string;
  label: string;
  note: string;
  match: (p: ProductItem) => boolean;
}> = [
  {
    id: "dec-2026",
    label: "December 2026",
    note: "The wave where the internal stack began replacing legacy software.",
    match: (p) =>
      [
        "darkline",
        "opencode",
        "bpsx",
        "blood-boy",
        "baku",
        "blood",
        "blood-motion",
        "blood-gpu",
        "bpm",
        "tear",
        "openmono",
        "hex",
        "anomaly-arcade",
      ].includes(p.slug),
  },
  {
    id: "core-stack",
    label: "Core Stack & Runtimes",
    note: "Rune, OpenTUI, Psychoscript, models.dev, and shared foundations.",
    match: (p) => p.category === "Core Stack" || p.category === "Flagship",
  },
  {
    id: "native-apps",
    label: "Native Apps",
    note: "Rust and Rune desktop tools built for speed and zero Electron.",
    match: (p) => p.category === "Native Apps",
  },
  {
    id: "systems-blood",
    label: "Blood & Systems",
    note: "Zero-unsafe language, compilers, rootless builds, and sandboxing.",
    match: (p) => p.category === "Systems & Blood",
  },
  {
    id: "agent-dev",
    label: "Agent Tools, Media & Cloud",
    note: "Browser control, profiling, audio/video tooling, and infrastructure.",
    match: (p) =>
      p.category === "Agent Tools" ||
      p.category === "Creative & Media" ||
      p.category === "Dev & Infra",
  },
  {
    id: "labs",
    label: "Labs & Experiences",
    note: "Rebase, Antarctica, WebGPU games, and weekend experiments.",
    match: (p) => p.category === "Labs & Arcade",
  },
];

function TableLoadingSkeleton() {
  return (
    <div className="space-y-3 py-4" aria-label="Loading table">
      <div className="h-7 w-full border-b border-white/[0.12] skeleton-dark opacity-45" />
      {Array.from({ length: 8 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between gap-6 border-b border-white/[0.06] py-4"
        >
          <div className="space-y-2 flex-1 max-w-md">
            <div className="h-4 w-36 skeleton-dark" />
            <div className="h-3 w-72 skeleton-dark opacity-70" />
          </div>
          <div className="hidden sm:block h-3.5 w-20 skeleton-dark opacity-60" />
          <div className="hidden md:block h-3.5 w-24 skeleton-dark opacity-60" />
          <div className="h-3.5 w-14 skeleton-dark opacity-70" />
        </div>
      ))}
    </div>
  );
}

export function IndexPage({
  dataset,
  builderMap,
  isLiveSynced,
  syncedAgo,
  liveChangeCount = 0,
}: IndexPageProps) {
  const [filters, setFilters] = useQueryStates(catalogParsers);
  const { isOverlayOpen, openProduct } = useProductNav();
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const suppressScrollSyncUntil = useRef<number>(0);

  const [activeSlug, setActiveSlug] = useState<string>("opencode");
  const [playingInline, setPlayingInline] = useState(false);
  const [plateFrameIdx, setPlateFrameIdx] = useState(0);

  const humanBuilders = useMemo(
    () => dataset.builders.filter((b) => !b.isOrg && b.productSlugs.length > 0),
    [dataset.builders],
  );

  const knownBuilderHandles = useMemo(
    () => new Set(humanBuilders.map((b) => b.handle.toLowerCase())),
    [humanBuilders],
  );

  const filteredProducts = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    const builderFilter = filters.builder.trim().toLowerCase();
    const exactBuilderMatch =
      builderFilter !== "all" && knownBuilderHandles.has(builderFilter);

    const list = dataset.products.filter((p) => {
      if (filters.cat !== "all" && p.category !== filters.cat) return false;
      if (
        filters.status !== "all" &&
        !matchesStatusFacet(p.status, filters.status)
      ) {
        return false;
      }
      if (
        filters.lang !== "all" &&
        !matchesLanguageFacet(p.language, filters.lang)
      ) {
        return false;
      }
      if (filters.videoOnly && !p.video) return false;
      if (filters.liveOnly && !isProductLive(p)) return false;
      if (builderFilter !== "all") {
        const matched = p.builders.some((b) =>
          exactBuilderMatch
            ? b.handle.toLowerCase() === builderFilter
            : b.handle.toLowerCase().includes(builderFilter) ||
              b.name.toLowerCase().includes(builderFilter),
        );
        if (!matched) return false;
      }
      if (q) {
        const hay = [
          p.name,
          p.slug,
          p.tagline,
          p.description,
          p.category,
          p.language,
          ...p.topics,
          ...p.builders.map((b) => `${b.handle} ${b.name}`),
        ]
          .join(" ")
          .toLowerCase();
        if (!matchesFreeTextWords(hay, q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (filters.sort === "stars") {
      sorted.sort((a, b) => b.stars - a.stars);
    } else if (filters.sort === "recent") {
      sorted.sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));
    } else if (filters.sort === "name") {
      sorted.sort((a, b) => a.name.localeCompare(b.name));
    }
    return sorted;
  }, [dataset.products, filters, knownBuilderHandles]);

  const hasActiveFilters =
    filters.q !== "" ||
    filters.cat !== "all" ||
    filters.builder !== "all" ||
    filters.lang !== "all" ||
    filters.status !== "all" ||
    filters.videoOnly ||
    filters.liveOnly ||
    filters.sort !== "featured";

  // Keep active preview synced to visible list
  const activeProduct = useMemo(() => {
    const found = filteredProducts.find((p) => p.slug === activeSlug);
    return found || filteredProducts[0] || dataset.products[0];
  }, [filteredProducts, activeSlug, dataset.products]);

  // Reset inline playback & scrubber frame whenever the *displayed* product changes
  // (including when filtering falls back from activeSlug to filteredProducts[0])
  useEffect(() => {
    setPlayingInline(false);
    setPlateFrameIdx(0);
  }, [activeProduct?.slug]);

  // Grouped ledger sections when viewing unfiltered default ledger
  const groupedSections = useMemo(() => {
    if (hasActiveFilters) {
      return [
        {
          id: "filtered",
          label: "Matching releases",
          note: `${filteredProducts.length} of ${dataset.products.length} indexed works`,
          items: filteredProducts,
        },
      ];
    }

    const assigned = new Set<string>();
    return ERA_GROUPS.map((g) => {
      const items = filteredProducts.filter((p) => {
        if (assigned.has(p.slug)) return false;
        if (g.match(p)) {
          assigned.add(p.slug);
          return true;
        }
        return false;
      });
      return { id: g.id, label: g.label, note: g.note, items };
    }).filter((g) => g.items.length > 0);
  }, [filteredProducts, hasActiveFilters, dataset.products.length]);

  const flatOrder = useMemo(
    () => groupedSections.flatMap((s) => s.items),
    [groupedSections],
  );

  const activeIndex = useMemo(
    () => flatOrder.findIndex((p) => p.slug === activeProduct?.slug),
    [flatOrder, activeProduct],
  );

  const setRowRef = useCallback(
    (slug: string, el: HTMLButtonElement | null) => {
      if (el) rowRefs.current.set(slug, el);
      else rowRefs.current.delete(slug);
    },
    [],
  );

  // Quietly prefetch neighbor hero images & builder avatars so gliding through the ledger has 0ms swap latency
  useEffect(() => {
    if (activeIndex < 0) return;
    const offsets = [-1, 0, 1, 2, 3];
    for (const offset of offsets) {
      const neighbor = flatOrder[activeIndex + offset];
      if (!neighbor) continue;
      if (neighbor.heroImage) {
        const preload = new Image();
        preload.decoding = "async";
        preload.src = neighbor.heroImage;
      }
      for (const b of neighbor.builders.slice(0, 3)) {
        const prof = builderMap.get(b.handle.toLowerCase());
        if (prof?.avatar) {
          const av = new Image();
          av.decoding = "async";
          av.src = prof.avatar;
        }
      }
    }
  }, [activeIndex, flatOrder, builderMap]);

  // Smart scroll-sync on Tablet/Desktop: if the active row scrolls off-screen,
  // automatically glide the sticky Cinema Plate to the row currently under the reader's gaze.
  useEffect(() => {
    if (filters.view !== "grid" || flatOrder.length === 0) return;
    let rafId = 0;

    const syncOnScroll = () => {
      rafId = 0;
      if (window.innerWidth < 768) return;
      if (Date.now() < suppressScrollSyncUntil.current) return;
      if (playingInline) return;

      const currentEl = activeProduct
        ? rowRefs.current.get(activeProduct.slug)
        : undefined;
      if (currentEl) {
        const rect = currentEl.getBoundingClientRect();
        // If current active row is still comfortably visible in viewport, respect user's selection
        if (rect.top >= 68 && rect.bottom <= window.innerHeight - 40) {
          return;
        }
      }

      // Find the row closest to the natural upper-third reading anchor (~190px from top)
      const anchorY = 190;
      let bestSlug: string | null = null;
      let bestDist = Infinity;

      for (const item of flatOrder) {
        const el = rowRefs.current.get(item.slug);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 72 || rect.top > window.innerHeight - 40) continue;
        const dist = Math.abs(rect.top + rect.height * 0.4 - anchorY);
        if (dist < bestDist) {
          bestDist = dist;
          bestSlug = item.slug;
        }
      }

      if (bestSlug && bestSlug !== activeProduct?.slug) {
        setActiveSlug(bestSlug);
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(syncOnScroll);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [filters.view, flatOrder, activeProduct, playingInline]);

  // Keyboard shortcuts: `/` focuses search, ArrowUp/Down (or j/k) glides through ledger + scrolls row into view
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isOverlayOpen) return; // Let ProductDrawer / modals own arrow/enter/esc keys while open
      const tag = document.activeElement?.tagName;
      const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (e.key === "Escape" && typing && filters.q) {
        setFilters({ q: "" });
        return;
      }
      if (typing || flatOrder.length === 0) return;

      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        const idx = flatOrder.findIndex((p) => p.slug === activeProduct?.slug);
        const next = flatOrder[(idx + 1) % flatOrder.length];
        if (next) {
          suppressScrollSyncUntil.current = Date.now() + 450;
          setActiveSlug(next.slug);
          rowRefs.current.get(next.slug)?.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
          });
        }
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        const idx = flatOrder.findIndex((p) => p.slug === activeProduct?.slug);
        const prev = flatOrder[(idx - 1 + flatOrder.length) % flatOrder.length];
        if (prev) {
          suppressScrollSyncUntil.current = Date.now() + 450;
          setActiveSlug(prev.slug);
          rowRefs.current.get(prev.slug)?.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
          });
        }
      } else if (e.key === " " && activeProduct?.video) {
        if (document.activeElement === document.body) {
          e.preventDefault();
          setPlayingInline((p) => !p);
        }
      } else if (e.key === "Enter" && activeProduct) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== "A" && activeTag !== "BUTTON") {
          e.preventDefault();
          openProduct(activeProduct.slug);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flatOrder, activeProduct, filters.view, filters.q, isOverlayOpen, setFilters, openProduct]);

  const resetAll = () => {
    setFilters({
      q: "",
      cat: "all",
      builder: "all",
      lang: "all",
      status: "all",
      videoOnly: false,
      liveOnly: false,
      sort: "featured",
    });
  };

  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      {/* HERO: Authentic anoma.ly pure-black floating logo monolith */}
      <section className="pt-4 pb-4 sm:pt-7 sm:pb-6">
        <div className="flex min-h-[104px] sm:min-h-[148px] items-center justify-center py-2">
          <img
            src="/assets/brand/anomaly-logo-flip.gif"
            alt="Anomaly"
            className="w-[min(64vw,340px)] h-auto select-none"
          />
        </div>

        {/* Quiet right-aligned OpenCode makers mark */}
        <div className="flex justify-end pb-3">
          <a
            href="https://opencode.ai"
            target="_blank"
            rel="noopener noreferrer"
            className="group inline-flex items-center gap-3 text-white/62 transition-colors hover:text-white/75"
          >
            <span className="anomaly-eyebrow text-[10px]">Creators of</span>
            <img
              src="/assets/brand/opencode-wordmark-dark.svg"
              alt="OpenCode"
              className="h-3.5 w-auto opacity-55 transition-opacity group-hover:opacity-95"
            />
          </a>
        </div>

        {/* Single razor hairline + calm display title */}
        <div className="flex flex-col gap-2.5 border-t border-white/[0.16] pt-4 md:flex-row md:items-end md:justify-between">
          <h1 className="anomaly-display text-[clamp(2rem,4.6vw,4.1rem)] text-white">
            Looking for anomalies.
          </h1>
          <div className="max-w-xs space-y-1.5 text-[13px] leading-relaxed text-white/66 md:text-right">
            <p>
              {dataset.stats.indexedProducts} products,{" "}
              {dataset.stats.buildersCount} builders, and{" "}
              {dataset.stats.videosCount} launch films tracked from @anomalyco.
            </p>
            {isLiveSynced && syncedAgo && (
              <p className="inline-flex items-center gap-1.5 font-mono-tech text-[10px] tracking-[0.06em] text-white/66 md:justify-end">
                <span className="h-1.5 w-1.5 rounded-full bg-white/75" />
                <span>Live synced · {syncedAgo}</span>
                {liveChangeCount > 0 && (
                  <span className="text-white/58">
                    · {liveChangeCount} updated
                  </span>
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* QUIET FILTER & SEARCH BAR — single hairline, horizontal mobile rail */}
      <section className="border-y border-white/[0.12] py-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
          {/* Hairline search input with quick clear button */}
          <div className="relative flex-1 min-w-[200px] max-w-md border-b border-white/[0.18] focus-within:border-white/70 transition-colors">
            <Search className="pointer-events-none absolute top-1/2 left-0 h-3.5 w-3.5 -translate-y-1/2 text-white/58" />
            <input
              ref={searchInputRef}
              type="text"
              value={filters.q}
              onChange={(e) => setFilters({ q: e.target.value })}
              placeholder="Find a product, builder, or language..."
              className="w-full bg-transparent py-1.5 pr-8 pl-6 text-[13px] text-white placeholder:text-white/58 focus-visible:outline-none"
            />
            {filters.q ? (
              <button
                type="button"
                onClick={() => setFilters({ q: "" })}
                aria-label="Clear search"
                className="absolute top-1/2 right-0 -translate-y-1/2 cursor-pointer p-1 text-white/62 transition-colors hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            ) : (
              <span className="font-mono-tech pointer-events-none hidden sm:inline absolute top-1/2 right-0 -translate-y-1/2 text-[11px] text-white/58">
                /
              </span>
            )}
          </div>

          {/* Quiet right controls */}
          <div className="flex flex-wrap items-center gap-4 sm:gap-5 text-[12px] text-white/66">
            <MinimalSelect
              ariaLabel="Filter by builder"
              value={filters.builder}
              onChange={(val) => setFilters({ builder: val })}
              menuWidthClass="w-60"
              options={[
                {
                  value: "all",
                  label: "All builders",
                  meta: String(humanBuilders.length),
                },
                ...humanBuilders.map((b) => ({
                  value: b.handle,
                  label: b.name,
                  meta: String(b.productSlugs.length),
                  avatar: b.avatar,
                })),
              ]}
            />

            <button
              type="button"
              onClick={() => setFilters({ videoOnly: !filters.videoOnly })}
              className={`cursor-pointer transition-colors ${
                filters.videoOnly
                  ? "font-medium text-white"
                  : "text-white/66 hover:text-white"
              }`}
            >
              Films only
            </button>

            <MinimalSelect
              ariaLabel="Sort products"
              value={filters.sort}
              onChange={(val) =>
                setFilters({
                  sort: val as "featured" | "stars" | "recent" | "name",
                })
              }
              menuWidthClass="w-44"
              options={[
                { value: "featured", label: "Curated" },
                { value: "stars", label: "Most starred" },
                { value: "recent", label: "Recently shipped" },
                { value: "name", label: "A – Z" },
              ]}
            />

            <div className="hidden sm:flex items-center gap-3 border-l border-white/[0.12] pl-4">
              <button
                type="button"
                onClick={() => setFilters({ view: "grid" })}
                className={`cursor-pointer transition-colors ${
                  filters.view === "grid"
                    ? "font-medium text-white"
                    : "text-white/62 hover:text-white"
                }`}
              >
                Ledger
              </button>
              <button
                type="button"
                onClick={() => setFilters({ view: "table" })}
                className={`cursor-pointer transition-colors ${
                  filters.view === "table"
                    ? "font-medium text-white"
                    : "text-white/62 hover:text-white"
                }`}
              >
                Table
              </button>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="cursor-pointer text-white/66 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Quiet plain-text category tabs — single smooth horizontal scroll rail on mobile */}
        <div className="no-scrollbar -mx-5 flex items-center gap-x-5 overflow-x-auto px-5 pb-0.5 text-[12px] whitespace-nowrap sm:mx-0 sm:flex-wrap sm:gap-y-2 sm:overflow-visible sm:px-0">
          <button
            type="button"
            onClick={() => setFilters({ cat: "all" })}
            className={`shrink-0 cursor-pointer py-0.5 transition-colors ${
              filters.cat === "all"
                ? "font-medium text-white"
                : "text-white/62 hover:text-white/80"
            }`}
          >
            All{" "}
            <span className="font-mono-tech text-[10px] text-white/58">
              {dataset.products.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() =>
              setFilters({
                status: filters.status === "new" ? "all" : "new",
              })
            }
            className={`shrink-0 cursor-pointer py-0.5 transition-colors ${
              filters.status === "new"
                ? "font-medium text-white"
                : "text-white/62 hover:text-white/80"
            }`}
          >
            Dec &rsquo;26
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() =>
                setFilters({ cat: filters.cat === cat ? "all" : cat })
              }
              className={`shrink-0 cursor-pointer py-0.5 transition-colors ${
                filters.cat === cat
                  ? "font-medium text-white"
                  : "text-white/62 hover:text-white/80"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* MAIN INDEX */}
      {filteredProducts.length === 0 ? (
        <div className="py-24 text-center">
          <p className="text-base text-white/75">
            No products match that filter.
          </p>
          <p className="mt-1 text-xs text-white/62">
            Try clearing search or switching builders.
          </p>
          <button
            type="button"
            onClick={resetAll}
            className="mt-4 cursor-pointer border-b border-white/45 pb-0.5 text-sm text-white/80 hover:border-white hover:text-white"
          >
            Clear filters
          </button>
        </div>
      ) : filters.view === "table" ? (
        <div className="py-6">
          <Suspense fallback={<TableLoadingSkeleton />}>
            <ProductTable
              products={filteredProducts}
              builderMap={builderMap}
              onSelect={(slug) => openProduct(slug)}
            />
          </Suspense>
        </div>
      ) : (
        <section className="grid grid-cols-1 gap-8 py-7 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:gap-8 lg:grid-cols-[minmax(0,1.32fr)_minmax(0,1fr)] lg:gap-12">
          {/* LEFT: Unboxed Typographic Ledger */}
          <div className="space-y-12">
            {groupedSections.map((group) => (
              <div key={group.id}>
                <div className="mb-3 flex flex-col gap-1 border-b border-white/[0.14] pb-3 sm:flex-row sm:items-baseline sm:justify-between">
                  <h2 className="anomaly-eyebrow text-white/75">
                    {group.label}
                  </h2>
                  <p className="text-xs text-white/62">{group.note}</p>
                </div>

                <div>
                  {group.items.map((product, rowIdx) => {
                    const isActive = activeProduct?.slug === product.slug;
                    const leadBuilder = product.builders[0];
                    return (
                      <button
                        key={product.slug}
                        ref={(el) => setRowRef(product.slug, el)}
                        type="button"
                        data-active={isActive ? "true" : "false"}
                        onPointerEnter={(e) => {
                          if (e.pointerType === "mouse") {
                            suppressScrollSyncUntil.current = Date.now() + 250;
                            setActiveSlug(product.slug);
                          }
                        }}
                        onFocus={() => setActiveSlug(product.slug)}
                        onClick={() => {
                          setActiveSlug(product.slug);
                          openProduct(product.slug);
                        }}
                        className="ledger-row group flex w-full cursor-pointer items-start justify-between gap-4 py-[18px] pr-3 pl-3 text-left"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                            <ProductBrandTitle
                              product={product}
                              size="md"
                              active={isActive}
                              eager={group.id === "dec-2026" || rowIdx < 6}
                            />
                            {product.video && (
                              <span className="font-mono-tech translate-y-[0.5px] text-[10px] tracking-[0.12em] uppercase text-white/58">
                                Film
                              </span>
                            )}
                            {product.live?.isNewlyDiscovered && (
                              <span className="font-mono-tech border border-white/25 px-1.5 py-0.5 text-[9px] tracking-[0.1em] uppercase text-white/80">
                                New repo
                              </span>
                            )}
                            {!product.live?.isNewlyDiscovered &&
                              product.live?.hasNewRelease && (
                                <span className="font-mono-tech border border-white/20 px-1.5 py-0.5 text-[9px] tracking-[0.1em] uppercase text-white/72">
                                  New release
                                </span>
                              )}
                            {!product.live?.isNewlyDiscovered &&
                              !product.live?.hasNewRelease &&
                              product.live?.recentlyPushed && (
                                <span className="font-mono-tech text-[9px] tracking-[0.1em] uppercase text-white/62">
                                  Pushed
                                </span>
                              )}
                          </div>
                          <p className="mt-2 line-clamp-2 sm:line-clamp-1 text-[13px] leading-snug text-white/66">
                            {product.tagline}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-white/58">
                            <span>
                              {leadBuilder ? leadBuilder.name : "Anomaly"}
                            </span>
                            <span>{product.language}</span>
                            {formatReleaseTag(product.latestRelease) && (
                              <span className="font-mono-tech">
                                {formatReleaseTag(product.latestRelease)}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Right column: stars + live star delta + compact mobile thumbnail preview */}
                        <div className="flex shrink-0 flex-col items-end gap-1.5 pt-[8px]">
                          <div className="text-right font-mono-tech text-xs text-white/62">
                            {product.stars > 0 ? (
                              <span className={isActive ? "text-white/80" : ""}>
                                {formatNumber(product.stars)}
                              </span>
                            ) : (
                              <span className="text-white/58">—</span>
                            )}
                          </div>
                          {product.live && product.live.starDelta > 0 && (
                            <span className="font-mono-tech text-[10px] text-white/58">
                              +{formatNumber(product.live.starDelta)}
                            </span>
                          )}

                          {product.heroImage && (
                            <div className="relative h-9 w-14 overflow-hidden border border-white/[0.1] bg-[#0a0a0c] md:hidden">
                              <img
                                src={product.heroImage}
                                alt=""
                                loading={rowIdx < 6 ? "eager" : "lazy"}
                                className="h-full w-full object-cover opacity-85"
                              />
                              {product.video && (
                                <span className="absolute right-1 bottom-1 flex h-3.5 w-3.5 items-center justify-center bg-black/80 text-white/85">
                                  <Play className="h-2 w-2 fill-current" />
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {/* RIGHT: Sticky Dark Cinema Preview Plate — follows scroll on Tablet (md+) & Desktop (lg+) */}
          {activeProduct && (() => {
            const frames = Array.from(
              new Set(
                [activeProduct.heroImage, ...activeProduct.gallery].filter(
                  (x): x is string => Boolean(x),
                ),
              ),
            ).slice(0, 6);
            const safePlateFrameIdx =
              frames.length > 0 ? Math.min(plateFrameIdx, frames.length - 1) : 0;
            const currentStill =
              frames[safePlateFrameIdx] || activeProduct.heroImage;
            const invertLightCard = currentStill?.endsWith("/opentui.png");

            return (
            <aside className="hidden md:block md:self-start md:sticky md:top-[76px] md:max-h-[calc(100dvh-96px)] md:overflow-y-auto no-scrollbar">
              <div className="space-y-4 pb-2">
                {/* 16:10 un-scrimmed media stage — crossfades smoothly with zero black flash */}
                <div className="space-y-2">
                  <div className="relative aspect-[16/10] w-full overflow-hidden border border-white/[0.09] bg-black">
                    {playingInline && activeProduct.video ? (
                      <CinemaPlayer
                        key={activeProduct.video}
                        src={activeProduct.video}
                        poster={currentStill}
                        title={activeProduct.name}
                        priority
                        autoStart
                        className="h-full aspect-auto"
                      />
                    ) : currentStill ? (
                      <>
                        <SmoothImage
                          src={currentStill}
                          alt={activeProduct.name}
                          loading="eager"
                          decoding="sync"
                          fetchPriority="high"
                          keepPrevious
                          className={`object-contain ${
                            invertLightCard ? "invert" : "bg-black"
                          }`}
                        />
                        {activeProduct.video && (
                          <button
                            type="button"
                            onClick={() => setPlayingInline(true)}
                            aria-label={`Play ${activeProduct.name} film`}
                            className="absolute right-3 bottom-3 inline-flex cursor-pointer items-center gap-1.5 border border-white/20 bg-black/80 px-2.5 py-1.5 font-mono-tech text-[10px] uppercase tracking-[0.12em] text-white/85 backdrop-blur-sm transition-all duration-150 hover:border-white/60 hover:bg-black/95 hover:text-white"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            Play film
                          </button>
                        )}
                      </>
                    ) : activeProduct.video ? (
                      <CinemaPlayer
                        src={activeProduct.video}
                        title={activeProduct.name}
                        className="h-full aspect-auto"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center">
                        <span className="anomaly-display text-3xl text-white/58">
                          {activeProduct.name}
                        </span>
                        <span className="mt-2 font-mono-tech text-[10px] tracking-[0.12em] uppercase text-white/58">
                          {activeProduct.language} · {activeProduct.category}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Quiet hairline multi-frame scrubber when product has multiple stills or film */}
                  {(frames.length > 1 || (activeProduct.video && frames.length >= 1)) && (
                    <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px]">
                      <div className="flex items-center gap-1.5">
                        {activeProduct.video && (
                          <button
                            type="button"
                            onClick={() => setPlayingInline((v) => !v)}
                            className={`inline-flex cursor-pointer items-center gap-1 px-2 py-0.5 uppercase tracking-[0.1em] transition-colors ${
                              playingInline
                                ? "bg-white/[0.12] text-white"
                                : "text-white/62 hover:text-white/80"
                            }`}
                          >
                            <Play className="h-2.5 w-2.5 fill-current" />
                            Film
                          </button>
                        )}
                        {frames.map((frameUrl, fIdx) => {
                          const selected =
                            !playingInline && safePlateFrameIdx === fIdx;
                          return (
                            <button
                              key={frameUrl}
                              type="button"
                              onClick={() => {
                                setPlayingInline(false);
                                setPlateFrameIdx(fIdx);
                              }}
                              className={`cursor-pointer px-1.5 py-0.5 transition-colors ${
                                selected
                                  ? "bg-white/[0.12] text-white"
                                  : "text-white/58 hover:text-white/80"
                              }`}
                            >
                              {String(fIdx + 1).padStart(2, "0")}
                            </button>
                          );
                        })}
                      </div>
                      {activeProduct.video && (
                        <span className="hidden xl:inline text-white/58">
                          Space to play
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Plate metadata */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 font-mono-tech text-[10px] tracking-[0.12em] uppercase text-white/62">
                    <span>
                      {activeProduct.category} ·{" "}
                      {formatShortDate(activeProduct.pushedAt)}
                    </span>
                    {activeProduct.stars > 0 && (
                      <span>{activeProduct.stars.toLocaleString()} stars</span>
                    )}
                  </div>

                  <div key={activeProduct.slug} className="animate-plate-fade">
                    <h3 className="flex items-center">
                      <ProductBrandTitle
                        product={activeProduct}
                        size="lg"
                        active
                        eager
                      />
                    </h3>
                    <p className="mt-2.5 text-sm leading-relaxed text-white/62">
                      {activeProduct.tagline}
                    </p>
                  </div>

                  {/* Key builders — click any builder to filter the index directly */}
                  {activeProduct.builders.length > 0 && (
                    <div className="flex items-center gap-3 pt-0.5">
                      <div className="flex -space-x-2">
                        {activeProduct.builders.slice(0, 3).map((b) => {
                          const prof = builderMap.get(b.handle.toLowerCase());
                          return (
                            <button
                              key={b.handle}
                              type="button"
                              onClick={() => setFilters({ builder: b.handle })}
                              title={`Filter by ${b.name}`}
                              className="cursor-pointer transition-transform hover:z-10 hover:scale-105"
                            >
                              <img
                                src={prof?.avatar || "/assets/brand/icon-512.png"}
                                alt={b.name}
                                loading="eager"
                                decoding="sync"
                                className="h-7 w-7 rounded-full border border-black bg-[#16161a] ring-1 ring-white/[0.14] object-cover"
                              />
                            </button>
                          );
                        })}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-1 text-xs text-white/66">
                        {activeProduct.builders.slice(0, 2).map((b, i) => (
                          <span key={b.handle} className="inline-flex items-center">
                            <button
                              type="button"
                              onClick={() => setFilters({ builder: b.handle })}
                              className="cursor-pointer transition-colors hover:text-white"
                            >
                              {b.name}
                            </button>
                            {i === 0 && activeProduct.builders.length > 1 && (
                              <span>,</span>
                            )}
                          </span>
                        ))}
                        {activeProduct.builders.length > 2 && (
                          <span className="text-white/58">
                            and {activeProduct.builders.length - 2} more
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Quiet text actions + subtle position indicator */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4 text-[12px]">
                    <div className="flex flex-wrap items-center gap-5">
                      <button
                        type="button"
                        onClick={() => openProduct(activeProduct.slug)}
                        className="cursor-pointer border-b border-white/45 pb-0.5 text-white transition-colors hover:border-white"
                      >
                        Open full file
                      </button>
                      {activeProduct.homepage && (
                        <a
                          href={activeProduct.homepage}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-white/66 transition-colors hover:text-white"
                        >
                          Website
                        </a>
                      )}
                      {activeProduct.githubUrl && (
                        <a
                          href={activeProduct.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-white/66 transition-colors hover:text-white"
                        >
                          Source
                        </a>
                      )}
                      {activeProduct.video && !playingInline && (
                        <button
                          type="button"
                          onClick={() => setPlayingInline(true)}
                          className="inline-flex cursor-pointer items-center gap-1 text-white/66 transition-colors hover:text-white"
                        >
                          <Play className="h-3 w-3" />
                          Watch film
                        </button>
                      )}
                    </div>

                    {activeIndex >= 0 && (
                      <span className="hidden xl:inline font-mono-tech text-[10px] text-white/58">
                        {String(activeIndex + 1).padStart(2, "0")} /{" "}
                        {String(flatOrder.length).padStart(2, "0")} · ↑↓
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </aside>
            );
          })()}
        </section>
      )}
    </div>
  );
}
