import { useEffect, useMemo, useRef, useState } from "react";
import { parseAsString, useQueryState } from "nuqs";
import { useNavigate } from "@tanstack/react-router";
import type { AnomalyDataset, ProductItem } from "../data/types";
import { formatNumber } from "../lib/format";
import { useProductNav } from "../lib/productNavContext";

interface TeamPageProps {
  dataset: AnomalyDataset;
}

export function TeamPage({ dataset }: TeamPageProps) {
  const navigate = useNavigate();
  const { isOverlayOpen, openProduct } = useProductNav();
  const [focusedBuilder, setFocusedBuilder] = useQueryState(
    "builder",
    parseAsString,
  );
  const cardRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [activeHandle, setActiveHandle] = useState<string | null>(
    focusedBuilder || null,
  );

  const productMap = useMemo(() => {
    const m = new Map<string, ProductItem>();
    for (const p of dataset.products) m.set(p.slug, p);
    return m;
  }, [dataset.products]);

  const humanBuilders = useMemo(
    () => dataset.builders.filter((b) => !b.isOrg),
    [dataset.builders],
  );

  // Scroll to deep-linked ?builder=<handle>
  useEffect(() => {
    if (!focusedBuilder) return;
    const match = humanBuilders.find(
      (b) => b.handle.toLowerCase() === focusedBuilder.toLowerCase(),
    );
    if (match) {
      setActiveHandle(match.handle);
      requestAnimationFrame(() => {
        cardRefs.current.get(match.handle.toLowerCase())?.scrollIntoView({
          block: "center",
          behavior: "smooth",
        });
      });
    }
  }, [focusedBuilder, humanBuilders]);

  // j/k + Enter navigation across builder cards
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isOverlayOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (humanBuilders.length === 0) return;

      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        const idx = humanBuilders.findIndex(
          (b) => b.handle.toLowerCase() === activeHandle?.toLowerCase(),
        );
        const next = humanBuilders[(idx + 1) % humanBuilders.length];
        if (next) {
          setActiveHandle(next.handle);
          cardRefs.current
            .get(next.handle.toLowerCase())
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = humanBuilders.findIndex(
          (b) => b.handle.toLowerCase() === activeHandle?.toLowerCase(),
        );
        const prev =
          humanBuilders[idx <= 0 ? humanBuilders.length - 1 : idx - 1];
        if (prev) {
          setActiveHandle(prev.handle);
          cardRefs.current
            .get(prev.handle.toLowerCase())
            ?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "Enter" && activeHandle) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "A" || activeTag === "BUTTON") return;
        e.preventDefault();
        navigate({ to: "/", search: { builder: activeHandle } });
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [humanBuilders, activeHandle, isOverlayOpen, navigate]);

  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      <section className="border-b border-white/[0.12] pt-12 pb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="anomaly-display text-4xl sm:text-6xl text-white">
            The builders.
          </h1>
          <div className="max-w-sm space-y-2 text-[13px] leading-relaxed text-white/66 md:text-right">
            <p>
              {humanBuilders.length} founders, engineers, and designers shipping
              across Anomaly. Select any name to filter the index to their work.
            </p>
            {focusedBuilder && (
              <button
                type="button"
                onClick={() => {
                  setFocusedBuilder(null);
                  setActiveHandle(null);
                }}
                className="cursor-pointer font-mono-tech text-[11px] text-white/60 underline decoration-white/30 underline-offset-4 hover:text-white"
              >
                Clear highlight (@{focusedBuilder})
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Unboxed 3-column monograph portrait directory */}
      <section className="grid grid-cols-1 gap-x-10 gap-y-12 py-12 md:grid-cols-2 lg:grid-cols-3">
        {humanBuilders.map((b, idx) => {
          const isHighlighted =
            activeHandle !== null &&
            activeHandle.toLowerCase() === b.handle.toLowerCase();
          return (
            <article
              key={b.handle}
              ref={(el) => {
                const k = b.handle.toLowerCase();
                if (el) cardRefs.current.set(k, el);
                else cardRefs.current.delete(k);
              }}
              className={`group flex flex-col justify-between border-t pt-6 transition-colors ${
                isHighlighted
                  ? "border-white/75 bg-white/[0.03] px-4 pb-4 -mx-4"
                  : "border-white/[0.1]"
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={b.avatar}
                      alt={b.name}
                      loading={idx < 9 ? "eager" : "lazy"}
                      decoding={idx < 9 ? "sync" : "async"}
                      className="portrait-mono h-14 w-14 shrink-0 bg-[#141416] object-cover"
                    />
                    <div className="min-w-0">
                      <h2 className="anomaly-heading truncate text-xl text-white">
                        {b.name}
                      </h2>
                      {b.xUrl || b.githubUrl ? (
                        <a
                          href={b.xUrl || b.githubUrl || "#"}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono-tech text-xs text-white/66 transition-colors hover:text-white"
                        >
                          @{b.handle}
                        </a>
                      ) : (
                        <span className="font-mono-tech text-xs text-white/66">
                          @{b.handle}
                        </span>
                      )}
                    </div>
                  </div>

                  {b.followers && (
                    <span className="font-mono-tech text-[11px] text-white/58">
                      {formatNumber(b.followers)}
                    </span>
                  )}
                </div>

                <p className="text-xs text-white/66">{b.role}</p>
                {b.bio && b.bio.trim().toLowerCase() !== b.role.trim().toLowerCase() && (
                  <p className="text-sm leading-relaxed text-white/68">{b.bio}</p>
                )}

                {b.productSlugs.length > 0 && (
                  <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 pt-1 text-xs">
                    {b.productSlugs.slice(0, 8).map((slug) => {
                      const prod = productMap.get(slug);
                      return (
                        <button
                          key={slug}
                          type="button"
                          onClick={() => openProduct(slug)}
                          className="cursor-pointer border-b border-white/[0.16] pb-0.5 text-white/75 transition-colors hover:border-white hover:text-white"
                        >
                          {prod?.name || slug}
                        </button>
                      );
                    })}
                    {b.productSlugs.length > 8 && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate({
                            to: "/",
                            search: { builder: b.handle },
                          })
                        }
                        className="cursor-pointer font-mono-tech text-[11px] text-white/62 transition-colors hover:text-white"
                      >
                        +{b.productSlugs.length - 8} more
                      </button>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/[0.06] pt-3.5 text-xs text-white/62">
                <div className="flex items-center gap-4">
                  {b.xUrl && (
                    <a
                      href={b.xUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-white"
                    >
                      X
                    </a>
                  )}
                  {b.githubUrl && (
                    <a
                      href={b.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="transition-colors hover:text-white"
                    >
                      GitHub
                    </a>
                  )}
                  {b.postCount > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate({
                          to: "/feed",
                          search: { builder: b.handle },
                        })
                      }
                      className="cursor-pointer transition-colors hover:text-white"
                    >
                      {b.postCount} posts
                    </button>
                  )}
                </div>

                {b.productSlugs.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate({
                        to: "/",
                        search: { builder: b.handle },
                      })
                    }
                    className="cursor-pointer text-white/65 transition-colors hover:text-white"
                  >
                    Filter index
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
