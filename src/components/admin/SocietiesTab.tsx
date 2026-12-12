import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  deleteSocietyAdmin,
  fetchSocietiesWithConfigs,
  updateSocietyAdmin,
} from '../../lib/explorer/explorerApi';
import {
  CORRIDORS,
  type Corridor,
  type SocietyWithConfigs,
} from '../../types/explorer';
import { SocietyFormModal } from './SocietyFormModal';

type QuickFilter = 'all' | 'active' | 'verified';

interface SocietyDraft {
  has_active_inventory: boolean;
  active_units_count: number;
  moneyestate_verified: boolean;
  broker_note: string;
}

export function SocietiesTab() {
  const [societies, setSocieties] = useState<SocietyWithConfigs[]>([]);
  const [isFallback, setIsFallback] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [corridor, setCorridor] = useState<'ALL' | Corridor>('ALL');
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all');

  const [drafts, setDrafts] = useState<Record<string, SocietyDraft>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [recentlyAdded, setRecentlyAdded] = useState<{ id: string; name: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSocietiesWithConfigs();
      setSocieties(res.data);
      setIsFallback(res.isFallback);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load societies.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const getDraft = (s: SocietyWithConfigs): SocietyDraft =>
    drafts[s.id] ?? {
      has_active_inventory: s.has_active_inventory,
      active_units_count: s.active_units_count,
      moneyestate_verified: s.moneyestate_verified,
      broker_note: s.broker_note,
    };

  const updateDraft = (s: SocietyWithConfigs, patch: Partial<SocietyDraft>) => {
    setDrafts((prev) => ({
      ...prev,
      [s.id]: {
        ...getDraft(s),
        ...patch,
      },
    }));
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return societies.filter((s) => {
      if (corridor !== 'ALL' && s.corridor !== corridor) return false;
      if (quickFilter === 'active' && !s.has_active_inventory) return false;
      if (quickFilter === 'verified' && !s.moneyestate_verified) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q) ||
        s.builder.toLowerCase().includes(q)
      );
    });
  }, [societies, corridor, quickFilter, query]);

  const handleSave = async (s: SocietyWithConfigs) => {
    const draft = getDraft(s);
    setActionError(null);
    setSavingId(s.id);
    try {
      const updated = await updateSocietyAdmin(s.id, {
        has_active_inventory: draft.has_active_inventory,
        active_units_count: draft.has_active_inventory
          ? Math.max(0, Math.round(draft.active_units_count))
          : 0,
        moneyestate_verified: draft.moneyestate_verified,
        broker_note: draft.broker_note.trim(),
      });
      setSocieties((prev) =>
        prev.map((item) => (item.id === s.id ? { ...item, ...updated } : item)),
      );
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[s.id];
        return next;
      });
      setSavedId(s.id);
      setTimeout(() => setSavedId((curr) => (curr === s.id ? null : curr)), 2000);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not update society. Ensure 0002_gurgaon_explorer.sql is applied.',
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleCreated = (created: SocietyWithConfigs) => {
    setSocieties((prev) => [created, ...prev.filter((item) => item.id !== created.id)]);
    setRecentlyAdded({ id: created.id, name: created.name });
  };

  const handleDelete = async (id: string) => {
    setActionError(null);
    setDeletingId(id);
    try {
      await deleteSocietyAdmin(id);
      setSocieties((prev) => prev.filter((item) => item.id !== id));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Could not delete society. Ensure 0002_gurgaon_explorer.sql is applied.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      {isFallback && (
        <div
          role="status"
          className="rounded-2xl border border-amber-200 bg-amber-100/90 px-4 py-3 text-sm text-amber-900"
        >
          Showing bundled Gurgaon seed data (Supabase `societies` table is not active in this
          environment yet). Run <code>supabase/migrations/0002_gurgaon_explorer.sql</code> to
          enable live Desk updates.
        </div>
      )}

      {/* Search & Filters */}
      <div className="apple-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <label htmlFor="admin-society-search" className="sr-only">
            Search Gurgaon societies
          </label>
          <input
            id="admin-society-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search society, sector, or builder…"
            className="apple-input min-h-[44px] w-full pl-10 pr-3.5 text-base text-ink sm:text-sm"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="admin-society-corridor" className="sr-only">
            Filter by corridor
          </label>
          <select
            id="admin-society-corridor"
            value={corridor}
            onChange={(e) => setCorridor(e.target.value as 'ALL' | Corridor)}
            className="apple-input min-h-[44px] px-3 text-sm font-medium text-ink"
          >
            <option value="ALL">All Corridors</option>
            {CORRIDORS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          {(['all', 'active', 'verified'] as QuickFilter[]).map((key) => {
            const active = quickFilter === key;
            const label =
              key === 'all' ? 'All' : key === 'active' ? 'Active Units' : 'Verified';
            return (
              <button
                key={key}
                type="button"
                onClick={() => setQuickFilter(key)}
                className={`apple-press min-h-[44px] rounded-xl px-3.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-accent text-white'
                    : 'border border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                {label}
              </button>
            );
          })}

          <button
            type="button"
            disabled={isFallback}
            onClick={() => {
              setActionError(null);
              setAddModalOpen(true);
            }}
            className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Society</span>
          </button>
        </div>
      </div>

      {recentlyAdded && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-softline bg-soft px-4 py-3 text-sm text-ink"
        >
          <span className="inline-flex items-center gap-2 font-medium">
            <Check className="h-4 w-4 text-accent" aria-hidden="true" />
            <span>
              <strong>{recentlyAdded.name}</strong> added and live on the Gurgaon map.
            </span>
          </span>
          <Link
            to={`/explore?focus=${encodeURIComponent(recentlyAdded.id)}`}
            className="apple-press inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-accent-hover"
          >
            <span>View on Map</span>
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-800"
        >
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="apple-card flex items-center justify-center rounded-2xl py-12 text-muted">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent" aria-hidden="true" />
          <span>Loading Gurgaon societies…</span>
        </div>
      ) : error ? (
        <div className="apple-card rounded-2xl p-6 text-center">
          <p className="mb-3 text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void load()}
            className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="apple-card rounded-2xl p-8 text-center">
          <p className="text-base font-semibold text-ink">No matching societies</p>
          <p className="mt-1 text-sm text-muted">
            Adjust your search or corridor filter to see societies.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="tabular-nums text-xs font-medium text-muted">
            Showing {filtered.length} of {societies.length} societies
          </p>

          {filtered.map((s) => {
            const draft = getDraft(s);
            const isSaving = savingId === s.id;
            const isDeleting = deletingId === s.id;
            const isSaved = savedId === s.id;
            const isBusy = isSaving || isDeleting;
            const dirty = Boolean(drafts[s.id]);

            return (
              <article key={s.id} className="apple-card rounded-2xl p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="apple-title-2 text-base font-semibold text-ink">
                        {s.name}
                      </h3>
                      {draft.has_active_inventory && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {draft.active_units_count} Active
                        </span>
                      )}
                      {draft.moneyestate_verified && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-softline bg-soft px-2.5 py-0.5 text-xs font-semibold text-accent">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {s.sector} · {s.corridor} · {s.builder}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isSaved && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Saved
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={isBusy || !dirty || isFallback}
                      onClick={() => void handleSave(s)}
                      className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isSaving && (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      )}
                      <span>{isSaving ? 'Saving…' : 'Save Changes'}</span>
                    </button>

                    {confirmDeleteId === s.id ? (
                      <>
                        <button
                          type="button"
                          disabled={isBusy || isFallback}
                          onClick={() => void handleDelete(s.id)}
                          className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isDeleting && (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          )}
                          <span>{isDeleting ? 'Deleting…' : 'Confirm Delete'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="apple-press inline-flex min-h-[44px] items-center rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-ink disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy || isFallback}
                        onClick={() => setConfirmDeleteId(s.id)}
                        className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/90 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-line bg-subtle px-3.5 py-2 text-sm font-medium text-ink">
                    <span>Active Inventory</span>
                    <input
                      type="checkbox"
                      checked={draft.has_active_inventory}
                      onChange={(e) =>
                        updateDraft(s, {
                          has_active_inventory: e.target.checked,
                          active_units_count: e.target.checked
                            ? Math.max(1, draft.active_units_count)
                            : 0,
                        })
                      }
                      className="h-4 w-4 accent-accent"
                    />
                  </label>

                  <div className="flex items-center gap-2 rounded-xl border border-line bg-subtle px-3.5 py-1.5">
                    <label
                      htmlFor={`units-${s.id}`}
                      className="text-sm font-medium text-muted"
                    >
                      Units
                    </label>
                    <input
                      id={`units-${s.id}`}
                      type="number"
                      min={0}
                      max={999}
                      disabled={!draft.has_active_inventory}
                      value={draft.active_units_count}
                      onChange={(e) =>
                        updateDraft(s, {
                          active_units_count: Number(e.target.value) || 0,
                        })
                      }
                      className="apple-input min-h-[38px] w-full px-2.5 text-sm font-semibold tabular-nums text-ink disabled:opacity-50"
                    />
                  </div>

                  <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-line bg-subtle px-3.5 py-2 text-sm font-medium text-ink">
                    <span>Desk Verified</span>
                    <input
                      type="checkbox"
                      checked={draft.moneyestate_verified}
                      onChange={(e) =>
                        updateDraft(s, { moneyestate_verified: e.target.checked })
                      }
                      className="h-4 w-4 accent-accent"
                    />
                  </label>
                </div>

                <div className="mt-3">
                  <label
                    htmlFor={`broker-note-${s.id}`}
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-muted"
                  >
                    MoneyEstate Desk Take
                  </label>
                  <textarea
                    id={`broker-note-${s.id}`}
                    rows={2}
                    value={draft.broker_note}
                    onChange={(e) => updateDraft(s, { broker_note: e.target.value })}
                    className="apple-input w-full px-3.5 py-2 text-sm text-ink placeholder:text-muted/60"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SocietyFormModal
        isOpen={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  );
}
