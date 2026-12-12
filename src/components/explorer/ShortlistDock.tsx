import { GitCompare, MessageCircle, X } from 'lucide-react';

export interface ShortlistDockProps {
  shortlistCount: number;
  compareCount: number;
  onOpenCompare: () => void;
  onWhatsAppShortlist: () => void;
  onOpenLead: () => void;
  onClearShortlist: () => void;
}

/**
 * Desktop/tablet floating shortlist conversion bar.
 * Mobile renders its shortlist controls inside MobileBottomSheet's header to prevent overlap.
 */
export function ShortlistDock({
  shortlistCount,
  compareCount,
  onOpenCompare,
  onWhatsAppShortlist,
  onOpenLead,
  onClearShortlist,
}: ShortlistDockProps) {
  if (shortlistCount <= 0 && compareCount < 2) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Shortlist and comparison actions"
      className="pointer-events-none fixed inset-x-0 bottom-5 z-30 hidden justify-center px-4 md:flex"
    >
      <div className="apple-card pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 shadow-lg">
        {shortlistCount > 0 ? (
          <>
            <span className="rounded-full bg-soft px-3 py-1 text-xs font-semibold tabular-nums text-accent">
              {shortlistCount} shortlisted
            </span>
            <span className="hidden text-xs text-muted lg:inline">
              Get off-market units &amp; floor plans
            </span>
          </>
        ) : null}

        {compareCount >= 2 ? (
          <button
            type="button"
            onClick={onOpenCompare}
            className="btn btn--secondary min-h-[38px] px-3.5 text-xs"
          >
            <GitCompare className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
            <span>Compare ({compareCount})</span>
          </button>
        ) : null}

        {shortlistCount > 0 ? (
          <>
            <button
              type="button"
              onClick={onOpenLead}
              className="btn btn--secondary min-h-[38px] px-3.5 text-xs"
            >
              Site Visit / Plans
            </button>
            <button
              type="button"
              onClick={onWhatsAppShortlist}
              className="btn btn--primary min-h-[38px] px-4 text-xs"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>WhatsApp Desk</span>
            </button>
            <button
              type="button"
              onClick={onClearShortlist}
              aria-label="Clear shortlist"
              title="Clear shortlist"
              className="apple-press inline-flex h-9 w-9 items-center justify-center rounded-full text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
