import {
  useCallback,
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { X } from 'lucide-react';
import {
  SpringAnimator,
  VelocityTracker,
  project,
  rubberband,
} from '../../lib/spring';

export interface FluidSheetModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string | null;
  children: ReactNode;
  disableDismiss?: boolean;
  titleId?: string;
  maxWidthClass?: string;
}

export function FluidSheetModal({
  open,
  onClose,
  title,
  subtitle = null,
  children,
  disableDismiss = false,
  titleId = 'fluid-sheet-modal-title',
  maxWidthClass = 'sm:max-w-md',
}: FluidSheetModalProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const springRef = useRef<SpringAnimator | null>(null);
  const trackerRef = useRef<VelocityTracker>(new VelocityTracker());
  const draggingRef = useRef(false);
  const startPointerYRef = useRef(0);
  const grabOffsetRef = useRef(0);
  const dismissingRef = useRef(false);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const applySheetOffset = useCallback((y: number) => {
    const sheet = sheetRef.current;
    if (!sheet) return;
    sheet.style.transform = `translate3d(0, ${y}px, 0)`;
  }, []);

  useEffect(() => {
    if (!open) return;

    dismissingRef.current = false;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const spring = new SpringAnimator({
      response: 0.34,
      dampingRatio: 0.85,
      onUpdate: applySheetOffset,
      onRest: () => {
        if (dismissingRef.current) {
          dismissingRef.current = false;
          onCloseRef.current();
        }
      },
    });
    springRef.current = spring;
    spring.setImmediate(0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !disableDismiss) {
        onCloseRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      spring.stop();
      springRef.current = null;
      document.body.style.overflow = prevOverflow;
    };
  }, [open, disableDismiss, applySheetOffset]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disableDismiss) return;
    // Do not hijack clicks on interactive buttons inside the header
    if ((e.target as HTMLElement).closest('button, a, input, textarea, select')) {
      return;
    }

    const spring = springRef.current;
    if (!spring) return;

    // Interrupt any active spring flight and preserve current visual offset
    spring.stop();
    dismissingRef.current = false;

    draggingRef.current = true;
    startPointerYRef.current = e.clientY;
    grabOffsetRef.current = spring.getValue();

    trackerRef.current.reset();
    trackerRef.current.addSample(e.clientY, e.timeStamp);

    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    const spring = springRef.current;
    if (!spring) return;

    const deltaY = e.clientY - startPointerYRef.current;
    const rawOffset = grabOffsetRef.current + deltaY;
    const sheetHeight = sheetRef.current?.offsetHeight || 400;

    // Damped rubber-band resistance when pulling upward past rest
    const nextY =
      rawOffset < 0 ? rubberband(rawOffset, sheetHeight, 0.45) : rawOffset;

    trackerRef.current.addSample(e.clientY, e.timeStamp);
    spring.setImmediate(nextY);
  };

  const finishDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const spring = springRef.current;
    if (!spring) return;

    const currentY = spring.getValue();
    const velocityY = trackerRef.current.getVelocity();
    const projectedY = currentY + project(velocityY, 0.992);
    const sheetHeight = sheetRef.current?.offsetHeight || 400;
    const dismissThreshold = Math.min(180, sheetHeight * 0.32);

    if (!disableDismiss && (projectedY > dismissThreshold || currentY > sheetHeight * 0.45)) {
      dismissingRef.current = true;
      spring.setTarget(sheetHeight + 60, velocityY);
    } else {
      dismissingRef.current = false;
      spring.setTarget(0, velocityY);
    }
  };

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(e) => {
        if (!disableDismiss && e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={sheetRef}
        className={`dialog-in relative w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto rounded-t-2xl border border-line bg-surface p-6 shadow-2xl sm:rounded-2xl`}
      >
        <div
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          className="touch-none select-none pb-4"
        >
          <div
            aria-hidden="true"
            className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-900/15 sm:hidden"
          />

          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id={titleId}
                className="apple-title-2 text-lg font-semibold text-ink"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="mt-1 text-sm text-muted">{subtitle}</p>
              )}
            </div>
            {!disableDismiss && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="apple-press inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-muted transition-colors hover:bg-line hover:text-ink"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
