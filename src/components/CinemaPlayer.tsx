import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { SmoothImage } from "./SmoothImage";

interface CinemaPlayerProps {
  src: string;
  poster?: string | null;
  title: string;
  compact?: boolean;
  priority?: boolean;
  autoStart?: boolean;
  hoverPreview?: boolean;
  className?: string;
}

export function CinemaPlayer({
  src,
  poster,
  title,
  compact = false,
  priority = false,
  autoStart = false,
  hoverPreview = false,
  className = "",
}: CinemaPlayerProps) {
  const [playing, setPlaying] = useState(autoStart);
  const [ready, setReady] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const hoverTimer = useRef<number | null>(null);

  useEffect(() => {
    setPlaying(autoStart);
    setReady(false);
    setPreviewing(false);
    setPreviewReady(false);
  }, [src, autoStart]);

  useEffect(() => {
    return () => {
      if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    };
  }, []);

  if (playing) {
    return (
      <div
        className={`relative aspect-video w-full overflow-hidden bg-black ${className}`}
      >
        {poster && !ready && (
          <img
            src={poster}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full bg-black object-contain opacity-80"
          />
        )}

        {!ready && (
          <div className="pointer-events-none absolute inset-0 flex items-end justify-end p-3">
            <span className="inline-flex items-center gap-2 border border-white/20 bg-black/85 px-2.5 py-1 font-mono-tech text-[10px] uppercase tracking-[0.12em] text-white/75">
              <span className="h-1.5 w-1.5 rounded-full bg-white/75 animate-pulse" />
              Loading film
            </span>
          </div>
        )}

        <video
          key={src}
          src={src}
          poster={poster || undefined}
          autoPlay
          loop
          controls
          playsInline
          onCanPlay={() => setReady(true)}
          onPlaying={() => setReady(true)}
          className={`relative h-full w-full bg-black object-contain transition-opacity duration-300 ease-out ${
            ready ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
        setPreviewing(false);
        setPlaying(true);
      }}
      onPointerEnter={(e) => {
        if (!hoverPreview || e.pointerType !== "mouse") return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        hoverTimer.current = window.setTimeout(() => setPreviewing(true), 220);
      }}
      onPointerLeave={() => {
        if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
        setPreviewing(false);
        setPreviewReady(false);
      }}
      aria-label={`Play ${title}`}
      className={`group relative block aspect-video w-full cursor-pointer overflow-hidden bg-[#0b0b0c] text-left ${className}`}
    >
      {poster ? (
        <SmoothImage
          src={poster}
          alt={title}
          loading={priority ? "eager" : "lazy"}
          decoding={priority ? "sync" : "async"}
          fetchPriority={priority ? "high" : "low"}
          containerClassName="absolute inset-0"
          className="object-cover opacity-95 transition-all duration-300 ease-out group-hover:scale-[1.015] group-hover:opacity-100"
        />
      ) : (
        <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-[#0b0b0c]">
          <span className="anomaly-heading text-lg text-white/58">{title}</span>
        </div>
      )}

      {/* Silent hover preview loop (desktop Films gallery) */}
      {previewing && (
        <video
          src={src}
          muted
          autoPlay
          loop
          playsInline
          onPlaying={() => setPreviewReady(true)}
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out ${
            previewReady ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Subtle bottom-right play affordance */}
      <span
        className={`absolute right-2.5 bottom-2.5 inline-flex items-center gap-1.5 border border-white/20 bg-black/80 font-mono-tech uppercase tracking-[0.12em] text-white/80 backdrop-blur-sm transition-all duration-150 group-hover:border-white/60 group-hover:bg-black/95 group-hover:text-white ${
          compact ? "px-2 py-1 text-[9px]" : "px-2.5 py-1.5 text-[10px]"
        }`}
      >
        <Play
          className={
            compact ? "h-2.5 w-2.5 fill-current" : "h-3 w-3 fill-current"
          }
        />
        {compact ? "Play" : previewReady ? "Sound on" : "Play film"}
      </span>
    </button>
  );
}
