import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryStates } from "nuqs";
import { Search } from "lucide-react";
import { CinemaPlayer } from "../components/CinemaPlayer";
import { MinimalSelect } from "../components/MinimalSelect";
import type { AnomalyDataset } from "../data/types";
import { useProductNav } from "../lib/productNavContext";
import { feedParsers } from "../lib/urlState";

interface FeedPageProps {
  dataset: AnomalyDataset;
}

export function FeedPage({ dataset }: FeedPageProps) {
  const [filters, setFilters] = useQueryStates(feedParsers);
  const { isOverlayOpen, openProduct } = useProductNav();
  const searchRef = useRef<HTMLInputElement | null>(null);
  const entryRefs = useRef<Map<string, HTMLElement>>(new Map());
  const [activeId, setActiveId] = useState<string | null>(null);

  const activeBuilders = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of dataset.dispatches) {
      counts.set(d.builderHandle, (counts.get(d.builderHandle) || 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [dataset.dispatches]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return dataset.dispatches.filter((d) => {
      if (
        filters.builder !== "all" &&
        d.builderHandle.toLowerCase() !== filters.builder.toLowerCase()
      ) {
        return false;
      }
      if (filters.media !== "all" && d.mediaType !== filters.media) return false;
      if (q) {
        const hay =
          `${d.productName} ${d.summary} ${d.builderHandle} ${d.builderName} ${d.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dataset.dispatches, filters]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, typeof filtered>();
    for (const item of filtered) {
      const list = groups.get(item.date) || [];
      list.push(item);
      groups.set(item.date, list);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  const flatDispatches = useMemo(
    () => groupedByDate.flatMap(([, entries]) => entries),
    [groupedByDate],
  );

  // Keyboard navigation: `/` focuses filter, `j`/`k` moves active entry, `Enter` opens linked product drawer or tweet
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isOverlayOpen) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      const typing =
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        (document.activeElement as HTMLElement | null)?.isContentEditable;

      if (e.key === "/" && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
        return;
      }
      if (typing || flatDispatches.length === 0) return;

      if (e.key === "j" || e.key === "ArrowDown") {
        e.preventDefault();
        const idx = flatDispatches.findIndex((d) => d.id === activeId);
        const next = flatDispatches[(idx + 1) % flatDispatches.length];
        if (next) {
          setActiveId(next.id);
          entryRefs.current.get(next.id)?.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
          });
        }
      } else if (e.key === "k" || e.key === "ArrowUp") {
        e.preventDefault();
        const idx = flatDispatches.findIndex((d) => d.id === activeId);
        const prev =
          flatDispatches[
            idx <= 0 ? flatDispatches.length - 1 : idx - 1
          ];
        if (prev) {
          setActiveId(prev.id);
          entryRefs.current.get(prev.id)?.scrollIntoView({
            block: "nearest",
            behavior: "smooth",
          });
        }
      } else if (e.key === "Enter" && activeId) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag === "A" || activeTag === "BUTTON") return;
        const target = flatDispatches.find((d) => d.id === activeId);
        if (target) {
          e.preventDefault();
          if (target.productSlug) openProduct(target.productSlug);
          else window.open(target.tweetUrl, "_blank", "noopener,noreferrer");
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flatDispatches, activeId, isOverlayOpen, openProduct]);

  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      <section className="border-b border-white/[0.12] pt-12 pb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="anomaly-display text-4xl sm:text-6xl text-white">
            Field log.
          </h1>
          <p className="max-w-sm text-[13px] leading-relaxed text-white/66 md:text-right">
            {dataset.dispatches.length} release notes, clips, and demos from
            Anomaly and its builders, newest first.
          </p>
        </div>

        {/* Quiet filter bar */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[220px] max-w-md border-b border-white/[0.18] focus-within:border-white/70 transition-colors">
            <Search className="pointer-events-none absolute top-1/2 left-0 h-3.5 w-3.5 -translate-y-1/2 text-white/58" />
            <input
              ref={searchRef}
              type="text"
              value={filters.q}
              onChange={(e) => setFilters({ q: e.target.value })}
              placeholder="Filter dispatches..."
              className="w-full bg-transparent py-2 pr-3 pl-6 text-[13px] text-white placeholder:text-white/58 focus-visible:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[12px] text-white/66">
            <MinimalSelect
              ariaLabel="Filter feed by account"
              value={filters.builder}
              onChange={(val) => setFilters({ builder: val })}
              menuWidthClass="w-56"
              options={[
                {
                  value: "all",
                  label: "All accounts",
                  meta: String(activeBuilders.length),
                },
                ...activeBuilders.map(([handle, count]) => {
                  const prof = dataset.builders.find(
                    (b) => b.handle.toLowerCase() === handle.toLowerCase(),
                  );
                  return {
                    value: handle,
                    label: prof?.name || `@${handle}`,
                    meta: String(count),
                    avatar: prof?.avatar,
                  };
                }),
              ]}
            />

            <div className="flex items-center gap-4">
              {(["all", "video", "image"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFilters({ media: m })}
                  className={`cursor-pointer capitalize transition-colors ${
                    filters.media === m
                      ? "text-white"
                      : "text-white/62 hover:text-white/80"
                  }`}
                >
                  {m === "video" ? "Films" : m === "image" ? "Stills" : "All"}
                </button>
              ))}
            </div>

            {(filters.q ||
              filters.builder !== "all" ||
              filters.media !== "all") && (
              <button
                type="button"
                onClick={() =>
                  setFilters({ q: "", builder: "all", media: "all" })
                }
                className="cursor-pointer text-white/66 underline decoration-white/25 underline-offset-4 hover:text-white"
              >
                Reset
              </button>
            )}

            <span className="font-mono-tech text-[11px] text-white/58">
              {filtered.length}
            </span>
          </div>
        </div>
      </section>

      <div className="divide-y divide-white/[0.1] pb-16">
        {groupedByDate.map(([date, entries]) => (
          <section
            key={date}
            className="grid grid-cols-1 gap-6 py-8 lg:grid-cols-[180px_1fr]"
          >
            <div className="lg:sticky lg:top-20 lg:self-start">
              <div className="font-mono-tech text-xs text-white/75">{date}</div>
              <div className="mt-1 font-mono-tech text-[11px] text-white/58">
                {entries.length} {entries.length === 1 ? "entry" : "entries"}
              </div>
            </div>

            <div className="divide-y divide-white/[0.07]">
              {entries.map((d, entryIdx) => {
                const isActive = activeId === d.id;
                return (
                  <article
                    key={d.id}
                    ref={(el) => {
                      if (el) entryRefs.current.set(d.id, el);
                      else entryRefs.current.delete(d.id);
                    }}
                    data-active={isActive ? "true" : "false"}
                    onClick={() => setActiveId(d.id)}
                    className="ledger-row grid grid-cols-1 gap-5 py-5 pr-3 pl-3 first:pt-2 md:grid-cols-[1fr_220px]"
                  >
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2.5 text-xs">
                        <img
                          src={d.builderAvatar}
                          alt={d.builderName}
                          loading={entryIdx < 6 ? "eager" : "lazy"}
                          decoding={entryIdx < 6 ? "sync" : "async"}
                          className="h-5 w-5 rounded-full bg-white/15 ring-1 ring-white/20 object-cover"
                        />
                        <span className="font-medium text-white/90">
                          {d.builderName}
                        </span>
                        <span className="font-mono-tech text-[11px] text-white/62">
                          @{d.builderHandle}
                        </span>
                        {d.productSlug ? (
                          <button
                            type="button"
                            onClick={() => openProduct(d.productSlug!)}
                            className="cursor-pointer border-b border-white/25 text-white/75 transition-colors hover:border-white hover:text-white"
                          >
                            {d.productName}
                          </button>
                        ) : (
                          <span className="text-white/66">{d.productName}</span>
                        )}
                      </div>

                      <p className="text-sm leading-relaxed text-white/68">
                        {d.summary}
                      </p>

                      <div className="flex items-center gap-5 pt-1 text-xs text-white/62">
                        <a
                          href={d.tweetUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="transition-colors hover:text-white"
                        >
                          Read on X
                        </a>
                        {d.productSlug && (
                          <button
                            type="button"
                            onClick={() => openProduct(d.productSlug!)}
                            className="cursor-pointer transition-colors hover:text-white"
                          >
                            Open file
                          </button>
                        )}
                      </div>
                    </div>

                    {(d.video || d.thumbnail) && (
                      <div className="overflow-hidden bg-[#0b0b0c] self-start">
                        {d.video ? (
                          <CinemaPlayer
                            src={d.video}
                            poster={d.thumbnail}
                            title={d.productName}
                            compact
                            priority={entryIdx < 4}
                          />
                        ) : d.thumbnail ? (
                          <img
                            src={d.thumbnail}
                            alt={d.productName}
                            loading={entryIdx < 6 ? "eager" : "lazy"}
                            decoding={entryIdx < 6 ? "sync" : "async"}
                            onClick={() =>
                              d.productSlug && openProduct(d.productSlug)
                            }
                            className="aspect-video w-full cursor-pointer object-cover opacity-95 transition-opacity hover:opacity-100"
                          />
                        ) : null}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
