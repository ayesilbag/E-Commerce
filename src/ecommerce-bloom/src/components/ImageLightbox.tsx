import { useEffect } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { getImageUrl } from "@/lib/product-utils";

interface ImageLightboxProps {
  images: string[];
  activeIndex: number;
  title: string;
  open: boolean;
  onClose: () => void;
  onChangeIndex: (index: number) => void;
}

const ImageLightbox = ({
  images,
  activeIndex,
  title,
  open,
  onClose,
  onChangeIndex,
}: ImageLightboxProps) => {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && images.length > 1) {
        onChangeIndex((activeIndex + 1) % images.length);
      }
      if (e.key === "ArrowLeft" && images.length > 1) {
        onChangeIndex((activeIndex - 1 + images.length) % images.length);
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, activeIndex, images.length, onClose, onChangeIndex]);

  if (!open || images.length === 0) return null;

  const currentUrl = getImageUrl(images[activeIndex] ?? images[0]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col items-center justify-between p-4 sm:p-6 animate-fade-in"
    >
      {/* Üst bar */}
      <div
        className="w-full max-w-5xl flex items-center justify-between text-white/90"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="px-3 py-1 rounded-full bg-white/10 text-xs font-bold shrink-0">
            {activeIndex + 1} / {images.length}
          </span>
          <p className="text-xs sm:text-sm font-medium truncate opacity-85">{title}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Kapat"
          className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0"
        >
          <X size={20} />
        </button>
      </div>

      {/* Ana görsel */}
      <div
        className="relative flex-1 w-full max-w-5xl flex items-center justify-center my-4 min-h-0"
        onClick={(e) => e.stopPropagation()}
      >
        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex - 1 + images.length) % images.length)}
            aria-label="Önceki görsel"
            className="absolute left-0 sm:left-2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md transition-all"
          >
            <ChevronLeft size={22} />
          </button>
        )}

        <img
          src={currentUrl}
          alt={title}
          className="max-h-[72vh] max-w-full object-contain rounded-2xl shadow-2xl select-none"
        />

        {images.length > 1 && (
          <button
            type="button"
            onClick={() => onChangeIndex((activeIndex + 1) % images.length)}
            aria-label="Sonraki görsel"
            className="absolute right-0 sm:right-2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center backdrop-blur-md transition-all"
          >
            <ChevronRight size={22} />
          </button>
        )}
      </div>

      {/* Alt küçük görseller */}
      {images.length > 1 && (
        <div
          className="flex items-center gap-2 overflow-x-auto max-w-full pb-1"
          onClick={(e) => e.stopPropagation()}
        >
          {images.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              type="button"
              onClick={() => onChangeIndex(idx)}
              className={`w-14 h-14 sm:w-16 sm:h-16 shrink-0 rounded-xl overflow-hidden border-2 transition-all bg-white/10 ${
                idx === activeIndex
                  ? "border-emerald-400 scale-105 opacity-100"
                  : "border-transparent opacity-55 hover:opacity-90"
              }`}
            >
              <img
                src={getImageUrl(img)}
                alt={title}
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ImageLightbox;
