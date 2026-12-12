import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { CompareDrawer } from '../components/explorer/CompareDrawer';
import { FilterBar } from '../components/explorer/FilterBar';
import { LeadDrawer } from '../components/explorer/LeadDrawer';
import { MapCanvas } from '../components/explorer/MapCanvas';
import {
  MobileBottomSheet,
  type BottomSheetSnap,
} from '../components/explorer/MobileBottomSheet';
import { ShortlistDock } from '../components/explorer/ShortlistDock';
import { SocietyCard } from '../components/explorer/SocietyCard';
import { SocietyRealityDrawer } from '../components/explorer/SocietyRealityDrawer';
import { Navbar } from '../components/layout/Navbar';
import { DocumentHead } from '../components/seo/DocumentHead';
import { useAuth } from '../contexts/AuthContext';
import { useSettings } from '../contexts/SettingsContext';
import { listPublishedProperties } from '../lib/api';
import {
  fetchSocietiesWithConfigs,
  getGuestShortlist,
  mergeGuestShortlistToUser,
  setGuestShortlist,
  toggleUserShortlist,
} from '../lib/explorer/explorerApi';
import {
  DEFAULT_FILTERS,
  EXPLORER_PRESETS,
  filterAndSortSocieties,
  getMatchingConfigs,
  matchLiveProperties,
  parseExplorerUrl,
  serializeExplorerUrl,
} from '../lib/explorer/filterEngine';
import {
  buildCompareWhatsAppText,
  buildShareableBoardUrl,
  buildShortlistWhatsAppText,
} from '../lib/explorer/whatsappBuilder';
import { buildWhatsAppUrl } from '../lib/format';
import type { Property } from '../types/database';
import type {
  ExplorerFilters,
  LeadIntent,
  PresetId,
  SocietyWithConfigs,
} from '../types/explorer';

