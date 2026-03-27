"use client";

import { useState } from "react";

interface CarouselImage {
  slideIndex: number;
  type: string;
  role?: string;
  url: string;
}

interface CarouselPreviewProps {
  images: CarouselImage[];
  zipUrl: string;
}

export function CarouselPreview({ images, zipUrl }: CarouselPreviewProps) {
  const [modalIdx, setModalIdx] = useState<number | null>(null);

  return (
    <div className="mt-4">
      <p className="font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-wider text-[var(--navy-hint)] mb-2">
        Visual Preview
      </p>

      {/* Thumbnail strip */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {images.map((img) => (
          <button
            key={img.slideIndex}
            onClick={() => setModalIdx(img.slideIndex)}
            className="flex-shrink-0 rounded-lg overflow-hidden border border-[var(--border)] hover:border-[var(--rose)] transition-colors"
          >
            <img
              src={img.url}
              alt={`Slide ${img.slideIndex + 1}`}
              className="w-24 h-auto object-cover"
            />
          </button>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-3">
        <a
          href={zipUrl}
          download
          className="px-4 py-2 rounded-xl text-xs font-medium bg-[var(--navy)] text-white hover:translate-y-[-1px] transition-transform"
        >
          Download All (.zip)
        </a>
      </div>

      {/* Full-size modal */}
      {modalIdx !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
          onClick={() => setModalIdx(null)}
        >
          <div
            className="relative max-w-lg w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={images[modalIdx].url}
              alt={`Slide ${modalIdx + 1}`}
              className="w-full rounded-xl shadow-2xl"
            />

            {/* Navigation */}
            <div className="flex items-center justify-between mt-3">
              <button
                onClick={() => setModalIdx(Math.max(0, modalIdx - 1))}
                disabled={modalIdx === 0}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 transition-colors"
              >
                ← Prev
              </button>
              <span className="text-xs text-white/70">
                {modalIdx + 1} / {images.length}
              </span>
              <button
                onClick={() => setModalIdx(Math.min(images.length - 1, modalIdx + 1))}
                disabled={modalIdx === images.length - 1}
                className="px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 text-white hover:bg-white/20 disabled:opacity-30 transition-colors"
              >
                Next →
              </button>
            </div>

            {/* Download individual */}
            <div className="flex justify-center mt-2">
              <a
                href={images[modalIdx].url}
                download={`slide-${modalIdx + 1}.png`}
                className="text-xs text-white/60 hover:text-white underline"
              >
                Download this slide
              </a>
            </div>

            {/* Close */}
            <button
              onClick={() => setModalIdx(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30 transition-colors"
            >
              ×
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
