import { useState } from 'react';
import {
  Check,
  Download,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { adminUpdateLead } from '../../lib/api';
import { downloadCsv, generateLeadsCsv } from '../../lib/csv';
import { buildWhatsAppUrl } from '../../lib/format';
import type { Lead, LeadStatus } from '../../types/database';

type LeadStatusFilter = 'ALL' | LeadStatus;

interface LeadsTabProps {
  leads: Lead[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onLeadsChange: (next: Lead[]) => void;
}

const LEAD_STATUS_OPTIONS: LeadStatus[] = [
  'NEW',
  'CONTACTED',
  'VISIT',
  'CLOSED',
  'LOST',
];

const LEAD_STATUS_BADGE: Record<LeadStatus, string> = {
  NEW: 'bg-accent/10 text-accent',
  CONTACTED: 'bg-amber-100/90 text-amber-900',
  VISIT: 'bg-purple-100/90 text-purple-900',
  CLOSED: 'bg-emerald-100/90 text-emerald-900',
  LOST: 'bg-line/80 text-muted',
};

function formatTimestamp(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function LeadsTab({
  leads,
  loading,
  error,
  onRetry,
  onLeadsChange,
}: LeadsTabProps) {
  const [statusFilter, setStatusFilter] = useState<LeadStatusFilter>('ALL');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered =
    statusFilter === 'ALL' ? leads : leads.filter((l) => l.status === statusFilter);

  const handleStatusChange = async (lead: Lead, nextStatus: LeadStatus) => {
    setActionError(null);
    setSavingId(lead.id);
    try {
      const updated = await adminUpdateLead(lead.id, { status: nextStatus });
      onLeadsChange(leads.map((item) => (item.id === updated.id ? updated : item)));
      setSavedId(lead.id);
      setTimeout(() => setSavedId((curr) => (curr === lead.id ? null : curr)), 2000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update lead status.');
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveNote = async (lead: Lead) => {
    setActionError(null);
    setSavingId(lead.id);
    const notes = notesDraft[lead.id] ?? lead.notes;
    try {
      const updated = await adminUpdateLead(lead.id, { notes });
      onLeadsChange(leads.map((item) => (item.id === updated.id ? updated : item)));
      setSavedId(lead.id);
      setTimeout(() => setSavedId((curr) => (curr === lead.id ? null : curr)), 2000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save note.');
    } finally {
      setSavingId(null);
    }
  };

  const handleExportCsv = () => {
    const today = new Date().toISOString().slice(0, 10);
    const csv = generateLeadsCsv(filtered);
    downloadCsv(`moneyestate-leads-${today}.csv`, csv);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['ALL', ...LEAD_STATUS_OPTIONS] as LeadStatusFilter[]).map((filter) => {
            const active = statusFilter === filter;
            return (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`apple-press min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  active
                    ? 'bg-accent text-white shadow-sm'
                    : 'border border-line bg-surface text-muted hover:text-ink'
                }`}
              >
                {filter === 'ALL'
                  ? 'All'
                  : filter.charAt(0) + filter.slice(1).toLowerCase()}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filtered.length === 0}
          className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 py-2 text-sm font-semibold text-ink hover:bg-subtle disabled:opacity-50"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </div>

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
          <span>Loading leads…</span>
        </div>
      ) : error ? (
        <div className="apple-card rounded-2xl p-6 text-center">
          <p className="mb-3 text-sm font-medium text-red-700">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            <span>Retry</span>
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="apple-card rounded-2xl p-8 text-center">
          <p className="text-base font-semibold text-ink">No leads yet</p>
          <p className="mt-1 text-sm text-muted">
            Inquiries submitted on your public website will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((lead) => {
            const currentNote = notesDraft[lead.id] ?? lead.notes;
            const isSaving = savingId === lead.id;
            const isSaved = savedId === lead.id;
            const waText = lead.property_title
              ? `Hi ${lead.name}, this is Vikas Singh from MoneyEstate regarding your inquiry for ${lead.property_title}.`
              : `Hi ${lead.name}, this is Vikas Singh from MoneyEstate regarding your Gurugram property inquiry.`;

            return (
              <article
                key={lead.id}
                className="apple-card rounded-2xl p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="apple-title-2 text-base font-semibold text-ink">
                        {lead.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide ${LEAD_STATUS_BADGE[lead.status]}`}
                      >
                        {lead.status}
                      </span>
                      <span className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-xs font-medium text-muted">
                        {lead.source.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-accent">{lead.phone}</p>
                    {lead.property_title && (
                      <p className="text-sm font-medium text-ink">
                        Property: {lead.property_title}
                      </p>
                    )}
                    <p className="text-xs text-muted">
                      {formatTimestamp(lead.created_at)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label htmlFor={`lead-status-${lead.id}`} className="sr-only">
                      Lead status for {lead.name}
                    </label>
                    <select
                      id={`lead-status-${lead.id}`}
                      value={lead.status}
                      disabled={isSaving}
                      onChange={(e) =>
                        void handleStatusChange(lead, e.target.value as LeadStatus)
                      }
                      className="apple-input min-h-[44px] px-3.5 py-2 text-sm font-semibold text-ink"
                    >
                      {LEAD_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    {isSaved && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Saved
                      </span>
                    )}
                  </div>
                </div>

                {lead.message && (
                  <p className="mt-3 rounded-xl border border-line bg-subtle p-3.5 text-sm text-ink">
                    {lead.message}
                  </p>
                )}

                <div className="mt-3.5 space-y-2">
                  <label
                    htmlFor={`lead-note-${lead.id}`}
                    className="block text-xs font-semibold uppercase tracking-wide text-muted"
                  >
                    Private Notes
                  </label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <textarea
                      id={`lead-note-${lead.id}`}
                      rows={2}
                      value={currentNote}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [lead.id]: e.target.value }))
                      }
                      placeholder="Add follow-up notes, budget, or visit date…"
                      className="apple-input w-full px-3.5 py-2 text-sm text-ink placeholder:text-muted/60"
                    />
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => void handleSaveNote(lead)}
                      className="apple-press min-h-[44px] shrink-0 rounded-xl border border-line bg-subtle px-5 py-2 text-sm font-semibold text-ink hover:bg-line disabled:opacity-60"
                    >
                      Save Note
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-line pt-3.5">
                  <a
                    href={`tel:${lead.phone}`}
                    className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    <span>Call</span>
                  </a>
                  <a
                    href={buildWhatsAppUrl(lead.phone, waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