export default function Explore() {
  const [searchParams] = useSearchParams();
  const [initialState] = useState(() => parseExplorerUrl(searchParams));

  const { user } = useAuth();
  const { settings } = useSettings();

  const [societies, setSocieties] = useState<SocietyWithConfigs[]>([]);
  const [publishedProperties, setPublishedProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [filters, setFilters] = useState<ExplorerFilters>(initialState.filters);
  const [shortlistIds, setShortlistIds] = useState<string[]>(() =>
    initialState.shortlistIds.length > 0
      ? initialState.shortlistIds
      : getGuestShortlist(),
  );
  const [sharedBannerIds, setSharedBannerIds] = useState<string[] | null>(() =>
    initialState.shortlistIds.length > 0 ? initialState.shortlistIds : null,
  );
  const [compareIds, setCompareIds] = useState<string[]>(
    initialState.compareIds,
  );
  const [focusId, setFocusId] = useState<string | null>(initialState.focusId);

  const [mobileSnap, setMobileSnap] = useState<BottomSheetSnap>('peek');
  const [compareOpen, setCompareOpen] = useState(false);
  const [leadState, setLeadState] = useState<{
    open: boolean;
    intent: LeadIntent;
    societyIds: string[];
  }>({ open: false, intent: 'site_visit', societyIds: [] });
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  const listScrollRef = useRef<HTMLDivElement>(null);
  const savedScrollTopRef = useRef(0);

  // Load societies + published MoneyEstate properties in parallel
  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const result = await fetchSocietiesWithConfigs();
        if (!cancelled) {
          setSocieties(result.data);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof Error
              ? err.message
              : 'Unable to load Gurgaon society directory.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }

      try {
        const props = await listPublishedProperties();
        if (!cancelled) setPublishedProperties(props);
      } catch {
        // Non-critical cross-link; explore works cleanly without published properties
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const hasSharedBannerRef = useRef(Boolean(sharedBannerIds));
  hasSharedBannerRef.current = Boolean(sharedBannerIds);
  const shortlistIdsRef = useRef(shortlistIds);
  shortlistIdsRef.current = shortlistIds;

  // Sync guest localStorage shortlist <-> Supabase `shortlists` when user signs in
  useEffect(() => {
    if (!user?.id) {
      if (!hasSharedBannerRef.current) {
        setGuestShortlist(shortlistIdsRef.current);
      }
      return;
    }

    const activeUserId = user.id;
    let cancelled = false;
    async function syncUserShortlist() {
      try {
        const mergedIds = await mergeGuestShortlistToUser(
          activeUserId,
          getGuestShortlist(),
        );
        if (!cancelled && !hasSharedBannerRef.current) {
          setShortlistIds(mergedIds);
        }
      } catch {
        // Keep local state resilient if shortlists table isn't migrated yet
      }
    }

    void syncUserShortlist();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  // Debounced URL sync (250ms) so sliders/typing don't spam browser history
  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = serializeExplorerUrl(
        filters,
        shortlistIds,
        compareIds,
        focusId,
      );
      const query = params.toString();
      const nextUrl = query ? `/explore?${query}` : '/explore';
      window.history.replaceState(null, '', nextUrl);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [filters, shortlistIds, compareIds, focusId]);

  const filteredSocieties = useMemo(
    () => filterAndSortSocieties(societies, filters),
    [societies, filters],
  );

  const societyMap = useMemo(() => {
    const map = new Map<string, SocietyWithConfigs>();
    for (const s of societies) map.set(s.id, s);
    return map;
  }, [societies]);

  const focusedSociety = focusId ? societyMap.get(focusId) ?? null : null;

  const shortlistedSocieties = useMemo(
    () =>
      shortlistIds
        .map((id) => societyMap.get(id))
        .filter((s): s is SocietyWithConfigs => Boolean(s)),
    [shortlistIds, societyMap],
  );

  const comparedSocieties = useMemo(
    () =>
      compareIds
        .map((id) => societyMap.get(id))
        .filter((s): s is SocietyWithConfigs => Boolean(s)),
    [compareIds, societyMap],
  );

  const leadTargetSocieties = useMemo(
    () =>
      leadState.societyIds
        .map((id) => societyMap.get(id))
        .filter((s): s is SocietyWithConfigs => Boolean(s)),
    [leadState.societyIds, societyMap],
  );

  const matchedPropertiesForFocus = useMemo(() => {
    if (!focusedSociety) return [];
    return matchLiveProperties(focusedSociety, publishedProperties);
  }, [focusedSociety, publishedProperties]);

  const activeCount = useMemo(
    () =>
      filteredSocieties.filter(
        (s) => s.has_active_inventory && s.active_units_count > 0,
      ).length,
    [filteredSocieties],
  );

  const hasActiveFilters = useMemo(
    () =>
      Boolean(
        filters.preset ||
          filters.query.trim() ||
          filters.corridors.length > 0 ||
          filters.bhk.length > 0 ||
          filters.budgetMin !== null ||
          filters.budgetMax !== null ||
          filters.smallestBedroomMinSqft !== null ||
          filters.waterlogging !== 'any' ||
          filters.possession.length > 0 ||
          filters.verifiedOnly ||
          filters.activeInventoryOnly,
      ),
    [filters],
  );

  const handleUpdateFilters = useCallback((patch: Partial<ExplorerFilters>) => {
    setFilters((prev) => {
      const next: ExplorerFilters = { ...prev, ...patch };
      const keys = Object.keys(patch) as Array<keyof ExplorerFilters>;
      const onlySortOrMode = keys.every((k) => k === 'sort' || k === 'mode');
      if (!onlySortOrMode && patch.preset === undefined) {
        next.preset = null;
      }
      return next;
    });
  }, []);

  const handleSelectPreset = useCallback((presetId: PresetId) => {
    setFilters((prev) => {
      if (prev.preset === presetId) {
        return { ...DEFAULT_FILTERS, mode: prev.mode };
      }
      const def = EXPLORER_PRESETS.find((p) => p.id === presetId);
      return {
        ...DEFAULT_FILTERS,
        mode: prev.mode,
        preset: presetId,
        sort: def?.defaultSort ?? 'active_first',
      };
    });
  }, []);

  const handleResetFilters = useCallback(() => {
    setFilters((prev) => ({ ...DEFAULT_FILTERS, mode: prev.mode }));
  }, []);

  const handleSelectSociety = useCallback((societyId: string) => {
    if (listScrollRef.current) {
      savedScrollTopRef.current = listScrollRef.current.scrollTop;
    }
    setFocusId(societyId);
  }, []);

  const handleBackFromDrawer = useCallback(() => {
    setFocusId(null);
    window.requestAnimationFrame(() => {
      if (listScrollRef.current) {
        listScrollRef.current.scrollTop = savedScrollTopRef.current;
      }
    });
  }, []);

  const handleToggleShortlist = useCallback(
    (societyId: string) => {
      const currentlySaved = shortlistIds.includes(societyId);
      const next = currentlySaved
        ? shortlistIds.filter((id) => id !== societyId)
        : [...shortlistIds, societyId];

      setShortlistIds(next);
      setSharedBannerIds(null);
      setGuestShortlist(next);

      if (user?.id) {
        void toggleUserShortlist(user.id, societyId, currentlySaved).catch(
          () => undefined,
        );
      }
    },
    [shortlistIds, user?.id],
  );

  const handleClearShortlist = useCallback(() => {
    const previousIds = shortlistIds;
    setShortlistIds([]);
    setSharedBannerIds(null);
    setGuestShortlist([]);

    if (user?.id && previousIds.length > 0) {
      for (const id of previousIds) {
        void toggleUserShortlist(user.id, id, true).catch(() => undefined);
      }
    }
  }, [shortlistIds, user?.id]);

  const handleSaveSharedShortlist = useCallback(() => {
    if (!sharedBannerIds) return;
    const merged = Array.from(
      new Set([...getGuestShortlist(), ...sharedBannerIds]),
    );
    setShortlistIds(merged);
    setGuestShortlist(merged);
    setSharedBannerIds(null);
    if (user?.id) {
      void mergeGuestShortlistToUser(user.id, merged)
        .then((remote) => setShortlistIds(remote))
        .catch(() => undefined);
    }
  }, [sharedBannerIds, user?.id]);

  const handleToggleCompare = useCallback((societyId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(societyId)) {
        return prev.filter((id) => id !== societyId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), societyId];
      }
      return [...prev, societyId];
    });
  }, []);

  const handleCopyShareLink = useCallback(() => {
    const url = buildShareableBoardUrl({
      filters,
      shortlistIds,
      compareIds,
      focusId,
    });
    void navigator.clipboard?.writeText(url);
    setCopiedShareLink(true);
    window.setTimeout(() => setCopiedShareLink(false), 1800);
  }, [filters, shortlistIds, compareIds, focusId]);

  const whatsappPhone = settings.whatsapp || settings.phone || '919811000000';

  const handleWhatsAppShortlist = useCallback(() => {
    const boardUrl = buildShareableBoardUrl({
      filters,
      shortlistIds,
      compareIds,
      focusId,
    });
    const text = buildShortlistWhatsAppText(
      shortlistedSocieties,
      filters,
      boardUrl,
    );
    window.open(
      buildWhatsAppUrl(whatsappPhone, text),
      '_blank',
      'noopener,noreferrer',
    );
  }, [
    filters,
    shortlistIds,
    compareIds,
    focusId,
    shortlistedSocieties,
    whatsappPhone,
  ]);

  const handleWhatsAppCompare = useCallback(
    (items: SocietyWithConfigs[]) => {
      const boardUrl = buildShareableBoardUrl({
        filters,
        shortlistIds,
        compareIds: items.map((s) => s.id),
        focusId,
      });
      const text = buildCompareWhatsAppText(items, filters, boardUrl);
      window.open(
        buildWhatsAppUrl(whatsappPhone, text),
        '_blank',
        'noopener,noreferrer',
      );
    },
    [filters, shortlistIds, focusId, whatsappPhone],
  );

  const openLeadDrawer = useCallback(
    (intent: LeadIntent, targetIds: string[]) => {
      setLeadState({ open: true, intent, societyIds: targetIds });
    },
    [],
  );

  const blockingConstraintHint = useMemo(() => {
    if (filters.budgetMax !== null) {
      return filters.mode === 'rent'
        ? `No societies match under ₹${filters.budgetMax}K/mo with your current filters.`
        : `No societies match under ₹${filters.budgetMax} Cr with your current filters.`;
    }
    if (filters.smallestBedroomMinSqft !== null) {
      return `No societies match smallest bedroom ≥ ${filters.smallestBedroomMinSqft} sq ft with current filters.`;
    }
    if (filters.preset) {
      const def = EXPLORER_PRESETS.find((p) => p.id === filters.preset);
      return `No societies match "${def?.label ?? filters.preset}" combined with your other constraints.`;
    }
    return 'No societies match the current filter combination.';
  }, [filters]);

  const renderListBody = () => {
    if (loading) {
      return (
        <div className="space-y-3" aria-busy="true" aria-label="Loading societies">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div
              key={idx}
              className="apple-card h-36 animate-pulse p-4"
            />
          ))}
        </div>
      );
    }

    if (loadError && societies.length === 0) {
      return (
        <div className="apple-card p-5 text-center">
          <p className="text-sm font-semibold text-ink">
            Unable to load society directory
          </p>
          <p className="mt-1 text-xs text-muted">{loadError}</p>
        </div>
      );
    }

    if (filteredSocieties.length === 0) {
      return (
        <div className="apple-card p-5 text-center">
          <p className="text-sm font-semibold text-ink">No matching societies</p>
          <p className="mt-1 text-xs text-muted">{blockingConstraintHint}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {filters.budgetMax !== null ? (
              <button
                type="button"
                onClick={() =>
                  handleUpdateFilters({
                    budgetMax:
                      filters.mode === 'rent'
                        ? (filters.budgetMax ?? 50) + 25
                        : Number(((filters.budgetMax ?? 2) + 0.75).toFixed(2)),
                  })
                }
                className="btn btn--secondary min-h-[38px] px-3 text-xs"
              >
                Widen Budget
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleResetFilters}
              className="btn btn--secondary min-h-[38px] px-3 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Filters</span>
            </button>
            <button
              type="button"
              onClick={() => openLeadDrawer('off_market', [])}
              className="btn btn--primary min-h-[38px] px-3 text-xs"
            >
              Ask MoneyEstate Desk
            </button>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3 pb-16 md:pb-20">
        {filteredSocieties.map((society) => (
          <SocietyCard
            key={society.id}
            society={society}
            matchingConfigs={getMatchingConfigs(society, filters)}
            mode={filters.mode}
            isFocused={focusId === society.id}
            isShortlisted={shortlistIds.includes(society.id)}
            isCompared={compareIds.includes(society.id)}
            onSelect={handleSelectSociety}
            onToggleShortlist={handleToggleShortlist}
            onToggleCompare={handleToggleCompare}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden overscroll-none bg-surface text-ink">
      <DocumentHead
        title="Gurgaon Flat Finder & Society Explorer | MoneyEstate"
        description="Compare Gurgaon housing societies by smallest bedroom size, monsoon waterlogging risk, HRERA status, commute times, and true all-in cost."
        canonicalPath="/explore"
      />

      <Navbar />

      <main className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface text-ink">
        {/* Shared Family Board Banner */}
        {sharedBannerIds && sharedBannerIds.length > 0 ? (
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-softline bg-soft px-4 py-2 text-xs">
            <div className="flex min-w-0 items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
              <span className="truncate font-medium text-ink">
                Viewing shared shortlist ({sharedBannerIds.length}{' '}
                {sharedBannerIds.length === 1 ? 'society' : 'societies'})
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleSaveSharedShortlist}
                className="font-semibold text-accent underline-offset-2 [@media(hover:hover)_and_(pointer:fine)]:hover:underline"
              >
                Save to my board
              </button>
              <button
                type="button"
                onClick={() => setSharedBannerIds(null)}
                aria-label="Dismiss shared shortlist notice"
                className="rounded p-0.5 text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : null}

        <FilterBar
          filters={filters}
          presets={EXPLORER_PRESETS}
          hasActiveFilters={hasActiveFilters}
          copiedShareLink={copiedShareLink}
          onUpdateFilters={handleUpdateFilters}
          onSelectPreset={handleSelectPreset}
          onResetFilters={handleResetFilters}
          onCopyShareLink={handleCopyShareLink}
        />

        {/* Unified Responsive Split Workspace (Single MapCanvas Instance) */}
        <div className="relative flex min-h-0 flex-1">
          <aside
            aria-label="Society directory and reality card"
            className="hidden min-h-0 flex-col border-r border-line bg-surface md:flex md:w-[42%] md:min-w-[360px] md:max-w-[540px]"
          >
            {focusedSociety ? (
              <SocietyRealityDrawer
                society={focusedSociety}
                mode={filters.mode}
                filters={filters}
                matchedProperties={matchedPropertiesForFocus}
                isShortlisted={shortlistIds.includes(focusedSociety.id)}
                isCompared={compareIds.includes(focusedSociety.id)}
                onBack={handleBackFromDrawer}
                onToggleShortlist={handleToggleShortlist}
                onToggleCompare={handleToggleCompare}
                onOpenLead={openLeadDrawer}
              />
            ) : (
              <>
                <div className="flex shrink-0 items-center justify-between border-b border-line px-4 py-2.5 text-xs">
                  <span className="font-semibold tabular-nums text-ink">
                    {filteredSocieties.length}{' '}
                    {filteredSocieties.length === 1 ? 'society' : 'societies'}
                    {activeCount > 0 ? (
                      <span className="ml-1.5 font-medium text-accent">
                        · {activeCount} with active units
                      </span>
                    ) : null}
                  </span>
                </div>
                <div
                  ref={listScrollRef}
                  className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4"
                >
                  {renderListBody()}
                </div>
              </>
            )}
          </aside>

          <section
            aria-label="Gurgaon interactive map"
            className="relative min-w-0 flex-1"
          >
            <MapCanvas
              societies={filteredSocieties}
              mode={filters.mode}
              focusId={focusId}
              shortlistIds={shortlistIds}
              onSelectSociety={handleSelectSociety}
            />
          </section>

          {/* Mobile 3-Snap Draggable Bottom Sheet */}
          <MobileBottomSheet
            snap={mobileSnap}
            onSnapChange={setMobileSnap}
            societyCount={filteredSocieties.length}
            activeCount={activeCount}
            shortlistCount={shortlistedSocieties.length}
            compareCount={comparedSocieties.length}
            onOpenCompare={() => setCompareOpen(true)}
            onWhatsAppShortlist={handleWhatsAppShortlist}
            onOpenLead={() => openLeadDrawer('site_visit', shortlistIds)}
          >
            {renderListBody()}
          </MobileBottomSheet>

          {/* Mobile 92dvh Society Reality Sheet */}
          {focusedSociety ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={focusedSociety.name}
              className="fixed inset-x-0 bottom-0 z-40 h-[92dvh] overflow-hidden rounded-t-3xl border-t border-line bg-surface shadow-2xl md:hidden"
            >
              <SocietyRealityDrawer
                society={focusedSociety}
                mode={filters.mode}
                filters={filters}
                matchedProperties={matchedPropertiesForFocus}
                isShortlisted={shortlistIds.includes(focusedSociety.id)}
                isCompared={compareIds.includes(focusedSociety.id)}
                onBack={handleBackFromDrawer}
                onToggleShortlist={handleToggleShortlist}
                onToggleCompare={handleToggleCompare}
                onOpenLead={openLeadDrawer}
              />
            </div>
          ) : null}
        </div>
      </main>

      {/* Desktop Floating Shortlist Dock */}
      <ShortlistDock
        shortlistCount={shortlistedSocieties.length}
        compareCount={comparedSocieties.length}
        onOpenCompare={() => setCompareOpen(true)}
        onWhatsAppShortlist={handleWhatsAppShortlist}
        onOpenLead={() => openLeadDrawer('site_visit', shortlistIds)}
        onClearShortlist={handleClearShortlist}
      />

      {/* Side-by-Side Compare Modal/Drawer */}
      {compareOpen && comparedSocieties.length >= 2 ? (
        <CompareDrawer
          societies={comparedSocieties}
          mode={filters.mode}
          onClose={() => setCompareOpen(false)}
          onRemove={handleToggleCompare}
          onSelectSociety={handleSelectSociety}
          onBookCombinedVisit={(ids) => {
            setCompareOpen(false);
            openLeadDrawer('site_visit', ids);
          }}
          onWhatsAppCompare={handleWhatsAppCompare}
        />
      ) : null}

      {/* Non-Spammy 2-Field Lead Capture Drawer */}
      <LeadDrawer
        open={leadState.open}
        societies={leadTargetSocieties}
        defaultIntent={leadState.intent}
        filters={filters}
        onClose={() => setLeadState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
}
