import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, ChevronLeft, ChevronRight, Copy, Play, X } from "lucide-react";
import { CinemaPlayer } from "./CinemaPlayer";
import { ProductBrandTitle } from "./ProductBrandTitle";
import { SmoothImage } from "./SmoothImage";
import type { BuilderProfile, DispatchItem, ProductItem } from "../data/types";
import { formatNumber, formatReleaseTag, formatShortDate } from "../lib/format";

interface ProductDrawerProps {
  product: ProductItem | null;
  allProducts: ProductItem[];
  builderMap: Map<string, BuilderProfile>;
  dispatches: DispatchItem[];
  isTopMost?: boolean;
  onSelectSlug: (slug: string) => void;
  onClose: () => void;
}

export function ProductDrawer({
  product,
  allProducts,
  builderMap,
  dispatches,
  isTopMost = true,
  onSelectSlug,
  onClose,
}: ProductDrawerProps) {
  const navigate = useNavigate();
  const [renderedProduct, setRenderedProduct] = useState<ProductItem | null>(
    product,
  );
  const [visible, setVisible] = useState(false);
  const [activeMedia, setActiveMedia] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  // Smooth enter/exit mount lifecycle
  useEffect(() => {
    if (product) {
      setRenderedProduct(product);
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    }
    setVisible(false);
    const timer = window.setTimeout(() => setRenderedProduct(null), 240);
    return () => window.clearTimeout(timer);
  }, [product]);

  // Reset active media stage cleanly when switching products
  useEffect(() => {
    if (!renderedProduct) return;
    setActiveMedia(
      renderedProduct.video
        ? "__video__"
        : renderedProduct.gallery[0] || renderedProduct.heroImage || null,
    );
  }, [renderedProduct]);

  // Lock background scroll while drawer is open
  useEffect(() => {
    if (!product) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [product]);

  const currentIdx = renderedProduct
    ? allProducts.findIndex((p) => p.slug === renderedProduct.slug)
    : -1;
  const prevProduct =
    currentIdx > 0
      ? allProducts[currentIdx - 1]
      : allProducts[allProducts.length - 1] || null;
  const nextProduct =
    currentIdx >= 0 && currentIdx < allProducts.length - 1
      ? allProducts[currentIdx + 1]
      : allProducts[0] || null;

  // Keyboard shortcuts: Escape closes, Left/Right steps through catalog (only when top-most overlay)
  useEffect(() => {
    if (!product || !isTopMost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      } else if (e.key === "ArrowLeft" && prevProduct) {
        e.preventDefault();
        onSelectSlug(prevProduct.slug);
      } else if (e.key === "ArrowRight" && nextProduct) {
        e.preventDefault();
        onSelectSlug(nextProduct.slug);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [product, isTopMost, prevProduct, nextProduct, onSelectSlug, onClose]);

  if (!renderedProduct) return null;

  const relatedDispatches = dispatches
    .filter((d) => d.productSlug === renderedProduct.slug)
    .slice(0, 6);

  const handleCopyLink = () => {
    const shareUrl = `${window.location.origin}/p/${encodeURIComponent(renderedProduct.slug)}`;
    navigator.clipboard.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-end transition-colors duration-240 ease-out ${
        visible ? "bg-black/75 backdrop-blur-[2px]" : "pointer-events-none bg-black/0"
      }`}
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={renderedProduct.name}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={(e) => {
          const t = e.touches[0];
          if (t) touchStart.current = { x: t.clientX, y: t.clientY };
        }}
        onTouchEnd={(e) => {
          const start = touchStart.current;
          touchStart.current = null;
          const t = e.changedTouches[0];
          if (!start || !t) return;
          const dx = t.clientX - start.x;
          const dy = t.clientY - start.y;
          // Horizontal swipe > 68px (and predominantly horizontal) steps prev/next product
          if (Math.abs(dx) > 68 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            if (dx < 0 && nextProduct) onSelectSlug(nextProduct.slug);
            else if (dx > 0 && prevProduct) onSelectSlug(prevProduct.slug);
          }
        }}
        className={`flex h-full w-full max-w-2xl flex-col overflow-y-auto border-l border-white/[0.12] bg-[#060607] text-white transition-transform duration-240 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          visible ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Minimal sticky top bar with prev/next stepping */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/[0.08] bg-[#060607]/95 px-5 py-3.5 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 text-xs text-white/66">
            <span className="anomaly-eyebrow truncate text-white/70">
              {renderedProduct.category}
            </span>
            <span className="text-white/58">/</span>
            <span className="font-mono-tech shrink-0 text-[11px] text-white/66">
              {formatReleaseTag(renderedProduct.latestRelease) ||
                formatShortDate(renderedProduct.pushedAt)}
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-3">
            {allProducts.length > 1 && prevProduct && nextProduct && (
              <div className="flex items-center gap-0.5 border-r border-white/[0.1] pr-2 sm:pr-3">
                <button
                  type="button"
                  onClick={() => onSelectSlug(prevProduct.slug)}
                  aria-label={`Previous: ${prevProduct.name}`}
                  title={`Previous (${prevProduct.name}) · ←`}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center text-white/66 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                {currentIdx >= 0 && (
                  <span className="hidden font-mono-tech text-[10px] text-white/58 sm:inline px-1">
                    {String(currentIdx + 1).padStart(2, "0")}/
                    {String(allProducts.length).padStart(2, "0")}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onSelectSlug(nextProduct.slug)}
                  aria-label={`Next: ${nextProduct.name}`}
                  title={`Next (${nextProduct.name}) · →`}
                  className="flex h-7 w-7 cursor-pointer items-center justify-center text-white/66 transition-colors hover:bg-white/[0.06] hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex cursor-pointer items-center gap-1.5 px-1.5 py-1 text-xs text-white/66 transition-colors hover:text-white"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5 text-white" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {copied ? "Copied" : "Share"}
              </span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close product file"
              className="flex h-8 w-8 cursor-pointer items-center justify-center text-white/66 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-8 p-5 pb-12 sm:p-8">
          {/* Title & essence */}
          <div className="space-y-3.5">
            <h2 className="flex items-center">
              <ProductBrandTitle
                product={renderedProduct}
                size="lg"
                active
                eager
              />
            </h2>
            <p className="text-[15px] leading-relaxed text-white/68">
              {renderedProduct.tagline}
            </p>
          </div>

          {/* Quiet inline facts (no KPI boxes) */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-white/[0.08] py-3.5 font-mono-tech text-xs text-white/66">
            {renderedProduct.stars > 0 && (
              <span>
                <strong className="font-medium text-white">
                  {formatNumber(renderedProduct.stars)}
                </strong>{" "}
                stars
                {renderedProduct.live && renderedProduct.live.starDelta > 0 && (
                  <span className="ml-1.5 text-[10px] text-white/75">
                    +{formatNumber(renderedProduct.live.starDelta)}
                  </span>
                )}
              </span>
            )}
            <span>
              <strong className="font-medium text-white">
                {renderedProduct.language}
              </strong>
            </span>
            {formatReleaseTag(renderedProduct.latestRelease) && (
              <span>
                release{" "}
                <strong className="font-medium text-white">
                  {formatReleaseTag(renderedProduct.latestRelease)}
                </strong>
                {renderedProduct.live?.hasNewRelease && (
                  <span className="ml-1.5 border border-white/25 px-1 py-0.5 text-[9px] uppercase tracking-[0.1em] text-white/80">
                    New
                  </span>
                )}
              </span>
            )}
            <span>
              updated {formatShortDate(renderedProduct.pushedAt)}
              {renderedProduct.live?.recentlyPushed && (
                <span className="ml-1.5 text-[10px] uppercase tracking-[0.08em] text-white/70">
                  · active
                </span>
              )}
            </span>
          </div>

          {/* Clean action links */}
          <div className="flex flex-wrap items-center gap-6 text-[13px]">
            {renderedProduct.homepage && (
              <a
                href={renderedProduct.homepage}
                target="_blank"
                rel="noopener noreferrer"
                className="border-b border-white/60 pb-0.5 font-medium text-white transition-colors hover:border-white"
              >
                Visit website
              </a>
            )}
            {renderedProduct.githubUrl && (
              <a
                href={renderedProduct.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="border-b border-white/25 pb-0.5 text-white/75 transition-colors hover:border-white hover:text-white"
              >
                GitHub repository
              </a>
            )}
            {renderedProduct.xUrl && (
              <a
                href={renderedProduct.xUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="border-b border-white/25 pb-0.5 text-white/75 transition-colors hover:border-white hover:text-white"
              >
                Launch post on X
              </a>
            )}
          </div>

          {/* Un-scrimmed Cinema Stage with buffering-safe video + crossfade stills */}
          {(renderedProduct.video || renderedProduct.gallery.length > 0) && (
            <div className="space-y-3">
              <div className="overflow-hidden border border-white/[0.08] bg-black">
                {activeMedia === "__video__" && renderedProduct.video ? (
                  <CinemaPlayer
                    key={renderedProduct.video}
                    src={renderedProduct.video}
                    poster={renderedProduct.heroImage}
                    title={renderedProduct.name}
                    priority
                    autoStart
                  />
                ) : activeMedia ? (
                  <div className="aspect-[16/10] w-full bg-black">
                    <SmoothImage
                      src={activeMedia}
                      alt={`${renderedProduct.name} visual`}
                      loading="eager"
                      decoding="sync"
                      keepPrevious
                      className={`object-contain ${
                        activeMedia.endsWith("/opentui.png")
                          ? "invert"
                          : "bg-black"
                      }`}
                    />
                  </div>
                ) : null}
              </div>

              {(renderedProduct.video ? 1 : 0) + renderedProduct.gallery.length >
                1 && (
                <div className="flex flex-wrap items-center gap-2">
                  {renderedProduct.video && (
                    <button
                      type="button"
                      onClick={() => setActiveMedia("__video__")}
                      className={`inline-flex cursor-pointer items-center gap-1.5 border px-3 py-1.5 font-mono-tech text-[11px] transition-colors ${
                        activeMedia === "__video__"
                          ? "border-white/55 bg-white/[0.1] text-white"
                          : "border-white/[0.14] bg-white/[0.03] text-white/66 hover:text-white"
                      }`}
                    >
                      <Play className="h-3 w-3 fill-current" />
                      Film
                    </button>
                  )}
                  {renderedProduct.gallery.map((img, idx) => (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setActiveMedia(img)}
                      className={`h-11 w-18 cursor-pointer overflow-hidden transition-opacity ${
                        activeMedia === img
                          ? "opacity-100 ring-1 ring-white/75"
                          : "opacity-45 hover:opacity-85"
                      }`}
                    >
                      <img
                        src={img}
                        alt={`Frame ${idx + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Field notes */}
          {renderedProduct.highlights.length > 0 && (
            <div className="space-y-3 border-t border-white/[0.08] pt-6">
              <h3 className="anomaly-eyebrow text-white/62">Field notes</h3>
              <ul className="space-y-2.5 text-sm leading-relaxed text-white/75">
                {renderedProduct.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-3">
                    <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-white/45" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Builders */}
          {renderedProduct.builders.length > 0 && (
            <div className="space-y-3 border-t border-white/[0.08] pt-6">
              <h3 className="anomaly-eyebrow text-white/62">Builders</h3>
              <div className="divide-y divide-white/[0.07]">
                {renderedProduct.builders.map((b) => {
                  const prof = builderMap.get(b.handle.toLowerCase());
                  return (
                    <button
                      key={b.handle}
                      type="button"
                      onClick={() => {
                        navigate({
                          to: "/",
                          search: (prev: Record<string, unknown>) => ({
                            ...prev,
                            builder: b.handle,
                            item: undefined,
                            product: undefined,
                          }),
                        });
                      }}
                      className="group flex w-full cursor-pointer items-center justify-between gap-3 py-3 text-left transition-colors hover:text-white"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <img
                          src={prof?.avatar || "/assets/brand/icon-512.png"}
                          alt={b.name}
                          className="portrait-mono h-8 w-8 shrink-0 rounded-full object-cover"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm text-white/90 group-hover:text-white">
                            {b.name}
                          </div>
                          <div className="truncate font-mono-tech text-[11px] text-white/62">
                            @{b.handle}
                          </div>
                        </div>
                      </div>
                      {b.commits && (
                        <span className="font-mono-tech shrink-0 text-[11px] text-white/62">
                          {b.commits.toLocaleString()} commits
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Related X Dispatches */}
          {relatedDispatches.length > 0 && (
            <div className="space-y-3 border-t border-white/[0.08] pt-6">
              <h3 className="anomaly-eyebrow text-white/62">
                Dispatches ({relatedDispatches.length})
              </h3>
              <div className="divide-y divide-white/[0.07]">
                {relatedDispatches.map((d) => (
                  <a
                    key={d.id}
                    href={d.tweetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block py-3.5 transition-colors hover:text-white"
                  >
                    <div className="mb-1 flex items-center justify-between font-mono-tech text-[11px] text-white/62">
                      <span>@{d.builderHandle}</span>
                      <span>{d.date}</span>
                    </div>
                    <p className="text-sm leading-relaxed text-white/70">
                      {d.summary}
                    </p>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
