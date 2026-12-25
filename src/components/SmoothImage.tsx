import { useEffect, useRef, useState } from "react";

interface SmoothImageProps {
  src: string;
  alt: string;
  className?: string;
  containerClassName?: string;
  loading?: "eager" | "lazy";
  decoding?: "sync" | "async";
  fetchPriority?: "high" | "low" | "auto";
  /**
   * When true, holds the previous successfully-loaded image underneath while
   * the next `src` decodes so rapid hover transitions never flash black.
   */
  keepPrevious?: boolean;
  onClick?: () => void;
}

export function SmoothImage({
  src,
  alt,
  className = "",
  containerClassName = "",
  loading = "lazy",
  decoding = "async",
  fetchPriority,
  keepPrevious = false,
  onClick,
}: SmoothImageProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [previousSrc, setPreviousSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  const isLoaded = loadedSrc === src;

  useEffect(() => {
    setFailed(false);
    // If browser already has this image decoded in memory, reveal immediately
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0 && el.currentSrc) {
      setLoadedSrc(src);
      return;
    }
    if (keepPrevious && loadedSrc && loadedSrc !== src) {
      setPreviousSrc(loadedSrc);
    }
  }, [src, keepPrevious, loadedSrc]);

  const handleLoad = () => {
    setLoadedSrc(src);
    setPreviousSrc(null);
  };

  const handleError = () => {
    setFailed(true);
    setPreviousSrc(null);
  };

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-black ${containerClassName}`}
      onClick={onClick}
    >
      {/* Calm dark monochrome shimmer while decoding first frame */}
      {!isLoaded && !previousSrc && !failed && (
        <div
          aria-hidden="true"
          className="skeleton-dark pointer-events-none absolute inset-0"
        />
      )}

      {/* Previous frame held steady underneath during crossfade (zero black flash) */}
      {keepPrevious && previousSrc && !isLoaded && (
        <img
          src={previousSrc}
          alt=""
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
        />
      )}

      {/* Active target image */}
      {!failed ? (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={loading}
          decoding={decoding}
          fetchPriority={fetchPriority}
          onLoad={handleLoad}
          onError={handleError}
          className={`relative h-full w-full transition-opacity duration-200 ease-out ${
            isLoaded ? "opacity-100" : "opacity-0"
          } ${className}`}
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-[#09090b] px-6 text-center">
          <span className="font-mono-tech text-[11px] uppercase tracking-[0.1em] text-white/58">
            {alt}
          </span>
        </div>
      )}
    </div>
  );
}
