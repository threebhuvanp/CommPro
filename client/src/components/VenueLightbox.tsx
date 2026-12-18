import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect } from "react";
import { HallImage } from "./HallImage";

export function VenueLightbox({
  open,
  images,
  activeIndex,
  title,
  onSelectIndex,
  onClose,
}: {
  open: boolean;
  images: string[];
  activeIndex: number;
  title: string;
  onSelectIndex: (index: number) => void;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowRight" && images.length > 1) {
        onSelectIndex((activeIndex + 1) % images.length);
      } else if (e.key === "ArrowLeft" && images.length > 1) {
        onSelectIndex((activeIndex - 1 + images.length) % images.length);
      }
    };

    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, activeIndex, images.length, onSelectIndex, onClose]);

  if (!open || images.length === 0) return null;

  const currentSrc = images[activeIndex] ?? images[0]!;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${title} full-screen gallery`}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#151613]/96 p-5 text-[#F3F0E9] backdrop-blur-sm sm:p-8"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.24em] text-[#D9C7A3]">
            Architectural Gallery
          </p>
          <p className="mt-0.5 font-serif text-xl">{title}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close gallery"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-[#F3F0E9]/25 text-[#F3F0E9] transition-colors hover:border-[#F3F0E9] hover:bg-[#F3F0E9]/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Image */}
      <div className="relative my-4 flex flex-1 items-center justify-center overflow-hidden">
        {images.length > 1 ? (
          <button
            type="button"
            onClick={() =>
              onSelectIndex((activeIndex - 1 + images.length) % images.length)
            }
            aria-label="Previous photograph"
            className="absolute left-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#F3F0E9]/25 bg-[#151613]/60 text-[#F3F0E9] transition-colors hover:border-[#F3F0E9] sm:left-6"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : null}

        <div
          key={currentSrc}
          className="animate-page-settle flex max-h-[72vh] max-w-5xl items-center justify-center overflow-hidden rounded-lg"
        >
          <HallImage
            src={currentSrc}
            alt={`${title} photograph ${activeIndex + 1}`}
            className="max-h-[72vh] w-auto object-contain"
          />
        </div>

        {images.length > 1 ? (
          <button
            type="button"
            onClick={() => onSelectIndex((activeIndex + 1) % images.length)}
            aria-label="Next photograph"
            className="absolute right-2 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-[#F3F0E9]/25 bg-[#151613]/60 text-[#F3F0E9] transition-colors hover:border-[#F3F0E9] sm:right-6"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      {/* Footer Counter & Thumbnails */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F3F0E9]/15 pt-4">
        <span className="text-xs font-medium uppercase tracking-[0.2em] text-[#D9C7A3]">
          {String(activeIndex + 1).padStart(2, "0")} /{" "}
          {String(images.length).padStart(2, "0")}
        </span>

        <div className="flex gap-2">
          {images.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => onSelectIndex(idx)}
              aria-label={`Select photograph ${idx + 1}`}
              className={`h-10 w-16 overflow-hidden rounded border transition-opacity ${
                idx === activeIndex
                  ? "border-[#C5B08B] opacity-100"
                  : "border-transparent opacity-45 hover:opacity-80"
              }`}
            >
              <HallImage src={img} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
