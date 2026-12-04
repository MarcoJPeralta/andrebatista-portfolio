"use client";

// The project gallery: wide pictures run the full width, upright and square ones pair up side by
// side, so a page reads like a printed case study. Any picture opens full screen; the arrow keys
// move between them, Escape closes, a swipe works on a phone.
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Img } from "@/lib/types";
import { isWide } from "@/lib/helpers";

type Row = { kind: "wide"; items: [number] } | { kind: "pair"; items: number[] };

function rows(images: Img[]): Row[] {
  const out: Row[] = [];
  let pending: number[] = [];
  images.forEach((img, i) => {
    if (isWide(img) && img.width >= 1200) {
      if (pending.length) out.push({ kind: "pair", items: pending });
      pending = [];
      out.push({ kind: "wide", items: [i] });
    } else {
      pending.push(i);
      if (pending.length === 2) {
        out.push({ kind: "pair", items: pending });
        pending = [];
      }
    }
  });
  if (pending.length) out.push({ kind: "pair", items: pending });
  return out;
}

export function Gallery({ images, title }: { images: Img[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const returnTo = useRef<HTMLButtonElement | null>(null);
  const touch = useRef<number | null>(null);

  const show = useCallback((i: number, from?: HTMLButtonElement) => {
    if (from) returnTo.current = from;
    setOpen(i);
  }, []);
  const step = useCallback((d: number) => setOpen((o) => (o === null ? o : (o + d + images.length) % images.length)), [images.length]);
  const close = useCallback(() => setOpen(null), []);

  useEffect(() => {
    const d = dialog.current;
    if (!d) return;
    if (open !== null && !d.open) d.showModal();
    if (open === null && d.open) {
      d.close();
      returnTo.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, step]);

  const current = open !== null ? images[open] : null;

  return (
    <>
      <div className="gallery">
        {rows(images).map((row, r) => (
          <div className={`gallery__row gallery__row--${row.kind}${row.items.length === 1 && row.kind === "pair" ? " gallery__row--single" : ""}`} key={r}>
            {row.items.map((i) => {
              const img = images[i];
              return (
                <button
                  key={i}
                  type="button"
                  className="gallery__item m-zoom"
                  onClick={(e) => show(i, e.currentTarget)}
                  aria-label={`Open picture ${i + 1} of ${images.length} full screen`}
                  style={{ aspectRatio: `${img.width} / ${img.height}` }}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    width={img.width}
                    height={img.height}
                    sizes={row.kind === "wide" ? "(max-width: 1440px) 100vw, 1280px" : "(max-width: 767px) 100vw, 640px"}
                    unoptimized={img.src.endsWith(".gif")}
                  />
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <dialog
        ref={dialog}
        className="lightbox"
        aria-label={`${title}, pictures`}
        onClose={close}
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
        onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
        onTouchEnd={(e) => {
          if (touch.current === null) return;
          const dx = e.changedTouches[0].clientX - touch.current;
          if (Math.abs(dx) > 48) step(dx < 0 ? 1 : -1);
          touch.current = null;
        }}
      >
        {current && (
          <>
            <figure className="lightbox__figure">
              <Image key={current.src} src={current.src} alt={current.alt} width={current.width} height={current.height} sizes="100vw" unoptimized={current.src.endsWith(".gif")} />
            </figure>
            <div className="lightbox__bar">
              <span className="lightbox__count" aria-live="polite">
                {open! + 1} / {images.length}
              </span>
              <div className="lightbox__controls">
                <button type="button" className="lightbox__btn" onClick={() => step(-1)} aria-label="Previous picture">
                  ←
                </button>
                <button type="button" className="lightbox__btn" onClick={() => step(1)} aria-label="Next picture">
                  →
                </button>
                <button type="button" className="lightbox__btn" onClick={close} aria-label="Close">
                  ✕
                </button>
              </div>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
