import { useEffect, useMemo, useRef, useState } from "react";
import { ProductBrandTitle } from "../components/ProductBrandTitle";
import type { AnomalyDataset, ProductItem } from "../data/types";
import { formatNumber } from "../lib/format";
import { useProductNav } from "../lib/productNavContext";

interface StackPageProps {
  dataset: AnomalyDataset;
}

export function StackPage({ dataset }: StackPageProps) {
  const { isOverlayOpen, openProduct } = useProductNav();
  const rowRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [activeSlug, setActiveSlug] = useState<string | null>(null);

  const productMap = useMemo(() => {
    const m = new Map<string, ProductItem>();
    for (const p of dataset.products) m.set(p.slug, p);
    return m;
  }, [dataset.products]);

  const flatSlugs = useMemo(() => {
    const list: string[] = [];
    for (const layer of dataset.stackLayers) {
      for (const s of layer.productSlugs) {
        if (productMap.has(s)) list.push(s);
      }
    }
    return list;
  }, [dataset.stackLayers, productMap]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isOverlayOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (flatSlugs.length === 0) return;

      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        const idx = activeSlug ? flatSlugs.indexOf(activeSlug) : -1;
        const next = flatSlugs[(idx + 1) % flatSlugs.length];
        if (next) {
          setActiveSlug(next);
          rowRefs.current
            .get(next)
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = activeSlug ? flatSlugs.indexOf(activeSlug) : -1;
        const prev = flatSlugs[idx <= 0 ? flatSlugs.length - 1 : idx - 1];
        if (prev) {
          setActiveSlug(prev);
          rowRefs.current
            .get(prev)
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "Enter" && activeSlug) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "A" || activeTag === "BUTTON") return;
        e.preventDefault();
        openProduct(activeSlug);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flatSlugs, activeSlug, isOverlayOpen, openProduct]);

  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      <section className="border-b border-white/[0.12] pt-12 pb-10">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <h1 className="anomaly-display text-4xl sm:text-6xl text-white">
            The Anomaly stack.
          </h1>
          <div className="max-w-md space-y-2 lg:text-right">
            <p className="font-mono-tech text-xs text-white/75">
              &ldquo;OpenTUI · Rune · Psychoscript · Blood&rdquo; — @jayair
            </p>
            <p className="text-[13px] leading-relaxed text-white/66">
              Everything Anomaly ships connects into one vertical stack: from a
              zero-unsafe systems language and native renderer up to OpenCode
              and dozens of Electron-free desktop apps.
            </p>
          </div>
        </div>
      </section>

      <div className="divide-y divide-white/[0.12] pb-16">
        {dataset.stackLayers.map((layer) => {
          const items = layer.productSlugs
            .map((s) => productMap.get(s))
            .filter((p): p is ProductItem => Boolean(p));

          return (
            <section
              key={layer.id}
              className="grid grid-cols-1 gap-8 py-12 lg:grid-cols-[340px_1fr] lg:gap-14"
            >
              <div className="space-y-3 lg:sticky lg:top-[84px] lg:self-start">
                <div className="anomaly-eyebrow text-white/62">
                  Layer {layer.index}
                </div>
                <h2 className="anomaly-heading text-2xl sm:text-3xl text-white">
                  {layer.name}
                </h2>
                <p className="text-sm leading-relaxed text-white/66">
                  {layer.description}
                </p>
              </div>

              <div className="divide-y divide-white/[0.08]">
                {items.map((p) => {
                  const isActive = activeSlug === p.slug;
                  return (
                    <button
                      key={p.slug}
                      ref={(el) => {
                        if (el) rowRefs.current.set(p.slug, el);
                        else rowRefs.current.delete(p.slug);
                      }}
                      type="button"
                      data-active={isActive ? "true" : "false"}
                      onMouseEnter={() => setActiveSlug(p.slug)}
                      onClick={() => openProduct(p.slug)}
                      className="ledger-row group flex w-full cursor-pointer items-start justify-between gap-4 py-4 pr-3 pl-3 text-left"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-3">
                          <ProductBrandTitle
                            product={p}
                            size="sm"
                            active={isActive}
                            eager
                          />
                          <span className="font-mono-tech text-[10px] tracking-[0.06em] text-white/58">
                            {p.language}
                          </span>
                        </div>
                        <p className="mt-1.5 line-clamp-1 text-xs text-white/66">
                          {p.tagline}
                        </p>
                      </div>
                      <div className="shrink-0 pt-[3px] font-mono-tech text-xs text-white/62">
                        {p.stars > 0 ? formatNumber(p.stars) : "—"}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
