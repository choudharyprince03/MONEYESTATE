import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { GitCompare, List, Map as MapIcon, MessageCircle } from 'lucide-react';
import {
  SpringAnimator,
  VelocityTracker,
  rubberband,
} from '../../lib/spring';

export type BottomSheetSnap = 'peek' | 'half' | 'expanded';

export interface MobileBottomSheetProps {
  snap: BottomSheetSnap;
  onSnapChange: (snap: BottomSheetSnap) => void;
  societyCount: number;
  activeCount: number;
  shortlistCount: number;
  compareCount: number;
  onOpenCompare: () => void;
  onWhatsAppShortlist: () => void;
  onOpenLead: () => void;
  children: ReactNode;
}

export function MobileBottomSheet({
  snap,
  onSnapChange,
  societyCount,
  activeCount,
  shortlistCount,
  compareCount,
  onOpenCompare,
  onWhatsAppShortlist,
  onOpenLead,
  children,
}: MobileBottomSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const springRef = useRef<SpringAnimator | null>(null);
  const velocityRef = useRef<VelocityTracker>(new VelocityTracker());
  const draggingRef = useRef(false);
  const dragStartPointerY = useRef(0);
  const dragStartOffsetY = useRef(0);

  const [viewportH, setViewportH] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerHeight : 760,
  );

  useEffect(() => {
    const onResize = () => setViewportH(window.innerHeight);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const sheetHeight = Math.max(360, Math.round(viewportH * 0.84));
  const peekHeight = shortlistCount > 0 ? 134 : 74;
  const halfHeight = Math.round(viewportH * 0.48);

  const yExpanded = 0;
  const yHalf = Math.max(0, sheetHeight - halfHeight);
  const yPeek = Math.max(yHalf, sheetHeight - peekHeight);

  const offsetForSnap = useCallback(
    (s: BottomSheetSnap): number => {
      if (s === 'expanded') return yExpanded;
      if (s === 'half') return yHalf;
      return yPeek;
    },
    [yExpanded, yHalf, yPeek],
  );

  const applyTransform = useCallback((y: number) => {
    const el = sheetRef.current;
    if (!el) return;
    el.style.transform = `translate3d(0, ${y}px, 0)`;
  }, []);

  const offsetForSnapRef = useRef<(s: BottomSheetSnap) => number>(() => 0);
  offsetForSnapRef.current = offsetForSnap;
  const initialSnapRef = useRef(snap);

  useEffect(() => {
    const animator = new SpringAnimator({
      response: 0.34,
      dampingRatio: 0.94,
      onUpdate: applyTransform,
    });
    springRef.current = animator;
    animator.setImmediate(offsetForSnapRef.current(initialSnapRef.current));
    return () => {
      animator.stop();
      springRef.current = null;
    };
  }, [applyTransform]);

  useEffect(() => {
    if (draggingRef.current) return;
    springRef.current?.setTarget(offsetForSnap(snap));
  }, [snap, offsetForSnap]);

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input, select')) {
      return;
    }
    const spring = springRef.current;
    if (!spring) return;

    spring.stop();
    draggingRef.current = true;
    dragStartPointerY.current = e.clientY;
    dragStartOffsetY.current = spring.getValue();
    velocityRef.current.reset();
    velocityRef.current.addSample(e.clientY);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !springRef.current) return;
    velocityRef.current.addSample(e.clientY);
    const delta = e.clientY - dragStartPointerY.current;
    let nextY = dragStartOffsetY.current + delta;

    if (nextY < yExpanded) {
      nextY = yExpanded - rubberband(yExpanded - nextY, 160);
    } else if (nextY > yPeek) {
      nextY = yPeek + rubberband(nextY - yPeek, 120);
    }
    springRef.current.setImmediate(nextY);
  };

  const handlePointerEnd = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || !springRef.current) return;
    draggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    const currentY = springRef.current.getValue();
    const velocity = velocityRef.current.getVelocity();
    const projectedY = currentY + velocity * 0.14;

    const candidates: Array<{ key: BottomSheetSnap; y: number }> = [
      { key: 'expanded', y: yExpanded },
      { key: 'half', y: yHalf },
      { key: 'peek', y: yPeek },
    ];

    let best = candidates[0];
    let bestDist = Math.abs(projectedY - best.y);
    for (const c of candidates) {
      const dist = Math.abs(projectedY - c.y);
      if (dist < bestDist) {
        best = c;
        bestDist = dist;
      }
    }

    if (best.key !== snap) {
      onSnapChange(best.key);
    }
    springRef.current.setTarget(best.y, velocity);
  };

  const isExpanded = snap === 'expanded';

  return (
    <section
      ref={sheetRef}
      aria-label="Gurgaon societies list"
      style={{
        height: `${sheetHeight}px`,
        paddingBottom: 'env(safe-area-inset-bottom)',
      }}
      className="fixed inset-x-0 bottom-0 z-20 flex flex-col rounded-t-3xl border-t border-line bg-surface shadow-[0_-10px_32px_-12px_rgba(15,23,42,0.18)] will-change-transform md:hidden"
    >
      {/* Grabber & Header */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="shrink-0 cursor-grab select-none border-b border-line px-4 pb-3 pt-2.5 active:cursor-grabbing"
        style={{ touchAction: 'none' }}
      >
        <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-line" />
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold tabular-nums text-ink">
              {societyCount} {societyCount === 1 ? 'society' : 'societies'}
              {activeCount > 0 ? (
                <span className="ml-1.5 font-medium text-accent">
                  · {activeCount} active
                </span>
              ) : null}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSnapChange(isExpanded ? 'peek' : 'expanded')}
            className="apple-press inline-flex min-h-[36px] shrink-0 select-none items-center gap-1.5 rounded-full border border-line bg-subtle px-3 py-1 text-xs font-semibold text-ink"
          >
            {isExpanded ? (
              <>
                <MapIcon className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>Map</span>
              </>
            ) : (
              <>
                <List className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                <span>List</span>
              </>
            )}
          </button>
        </div>

        {/* Integrated Shortlist Bar (zero dock collision on mobile) */}
        {shortlistCount > 0 ? (
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl border border-softline bg-soft px-3 py-2">
            <span className="truncate text-xs font-semibold tabular-nums text-ink">
              {shortlistCount} shortlisted
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {compareCount >= 2 ? (
                <button
                  type="button"
                  onClick={onOpenCompare}
                  className="apple-press inline-flex min-h-[34px] select-none items-center gap-1 rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-ink"
                >
                  <GitCompare className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>{compareCount}</span>
                </button>
              ) : null}
              <button
                type="button"
                onClick={onOpenLead}
                className="apple-press inline-flex min-h-[34px] select-none items-center rounded-xl border border-line bg-surface px-2.5 text-xs font-semibold text-ink"
              >
                Visit
              </button>
              <button
                type="button"
                onClick={onWhatsAppShortlist}
                className="apple-press inline-flex min-h-[34px] select-none items-center gap-1 rounded-xl bg-accent px-3 text-xs font-semibold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* Scrollable Cards Area */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        {children}
      </div>
    </section>
  );
}
