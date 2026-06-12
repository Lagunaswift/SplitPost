"use client";

/* eslint-disable @next/next/no-img-element */
// Preview thumbnails are rendered from in-memory data URLs; next/image is not applicable.
import { useState } from "react";

interface CarouselImage {
  slideIndex: number;
  type: string;
  role?: string;
  dataUrl: string;
}

interface CarouselPreviewProps {
  images: CarouselImage[];
  projectName?: string;
  pillarLabel?: string;
}

function base64ToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(",")[1];
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
}

async function downloadZip(images: CarouselImage[], projectName?: string, pillarLabel?: string) {
  const prefix = projectName ? `${slugify(projectName)}_` : "";
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();
  for (const img of images) {
    zip.file(
      `${prefix}slide-${String(img.slideIndex + 1).padStart(2, "0")}.png`,
      base64ToUint8Array(img.dataUrl),
    );
  }
  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  const date = new Date().toISOString().slice(0, 10);
  const name = projectName && pillarLabel
    ? `${slugify(projectName)}_${slugify(pillarLabel)}_carousel_${date}.zip`
    : `carousel_${date}.zip`;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function CarouselPreview({ images, projectName, pillarLabel }: CarouselPreviewProps) {
  const [modalIdx, setModalIdx] = useState<number | null>(null);

  return (
    <div className="mt-4">
      <p className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] mb-2">
        Visual Preview
      </p>

      {/* Thumbnail strip */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        {images.map((img) => {
          const label = img.type === "cover" ? "Cover" : img.type === "cta" ? "CTA" : String(img.slideIndex);
          return (
            <div key={img.slideIndex} className="flex-shrink-0 flex flex-col items-center">
              <button
                onClick={() => setModalIdx(img.slideIndex)}
                className={`rounded-lg overflow-hidden border transition-colors ${
                  modalIdx === img.slideIndex ? "border-[var(--rose)]" : "border-[var(--border)] hover:border-[var(--rose)]"
                }`}
              >
                <img
                  src={img.dataUrl}
                  alt={`Slide ${img.slideIndex + 1}`}
                  className="w-24 h-auto object-cover"
                />
              </button>
              <span className="font-mono text-overline uppercase tracking-wider text-[var(--navy-hint)] mt-1">
                {label}
              </span>
            </div>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex gap-2 mt-3">
        <button
          onClick={() => downloadZip(images, projectName, pillarLabel)}
          className="px-4 py-2 rounded-xl text-xs font-medium bg-[var(--navy)] text-white hover:translate-y-[-1px] transition-transform"
        >
          Download All (.zip)
        </button>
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
              src={images[modalIdx].dataUrl}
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
                href={images[modalIdx].dataUrl}
                download={`${projectName ? `${slugify(projectName)}_` : ""}slide-${String(modalIdx + 1).padStart(2, "0")}.png`}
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
