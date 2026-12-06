"use client";

import { useEffect, useRef, useState } from "react";

type CarouselPhoto = { id: number; file: string };

const AUTOPLAY_MS = 4500;
/** Jarak geser minimum (px) untuk pindah foto. */
const SWIPE_MIN = 24;
/** Gerakan sekecil ini sudah dianggap geser, jadi klik tidak ikut terpicu. */
const DRAG_MIN = 6;

export default function PhotoCarousel({
  photos,
  alt,
  startIndex = 0,
  onOpen,
}: {
  photos: CarouselPhoto[];
  alt: string;
  startIndex?: number;
  onOpen?: () => void;
}) {
  const total = photos.length;
  const [index, setIndex] = useState(() => Math.min(Math.max(startIndex, 0), Math.max(total - 1, 0)));
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const movedRef = useRef(false);
  const startRef = useRef<{ x: number; y: number; id: number } | null>(null);

  useEffect(() => {
    setIndex((current) => (total === 0 ? 0 : Math.min(current, total - 1)));
  }, [total]);

  useEffect(() => {
    if (total <= 1 || paused || dragging) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const timer = window.setTimeout(() => {
      setIndex((current) => (current + 1) % total);
    }, AUTOPLAY_MS);

    return () => window.clearTimeout(timer);
  }, [index, paused, dragging, total]);

  const step = (delta: number) => {
    if (total === 0) return;
    setIndex((current) => (current + delta + total) % total);
  };

  return (
    <div
      onPointerDown={(event) => {
        movedRef.current = false;
        startRef.current = { x: event.clientX, y: event.clientY, id: event.pointerId };
        setDragging(true);

        const target = event.target as Element & { setPointerCapture?: (id: number) => void };
        target.setPointerCapture?.(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = startRef.current;
        if (!start || start.id !== event.pointerId) return;

        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.hypot(dx, dy) > DRAG_MIN) movedRef.current = true;
      }}
      onPointerUp={(event) => {
        const start = startRef.current;
        startRef.current = null;
        setDragging(false);
        if (!start || start.id !== event.pointerId) return;

        const dx = event.clientX - start.x;
        const dy = event.clientY - start.y;
        if (Math.abs(dx) >= SWIPE_MIN && Math.abs(dx) > Math.abs(dy)) {
          step(dx < 0 ? 1 : -1);
        }
      }}
      onPointerCancel={() => {
        startRef.current = null;
        setDragging(false);
      }}
      onClickCapture={(event) => {
        if (!movedRef.current) return;
        movedRef.current = false;
        event.preventDefault();
        event.stopPropagation();
      }}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className="absolute inset-0 touch-pan-y select-none overflow-hidden"
    >
      <div className="pointer-events-none absolute inset-0 transition-transform duration-[1200ms] ease-[var(--ease-listo)] group-hover:scale-[1.04] group-focus-within:scale-[1.04]">
        {photos.map((photo, position) => {
          const active = position === index;

          return (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={photo.id}
              src={photo.file}
              alt={active ? alt : ""}
              aria-hidden={!active}
              loading={position === 0 ? "eager" : "lazy"}
              draggable={false}
              className={`pointer-events-none absolute inset-0 h-full w-full object-cover transition-opacity duration-[900ms] ease-[var(--ease-listo)] ${
                active ? "opacity-100" : "opacity-0"
              }`}
            />
          );
        })}
      </div>

      <button
        type="button"
        onClick={() => onOpen?.()}
        aria-label={`Buka detail ${alt}`}
        className="absolute inset-0 h-full w-full cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-espresso"
      />

      {total > 1 ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              step(-1);
            }}
            onPointerDown={(event) => event.stopPropagation()}
            aria-label="Foto sebelumnya"
            className="absolute left-2 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-paper/85 font-sans text-[13px] text-espresso opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-300 hover:bg-paper focus-visible:opacity-100 group-hover:opacity-100 md:flex"
          >
            ‹
          </button>

          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              step(1);
            }}
            onPointerDown={(event) => event.stopPropagation()}
            aria-label="Foto berikutnya"
            className="absolute right-2 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-paper/85 font-sans text-[13px] text-espresso opacity-0 shadow-sm backdrop-blur-sm transition-opacity duration-300 hover:bg-paper focus-visible:opacity-100 group-hover:opacity-100 md:flex"
          >
            ›
          </button>

          <span className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-paper/80 px-2 py-1.5 backdrop-blur-sm">
            {photos.map((photo, position) => {
              const active = position === index;

              return (
                <button
                  key={photo.id}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setIndex(position);
                  }}
                  onPointerDown={(event) => event.stopPropagation()}
                  aria-label={`Foto ${position + 1} dari ${total}`}
                  aria-current={active}
                  className={`h-1.5 rounded-full transition-all duration-500 ease-[var(--ease-listo)] ${
                    active ? "w-3 bg-espresso" : "w-1.5 bg-espresso/30 hover:bg-espresso/60"
                  }`}
                />
              );
            })}
          </span>
        </>
      ) : null}
    </div>
  );
}
