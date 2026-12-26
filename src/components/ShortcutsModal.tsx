import { useEffect } from "react";
import { X } from "lucide-react";

interface ShortcutsModalProps {
  open: boolean;
  isTopMost?: boolean;
  onClose: () => void;
}

const GROUPS: Array<{
  title: string;
  items: Array<{ keys: string[]; label: string }>;
}> = [
  {
    title: "Jump to view",
    items: [
      { keys: ["g", "i"], label: "Index" },
      { keys: ["g", "f"], label: "Field log" },
      { keys: ["g", "t"], label: "Builders" },
      { keys: ["g", "m"], label: "Films & stills" },
      { keys: ["g", "s"], label: "The Anomaly stack" },
      { keys: ["g", "g"], label: "Constellation graph" },
    ],
  },
  {
    title: "Browse & inspect",
    items: [
      { keys: ["j", "k"], label: "Move down / up in list or feed" },
      { keys: ["↵"], label: "Open selected release drawer" },
      { keys: ["/"], label: "Focus page search input" },
      { keys: ["Space"], label: "Play / pause preview film" },
      { keys: ["←", "→"], label: "Step prev / next in drawer" },
    ],
  },
  {
    title: "Command & facets",
    items: [
      { keys: ["⌘", "K"], label: "Open super-search palette" },
      { keys: ["by:"], label: "Filter by builder (e.g. by:thdxr)" },
      { keys: ["cat:"], label: "Filter by category (e.g. cat:flagship)" },
      { keys: ["status:"], label: "Filter by status (e.g. status:shipped)" },
      { keys: ["?"], label: "Toggle this shortcuts guide" },
      { keys: ["Esc"], label: "Close modal, drawer, or search" },
    ],
  },
];

export function ShortcutsModal({
  open,
  isTopMost = true,
  onClose,
}: ShortcutsModalProps) {
  useEffect(() => {
    if (!open || !isTopMost) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isTopMost, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl border border-white/[0.16] bg-[#070709] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/[0.1] px-6 py-4">
          <div>
            <div className="anomaly-eyebrow text-[10px] text-white/62">
              Keyboard Navigation
            </div>
            <h2 className="anomaly-heading mt-1 text-lg text-white">
              Shortcuts &amp; Facets
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shortcuts"
            className="flex h-8 w-8 cursor-pointer items-center justify-center text-white/66 transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-8 p-6 sm:grid-cols-2 lg:grid-cols-3">
          {GROUPS.map((group) => (
            <div key={group.title} className="space-y-3">
              <div className="anomaly-eyebrow text-[10px] text-white/62">
                {group.title}
              </div>
              <div className="space-y-2.5">
                {group.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-white/65">{item.label}</span>
                    <div className="flex shrink-0 items-center gap-1">
                      {item.keys.map((k) => (
                        <kbd
                          key={k}
                          className="font-mono-tech border border-white/[0.16] bg-white/[0.03] px-1.5 py-0.5 text-[10px] text-white/85"
                        >
                          {k}
                        </kbd>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t border-white/[0.08] px-6 py-3 font-mono-tech text-[10px] text-white/58">
          <span>Disabled while typing inside inputs</span>
          <span>Press ? or ESC to close</span>
        </div>
      </div>
    </div>
  );
}
