import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Filter, MessageSquare, Play, Search, Sparkles, X } from "lucide-react";
import { ProductBrandTitle } from "./ProductBrandTitle";
import type {
  AnomalyDataset,
  BuilderProfile,
  DispatchItem,
  ProductItem,
} from "../data/types";
import { formatNumber } from "../lib/format";
import {
  matchesDispatchFacets,
  matchesProductFacets,
  normalizeStatusFilter,
  parseSearchFacets,
} from "../lib/searchFacets";

interface CommandPaletteProps {
  open: boolean;
  dataset: AnomalyDataset;
  onSelectProduct: (slug: string) => void;
  onClose: () => void;
}

type RoutePath = "/" | "/feed" | "/team" | "/media" | "/stack" | "/graph";

type ResultItem =
  | {
      kind: "action";
      id: string;
      label: string;
      hint: string;
      run: () => void;
    }
  | { kind: "product"; product: ProductItem }
  | { kind: "dispatch"; dispatch: DispatchItem }
  | { kind: "builder"; builder: BuilderProfile }
  | {
      kind: "route";
      to: RoutePath;
      label: string;
      hint: string;
      shortcut: string;
    };

const FACET_SUGGESTIONS = [
  "by:thdxr",
  "cat:flagship",
  "status:shipped",
  "lang:blood",
  "has:video",
];

