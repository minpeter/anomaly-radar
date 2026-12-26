import { useMemo } from "react";
import { useQueryStates } from "nuqs";
import { Search } from "lucide-react";
import { CinemaPlayer } from "../components/CinemaPlayer";
import { SmoothImage } from "../components/SmoothImage";
import type { AnomalyDataset } from "../data/types";
import { useProductNav } from "../lib/productNavContext";
import { mediaParsers } from "../lib/urlState";

interface MediaPageProps {
  dataset: AnomalyDataset;
}

export function MediaPage({ dataset }: MediaPageProps) {
  const [filters, setFilters] = useQueryStates(mediaParsers);
  const { openProduct } = useProductNav();

  const counts = useMemo(() => {
    const c = {
      all: dataset.mediaVault.length,
      video: 0,
      screenshot: 0,
      logo: 0,
      brand: 0,
    };
    for (const m of dataset.mediaVault) c[m.kind]++;
    return c;
  }, [dataset.mediaVault]);

  const filtered = useMemo(() => {
    const q = filters.q.trim().toLowerCase();
    return dataset.mediaVault.filter((m) => {
      if (filters.media !== "all") {
        if (filters.media === "logo") {
          if (m.kind !== "logo" && m.kind !== "brand") return false;
        } else if (m.kind !== filters.media) {
          return false;
        }
      }
      if (q) {
        const hay =
          `${m.title} ${m.subtitle} ${m.productSlug || ""} ${m.kind}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [dataset.mediaVault, filters]);

  const videos = filtered.filter((m) => m.kind === "video");
  const screenshots = filtered.filter((m) => m.kind === "screenshot");
  const marks = filtered.filter((m) => m.kind === "logo" || m.kind === "brand");

  return (
    <div className="animate-view-enter mx-auto max-w-[1380px] px-5 sm:px-8">
      <section className="border-b border-white/[0.12] pt-12 pb-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <h1 className="anomaly-display text-4xl sm:text-6xl text-white">
            Films &amp; stills.
          </h1>
          <p className="max-w-sm text-[13px] leading-relaxed text-white/66 md:text-right">
            {counts.video} launch films, {counts.screenshot} product stills, and{" "}
            {counts.logo + counts.brand} identity marks archived directly from
            Anomaly releases.
          </p>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <div className="relative flex-1 min-w-[220px] max-w-md border-b border-white/[0.18] focus-within:border-white/70 transition-colors">
            <Search className="pointer-events-none absolute top-1/2 left-0 h-3.5 w-3.5 -translate-y-1/2 text-white/58" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters({ q: e.target.value })}
              placeholder="Search films, stills, or marks..."
              className="w-full bg-transparent py-2 pr-3 pl-6 text-[13px] text-white placeholder:text-white/58 focus-visible:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 text-[12px]">
            {(["all", "video", "screenshot", "logo"] as const).map((kind) => (
              <button
                key={kind}
                type="button"
                onClick={() => setFilters({ media: kind })}
                className={`cursor-pointer capitalize transition-colors ${
                  filters.media === kind
                    ? "text-white"
                    : "text-white/62 hover:text-white/80"
                }`}
              >
                {kind === "video"
                  ? "Films"
                  : kind === "screenshot"
                    ? "Stills"
                    : kind === "logo"
                      ? "Marks"
                      : "All"}{" "}
                <span className="font-mono-tech text-[10px] text-white/58">
                  {kind === "logo" ? counts.logo + counts.brand : counts[kind]}
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="space-y-16 py-12">
        {/* Launch films */}
        {videos.length > 0 && (
          <section className="space-y-6">
            <h2 className="anomaly-eyebrow text-white/66">
              Launch films ({videos.length})
            </h2>
            <div className="grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-2">
              {videos.map((v, idx) => (
                <article key={v.id} className="space-y-3">
                  <CinemaPlayer
                    src={v.src}
                    poster={v.poster}
                    title={v.title}
                    priority={idx < 4}
                    hoverPreview
                  />
                  <div className="flex items-baseline justify-between gap-4">
                    <div>
                      <h3 className="anomaly-heading text-xl text-white">
                        {v.title}
                      </h3>
                      <p className="mt-1 text-xs text-white/66">{v.subtitle}</p>
                    </div>
                    {v.productSlug && (
                      <button
                        type="button"
                        onClick={() => openProduct(v.productSlug!)}
                        className="shrink-0 cursor-pointer text-xs text-white/66 transition-colors hover:text-white"
                      >
                        Open file
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Product stills */}
        {screenshots.length > 0 && (
          <section className="space-y-6 border-t border-white/[0.1] pt-12">
            <h2 className="anomaly-eyebrow text-white/66">
              Product stills ({screenshots.length})
            </h2>
            <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {screenshots.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => s.productSlug && openProduct(s.productSlug)}
                  className="group cursor-pointer space-y-2.5 text-left"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden border border-white/[0.06] bg-[#0b0b0c]">
                    <SmoothImage
                      src={s.src}
                      alt={s.title}
                      loading="lazy"
                      decoding="async"
                      className="object-cover opacity-90 transition-all duration-300 ease-out group-hover:scale-[1.015] group-hover:opacity-100"
                    />
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm text-white/85 group-hover:text-white">
                      {s.title}
                    </span>
                    <span className="font-mono-tech text-[10px] text-white/58">
                      {s.src.split("/").pop()}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Marks & identity */}
        {marks.length > 0 && (
          <section className="space-y-6 border-t border-white/[0.1] pt-12">
            <h2 className="anomaly-eyebrow text-white/66">
              Marks &amp; identity ({marks.length})
            </h2>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 md:grid-cols-6">
              {marks.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => m.productSlug && openProduct(m.productSlug)}
                  className="group flex cursor-pointer flex-col items-center gap-3 bg-[#0a0a0c] p-6 text-center transition-colors hover:bg-[#121215]"
                >
                  <img
                    src={m.src}
                    alt={m.title}
                    loading="lazy"
                    className="h-10 max-w-full object-contain opacity-85 transition-opacity group-hover:opacity-100"
                  />
                  <span className="truncate max-w-full text-[11px] text-white/66 group-hover:text-white">
                    {m.title.replace(" Mark", "")}
                  </span>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
