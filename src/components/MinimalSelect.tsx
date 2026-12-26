import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  meta?: string;
  avatar?: string;
}

interface MinimalSelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  align?: "left" | "right";
  menuWidthClass?: string;
}

export function MinimalSelect({
  value,
  options,
  onChange,
  ariaLabel,
  align = "right",
  menuWidthClass = "w-56",
}: MinimalSelectProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const listboxId = useId();

  const active = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex cursor-pointer items-center gap-1.5 py-1 text-[12px] transition-colors ${
          open || value !== options[0]?.value
            ? "text-white"
            : "text-white/66 hover:text-white"
        }`}
      >
        {active?.avatar && (
          <img
            src={active.avatar}
            alt=""
            className="h-4 w-4 rounded-full object-cover grayscale"
          />
        )}
        <span>{active?.label}</span>
        <ChevronDown
          className={`h-3 w-3 text-white/62 transition-transform duration-150 ${
            open ? "rotate-180 text-white/75" : ""
          }`}
        />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className={`absolute top-full z-50 mt-2 ${
            align === "right" ? "right-0" : "left-0"
          } ${menuWidthClass} max-h-[300px] overflow-y-auto border border-white/[0.12] bg-[#09090b] py-1`}
          style={{
            transformOrigin: align === "right" ? "top right" : "top left",
          }}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2.5 px-3 py-2 text-left text-[12px] transition-colors ${
                  isSelected
                    ? "bg-white/[0.08] text-white"
                    : "text-white/62 hover:bg-white/[0.045] hover:text-white"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {opt.avatar ? (
                    <img
                      src={opt.avatar}
                      alt=""
                      className="h-4 w-4 shrink-0 rounded-full object-cover grayscale"
                    />
                  ) : null}
                  <span className="truncate">{opt.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {opt.meta && (
                    <span className="font-mono-tech text-[10px] text-white/58">
                      {opt.meta}
                    </span>
                  )}
                  {isSelected && <Check className="h-3 w-3 text-white/85" />}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