export function CommandPalette({
  open,
  dataset,
  onSelectProduct,
  onClose,
}: CommandPaletteProps) {
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setQuery("");
      setCursor(0);
      const raf = requestAnimationFrame(() => {
        setVisible(true);
        inputRef.current?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    const t = window.setTimeout(() => setMounted(false), 180);
    return () => window.clearTimeout(t);
  }, [open]);

  const humanBuilders = useMemo(
    () => dataset.builders.filter((b) => !b.isOrg),
    [dataset.builders],
  );

  const routes = useMemo<Array<Extract<ResultItem, { kind: "route" }>>>(
    () => [
      { kind: "route", to: "/", label: "Index", hint: `${dataset.stats.indexedProducts} releases & sticky cinema plate`, shortcut: "g i" },
      { kind: "route", to: "/feed", label: "Field log", hint: `${dataset.stats.dispatchesCount} release dispatches from X`, shortcut: "g f" },
      { kind: "route", to: "/team", label: "Builders", hint: `${humanBuilders.length} founders, engineers & designers`, shortcut: "g t" },
      { kind: "route", to: "/media", label: "Films & stills", hint: `${dataset.stats.videosCount} launch films, stills & marks`, shortcut: "g m" },
      { kind: "route", to: "/stack", label: "The Anomaly stack", hint: "Blood → Rune → OpenTUI → OpenCode", shortcut: "g s" },
      { kind: "route", to: "/graph", label: "Constellation graph", hint: "Interactive builder × project map", shortcut: "g g" },
    ],
    [dataset.stats.dispatchesCount, dataset.stats.indexedProducts, dataset.stats.videosCount, humanBuilders.length],
  );

  const parsed = useMemo(() => parseSearchFacets(query), [query]);

  const results = useMemo<ResultItem[]>(() => {
    const out: ResultItem[] = [];
    const hasQuery = query.trim().length > 0;
    const hasFacets = parsed.tokens.length > 0;

    // 1. Contextual Quick Filter Action when shorthand facets are entered
    if (hasFacets) {
      const matchedBuilder = parsed.by
        ? humanBuilders.find((b) => b.handle.toLowerCase() === parsed.by) ||
          humanBuilders.find(
            (b) =>
              b.handle.toLowerCase().includes(parsed.by!) ||
              b.name.toLowerCase().includes(parsed.by!),
          )
        : null;

      const indexSearch: Record<string, string | boolean | undefined> = {};
      if (parsed.text) indexSearch.q = parsed.text;
      if (parsed.cat) indexSearch.cat = parsed.cat;
      if (matchedBuilder) indexSearch.builder = matchedBuilder.handle;
      else if (parsed.by) indexSearch.builder = parsed.by;
      if (parsed.lang) indexSearch.lang = parsed.lang;
      if (parsed.hasVideo) indexSearch.videoOnly = true;
      if (parsed.isLive) indexSearch.liveOnly = true;
      const normalizedStatus = normalizeStatusFilter(parsed.status);
      if (normalizedStatus) {
        indexSearch.status = normalizedStatus;
      }

      out.push({
        kind: "action",
        id: "apply-index-facets",
        label: `Filter Index by ${parsed.tokens.map((t) => `${t.key}:${t.value}`).join(" ")}`,
        hint: "Jump to filtered Index view",
        run: () => {
          navigate({ to: "/", search: indexSearch });
        },
      });
    } else if (!hasQuery) {
      // Quick filter presets when palette opens cleanly
      out.push(
        {
          kind: "action",
          id: "preset-dec26",
          label: "Dec '26 drops",
          hint: "Filter Index to newest wave",
          run: () => navigate({ to: "/", search: { status: "new" } }),
        },
        {
          kind: "action",
          id: "preset-films",
          label: "Launch films only",
          hint: "Filter Index to releases with video",
          run: () => navigate({ to: "/", search: { videoOnly: true } }),
        },
      );
    }

    // 2. Products
    const matchedProducts = hasQuery
      ? dataset.products
          .filter((p) => matchesProductFacets(p, parsed))
          .slice(0, hasFacets ? 12 : 8)
      : dataset.products.slice(0, 6);

    for (const p of matchedProducts) out.push({ kind: "product", product: p });

    // 3. Field Dispatches (full-text search)
    if (hasQuery && (parsed.text.length >= 2 || parsed.by || parsed.hasVideo)) {
      const matchedDispatches = dataset.dispatches
        .filter((d) => matchesDispatchFacets(d, parsed))
        .slice(0, 8);
      for (const d of matchedDispatches) {
        out.push({ kind: "dispatch", dispatch: d });
      }
    }

    // 4. Builders
    if (!parsed.catRaw && !parsed.lang && !parsed.status) {
      const matchedBuilders = hasQuery
        ? humanBuilders
            .filter((b) => {
              if (parsed.by) {
                return (
                  b.handle.toLowerCase().includes(parsed.by) ||
                  b.name.toLowerCase().includes(parsed.by)
                );
              }
              return `${b.name} ${b.handle} ${b.role} ${b.bio}`
                .toLowerCase()
                .includes(parsed.text);
            })
            .slice(0, 5)
        : humanBuilders.slice(0, 4);

      for (const b of matchedBuilders) out.push({ kind: "builder", builder: b });
    }

    // 5. Routes
    if (!hasFacets) {
      const matchedRoutes = hasQuery
        ? routes.filter((r) =>
            `${r.label} ${r.hint} ${r.shortcut}`
              .toLowerCase()
              .includes(parsed.text),
          )
        : routes;
      for (const r of matchedRoutes) out.push(r);
    }

    return out;
  }, [query, parsed, dataset.products, dataset.dispatches, humanBuilders, navigate]);

  const safeCursor =
    results.length > 0 ? Math.min(cursor, results.length - 1) : 0;

  useEffect(() => {
    setCursor(0);
  }, [query]);

  useEffect(() => {
    itemRefs.current[safeCursor]?.scrollIntoView({ block: "nearest" });
  }, [safeCursor]);

  const execute = (item: ResultItem) => {
    onClose();
    if (item.kind === "action") {
      item.run();
    } else if (item.kind === "product") {
      onSelectProduct(item.product.slug);
    } else if (item.kind === "dispatch") {
      if (item.dispatch.productSlug) {
        onSelectProduct(item.dispatch.productSlug);
      } else {
        navigate({
          to: "/feed",
          search: {
            q: parsed.text || item.dispatch.productName,
            builder: item.dispatch.builderHandle,
          },
        });
      }
    } else if (item.kind === "builder") {
      navigate({ to: "/", search: { builder: item.builder.handle } });
    } else {
      navigate({ to: item.to });
    }
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) {
        e.preventDefault();
        setCursor((c) => (results.length ? (c + 1) % results.length : 0));
      } else if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) {
        e.preventDefault();
        setCursor((c) =>
          results.length ? (c - 1 + results.length) % results.length : 0,
        );
      } else if (e.key === "Enter" && results[safeCursor]) {
        e.preventDefault();
        execute(results[safeCursor]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, results, safeCursor]);

  if (!mounted) return null;

  const appendFacetToken = (token: string) => {
    const next = query.trim() ? `${query.trim()} ${token} ` : `${token} `;
    setQuery(next);
    inputRef.current?.focus();
  };

  return (
    <div
      className={`fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[8vh] sm:pt-[11vh] transition-all duration-180 ease-out ${
        visible
          ? "bg-black/75 backdrop-blur-sm opacity-100"
          : "pointer-events-none bg-black/0 opacity-0"
      }`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command search"
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-2xl overflow-hidden border border-white/[0.15] bg-[#08080a] shadow-2xl transition-all duration-180 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          visible
            ? "translate-y-0 scale-100 opacity-100"
            : "-translate-y-2 scale-[0.98] opacity-0"
        }`}
      >
        {/* Search header */}
        <div className="flex items-center gap-3 border-b border-white/[0.1] px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-white/62" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${dataset.stats.indexedProducts} releases, ${dataset.stats.dispatchesCount} dispatches, builders — or try by:thdxr lang:blood`}
            className="w-full bg-transparent text-sm text-white placeholder:text-white/58 focus-visible:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Clear"
              className="cursor-pointer p-1 text-white/62 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <kbd className="hidden sm:inline font-mono-tech border border-white/[0.12] px-1.5 py-0.5 text-[10px] text-white/62">
            ESC
          </kbd>
        </div>

        {/* Facet chips / syntax bar */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto border-b border-white/[0.07] bg-white/[0.015] px-4 py-2 font-mono-tech text-[10px]">
          {parsed.tokens.length > 0 ? (
            <>
              <span className="shrink-0 uppercase tracking-[0.1em] text-white/58">
                Active facets:
              </span>
              {parsed.tokens.map((t, i) => (
                <span
                  key={`${t.key}-${t.value}-${i}`}
                  className="shrink-0 border border-white/25 bg-white/[0.08] px-1.5 py-0.5 text-white/85"
                >
                  {t.key}:{t.value}
                </span>
              ))}
            </>
          ) : (
            <>
              <span className="shrink-0 uppercase tracking-[0.1em] text-white/58">
                Facets:
              </span>
              {FACET_SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => appendFacetToken(s)}
                  className="shrink-0 cursor-pointer border border-white/[0.1] px-1.5 py-0.5 text-white/66 transition-colors hover:border-white/35 hover:text-white"
                >
                  {s}
                </button>
              ))}
            </>
          )}
        </div>

        {/* Results */}
        <div className="max-h-[58vh] overflow-y-auto py-2">
          {results.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs text-white/62">
              No matching releases, dispatches, builders, or views.
            </div>
          ) : (
            results.map((item, idx) => {
              const active = idx === safeCursor;
              const prevKind = idx > 0 ? results[idx - 1].kind : null;
              const showGroupLabel = prevKind !== item.kind;
              const groupLabel =
                item.kind === "action"
                  ? "Quick actions"
                  : item.kind === "product"
                    ? "Releases"
                    : item.kind === "dispatch"
                      ? "Field dispatches"
                      : item.kind === "builder"
                        ? "Builders"
                        : "Navigation";

              const key =
                item.kind === "action"
                  ? `a-${item.id}`
                  : item.kind === "product"
                    ? `p-${item.product.slug}`
                    : item.kind === "dispatch"
                      ? `d-${item.dispatch.id}`
                      : item.kind === "builder"
                        ? `b-${item.builder.handle}`
                        : `r-${item.to}`;

              return (
                <div key={key}>
                  {showGroupLabel && (
                    <div className="px-4 pt-2.5 pb-1.5 anomaly-eyebrow text-[10px] text-white/58">
                      {groupLabel}
                    </div>
                  )}
                  <button
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setCursor(idx)}
                    onClick={() => execute(item)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                      active
                        ? "bg-white/[0.08] text-white"
                        : "text-white/70 hover:bg-white/[0.04]"
                    }`}
                  >
                    {item.kind === "action" ? (
                      <>
                        <div className="flex min-w-0 items-center gap-2.5">
                          {item.id === "apply-index-facets" ? (
                            <Filter className="h-3.5 w-3.5 shrink-0 text-white/66" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5 shrink-0 text-white/66" />
                          )}
                          <span className="truncate text-sm text-white/92">
                            {item.label}
                          </span>
                          <span className="hidden sm:inline truncate text-xs text-white/62">
                            {item.hint}
                          </span>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/58" />
                      </>
                    ) : item.kind === "product" ? (
                      <>
                        <div className="flex min-w-0 items-center gap-3">
                          <ProductBrandTitle
                            product={item.product}
                            size="sm"
                            active={active}
                            eager
                          />
                          {item.product.video && (
                            <Play className="h-2.5 w-2.5 shrink-0 fill-current text-white/62" />
                          )}
                          {item.product.live?.hasNewRelease && (
                            <span className="font-mono-tech shrink-0 border border-white/25 px-1 py-0.2 text-[9px] uppercase text-white/75">
                              New
                            </span>
                          )}
                          <span className="hidden sm:inline truncate text-xs text-white/62">
                            {item.product.tagline}
                          </span>
                        </div>
                        <span className="font-mono-tech shrink-0 text-[11px] text-white/62">
                          {item.product.stars > 0
                            ? formatNumber(item.product.stars)
                            : item.product.category}
                        </span>
                      </>
                    ) : item.kind === "dispatch" ? (
                      <>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-2 font-mono-tech text-[10px] text-white/62">
                            <MessageSquare className="h-2.5 w-2.5 shrink-0" />
                            <span>@{item.dispatch.builderHandle}</span>
                            <span>·</span>
                            <span className="text-white/65">
                              {item.dispatch.productName}
                            </span>
                            <span>·</span>
                            <span>{item.dispatch.date}</span>
                          </div>
                          <p className="line-clamp-1 text-xs text-white/75">
                            {item.dispatch.summary}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-white/58" />
                      </>
                    ) : item.kind === "builder" ? (
                      <>
                        <div className="flex min-w-0 items-center gap-3">
                          <img
                            src={item.builder.avatar}
                            alt={item.builder.name}
                            className="h-6 w-6 shrink-0 rounded-full bg-white/10 object-cover"
                          />
                          <div className="min-w-0">
                            <span className="text-sm text-white/90">
                              {item.builder.name}
                            </span>
                            <span className="ml-2 font-mono-tech text-[11px] text-white/62">
                              @{item.builder.handle}
                            </span>
                          </div>
                        </div>
                        <span className="font-mono-tech shrink-0 text-[11px] text-white/62">
                          {item.builder.productSlugs.length} works
                        </span>
                      </>
                    ) : (
                      <>
                        <div className="min-w-0">
                          <span className="text-sm text-white/90">
                            {item.label}
                          </span>
                          <span className="ml-2.5 text-xs text-white/62">
                            {item.hint}
                          </span>
                        </div>
                        <kbd className="font-mono-tech shrink-0 border border-white/[0.12] px-1.5 py-0.5 text-[10px] text-white/62">
                          {item.shortcut}
                        </kbd>
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer keyboard hints */}
        <div className="hidden sm:flex items-center justify-between border-t border-white/[0.08] px-4 py-2 font-mono-tech text-[10px] text-white/58">
          <span>↑↓ navigate · ↵ open · by: cat: status: lang: has:video</span>
          <span>? shortcuts · ⌘K anywhere</span>
        </div>
      </div>
    </div>
  );
}
