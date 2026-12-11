import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { resolvePropertyPhotoUrl } from '../../lib/format';
import {
  SpringAnimator,
  VelocityTracker,
  project,
  rubberband,
} from '../../lib/spring';

const FALLBACK_PHOTO = '/photos/dlf-almeda-1.jpg';

export interface PhotoGalleryProps {
  images: string[];
  title: string;
}

export function PhotoGallery({ images, title }: PhotoGalleryProps) {
  const photos =
    images.length > 0
      ? images.map((url) => resolvePropertyPhotoUrl(url))
      : [FALLBACK_PHOTO];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const springRef = useRef<SpringAnimator | null>(null);
  const velocityTrackerRef = useRef<VelocityTracker>(new VelocityTracker());
  const stageWidthRef = useRef<number>(0);

  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    startY: number;
    baseX: number;
    locked: boolean;
    hasDragged: boolean;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    baseX: 0,
    locked: false,
    hasDragged: false,
  });

  const suppressClickRef = useRef(false);

  const safeIndex = activeIndex < photos.length ? activeIndex : 0;

  const applyTrackTransform = useCallback((x: number) => {
    const track = trackRef.current;
    if (track) {
      track.style.transform = `translate3d(${x}px, 0, 0)`;
    }
  }, []);

  useEffect(() => {
    const animator = new SpringAnimator({
      response: 0.36,
      dampingRatio: 0.86,
      onUpdate: applyTrackTransform,
    });
    springRef.current = animator;

    return () => {
      animator.stop();
      springRef.current = null;
    };
  }, [applyTrackTransform]);

  const springToIndex = useCallback(
    (index: number, initialVelocity?: number) => {
      const clamped = Math.max(0, Math.min(photos.length - 1, index));
      setActiveIndex(clamped);
      const width = stageWidthRef.current || stageRef.current?.clientWidth || 0;
      if (width > 0 && springRef.current) {
        springRef.current.setTarget(-clamped * width, initialVelocity);
      }
    },
    [photos.length],
  );

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const syncWidth = () => {
      const width = stage.clientWidth;
      stageWidthRef.current = width;
      if (width > 0 && springRef.current && !dragRef.current.active) {
        springRef.current.setImmediate(-safeIndex * width);
      }
    };

    syncWidth();

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(syncWidth);
      observer.observe(stage);
    }
    window.addEventListener('resize', syncWidth);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncWidth);
    };
  }, [safeIndex]);

  const goPrev = useCallback(() => {
    const nextIdx = safeIndex === 0 ? photos.length - 1 : safeIndex - 1;
    springToIndex(nextIdx);
  }, [photos.length, safeIndex, springToIndex]);

  const goNext = useCallback(() => {
    const nextIdx = safeIndex === photos.length - 1 ? 0 : safeIndex + 1;
    springToIndex(nextIdx);
  }, [photos.length, safeIndex, springToIndex]);

  useEffect(() => {
    if (!lightboxOpen) return;
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxOpen(false);
      } else if (event.key === 'ArrowLeft') {
        goPrev();
      } else if (event.key === 'ArrowRight') {
        goNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxOpen, goPrev, goNext]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if ((e.target as HTMLElement | null)?.closest('button')) return;

    const stage = stageRef.current;
    const width = stage?.clientWidth ?? 0;
    stageWidthRef.current = width;

    // Interrupt active spring animation and preserve live translateX
    springRef.current?.stop();
    const liveX = springRef.current?.getValue() ?? -safeIndex * width;

    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      baseX: liveX,
      locked: false,
      hasDragged: false,
    };

    velocityTrackerRef.current.reset();
    velocityTrackerRef.current.addSample(e.clientX, performance.now());

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;

    if (!drag.locked) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        // Yield to vertical page scroll
        drag.active = false;
        try {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
        } catch {
          // Ignore
        }
        return;
      }

      if (Math.abs(dx) <= 10) {
        return;
      }

      drag.locked = true;
      drag.hasDragged = true;
    }

    if (photos.length <= 1) return;

    velocityTrackerRef.current.addSample(e.clientX, performance.now());

    const width = stageWidthRef.current || e.currentTarget.clientWidth || 1;
    const minX = -(photos.length - 1) * width;
    const maxX = 0;
    const rawX = drag.baseX + dx;

    let nextX = rawX;
    if (rawX > maxX) {
      nextX = maxX + rubberband(rawX - maxX, width);
    } else if (rawX < minX) {
      nextX = minX + rubberband(rawX - minX, width);
    }

    springRef.current?.setImmediate(nextX);
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore
    }

    const wasLocked = drag.locked;
    const hadDragged = drag.hasDragged;
    drag.active = false;
    drag.pointerId = null;
    drag.locked = false;

    if (hadDragged) {
      suppressClickRef.current = true;
    }

    if (wasLocked && photos.length > 1) {
      const width = stageWidthRef.current || e.currentTarget.clientWidth || 1;
      const velocityX = velocityTrackerRef.current.getVelocity();
      const currentX = springRef.current?.getValue() ?? -safeIndex * width;
      const projectedX = currentX + project(velocityX, 0.994);
      const projectedIndex = Math.max(
        0,
        Math.min(photos.length - 1, Math.round(-projectedX / width)),
      );
      springToIndex(projectedIndex, velocityX);
    }
  };

  const getSrc = (url: string) =>
    failedUrls[url] ? FALLBACK_PHOTO : resolvePropertyPhotoUrl(url);

  const markFailed = (url: string) => {
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  return (
    <div className="space-y-3">
      {/* Main 16:9 Interactive Pointer Carousel */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onClick={(e) => {
          if ((e.target as HTMLElement | null)?.closest('button')) return;
          if (suppressClickRef.current) {
            suppressClickRef.current = false;
            return;
          }
          setLightboxOpen(true);
        }}
        style={{ touchAction: 'pan-y' }}
        className="relative aspect-video w-full select-none overflow-hidden rounded-2xl border border-line bg-subtle shadow-sm"
      >
        <div
          ref={trackRef}
          className="flex h-full w-full will-change-transform"
        >
          {photos.map((url, idx) => (
            <div key={`${url}-${idx}`} className="h-full w-full shrink-0">
              <img
                src={getSrc(url)}
                alt={`${title} - photo ${idx + 1} of ${photos.length}`}
                draggable={false}
                onError={() => markFailed(url)}
                className="h-full w-full cursor-zoom-in object-cover"
              />
            </div>
          ))}
        </div>

        {photos.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous photo"
              className="apple-glass-pill apple-press absolute left-3 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full text-white transition hover:bg-accent"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next photo"
              className="apple-glass-pill apple-press absolute right-3 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full text-white transition hover:bg-accent"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <span className="apple-glass-pill tabular-nums rounded-full px-3.5 py-1.5 text-xs font-semibold text-white">
            {safeIndex + 1} / {photos.length}
          </span>
          <button
            type="button"
            onClick={() => setLightboxOpen(true)}
            aria-label="Open full-screen photo gallery"
            className="apple-glass-pill apple-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full text-white transition hover:bg-accent"
          >
            <Expand className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Thumbnail Strip */}
      {photos.length > 1 && (
        <div
          className="flex gap-2.5 overflow-x-auto pb-1"
          role="list"
          aria-label="Property thumbnails"
        >
          {photos.map((url, idx) => {
            const isSelected = idx === safeIndex;
            return (
              <button
                key={`${url}-${idx}`}
                type="button"
                onClick={() => springToIndex(idx)}
                aria-label={`View photo ${idx + 1}`}
                aria-current={isSelected ? 'true' : undefined}
                className={`apple-press relative h-16 w-24 shrink-0 overflow-hidden rounded-2xl border-2 transition ${
                  isSelected
                    ? 'border-accent ring-2 ring-accent/20'
                    : 'border-line opacity-75 hover:opacity-100'
                }`}
              >
                <img
                  src={getSrc(url)}
                  alt={`${title} thumbnail ${idx + 1}`}
                  loading="lazy"
                  onError={() => markFailed(url)}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
        </div>
      )}

      {/* Frosted Dark-Glass Lightbox */}
      {lightboxOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} photo gallery`}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-xl"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLightboxOpen(false);
            }
          }}
        >
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between text-white">
            <span className="tabular-nums text-sm font-medium text-white/90">
              {safeIndex + 1} / {photos.length} — {title}
            </span>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={() => setLightboxOpen(false)}
              aria-label="Close photo gallery"
              className="apple-press inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="relative flex w-full max-w-5xl flex-1 items-center justify-center">
            <img
              src={getSrc(photos[safeIndex])}
              alt={`${title} - full view ${safeIndex + 1} of ${photos.length}`}
              onError={() => markFailed(photos[safeIndex])}
              className="max-h-[80vh] max-w-full rounded-2xl object-contain"
            />

            {photos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous photo"
                  className="apple-press absolute left-2 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next photo"
                  className="apple-press absolute right-2 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
