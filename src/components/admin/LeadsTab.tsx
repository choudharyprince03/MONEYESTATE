import { useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Loader2,
  MessageCircle,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { adminUpdateLead } from '../../lib/api';
import { updateSocietyLeadStatus } from '../../lib/explorer/explorerApi';
import { downloadCsv, escapeCsvCell, generateLeadsCsv } from '../../lib/csv';
import { buildWhatsAppUrl } from '../../lib/format';
import { SegmentedControl } from '../ui/SegmentedControl';
import type { Lead, LeadStatus } from '../../types/database';
import type { SocietyLeadRecord, SocietyLeadStatus } from '../../types/explorer';

type LeadStatusFilter = 'ALL' | LeadStatus;
type SocietyLeadStatusFilter = 'ALL' | SocietyLeadStatus;
type LeadChannel = 'property' | 'society';

interface LeadsTabProps {
  leads: Lead[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onLeadsChange: (next: Lead[]) => void;
  societyLeads?: SocietyLeadRecord[];
  societyLeadsLoading?: boolean;
  societyLeadsError?: string | null;
  onRetrySocietyLeads?: () => void;
  onSocietyLeadsChange?: (next: SocietyLeadRecord[]) => void;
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

const SOCIETY_LEAD_STATUS_OPTIONS: SocietyLeadStatus[] = [
  'new',
  'contacted',
  'site_visit_scheduled',
  'closed',
  'archived',
];

const SOCIETY_LEAD_STATUS_BADGE: Record<SocietyLeadStatus, string> = {
  new: 'bg-accent/10 text-accent',
  contacted: 'bg-amber-100/90 text-amber-900',
  site_visit_scheduled: 'bg-purple-100/90 text-purple-900',
  closed: 'bg-emerald-100/90 text-emerald-900',
  archived: 'bg-line/80 text-muted',
};

function generateSocietyLeadsCsv(rows: SocietyLeadRecord[]): string {
  const headers = [
    'ID',
    'Name',
    'Phone',
    'Intent',
    'Societies',
    'Budget',
    'BHK',
    'Status',
    'Notes',
    'Board URL',
    'Created At',
  ];
  const headerRow = headers.map((h) => escapeCsvCell(h)).join(',');
  const dataRows = rows.map((row) =>
    [
      row.id,
      row.name,
      row.phone,
      row.intent,
      row.society_ids.join(', '),
      row.budget_label,
      row.bhk_pref,
      row.status,
      row.notes,
      row.source_url,
      row.created_at,
    ]
      .map((cell) => escapeCsvCell(cell))
      .join(','),
  );
  return [headerRow, ...dataRows].join('\r\n');
}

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
  societyLeads = [],
  societyLeadsLoading = false,
  societyLeadsError = null,
  onRetrySocietyLeads,
  onSocietyLeadsChange,
}: LeadsTabProps) {
  const [channel, setChannel] = useState<LeadChannel>('property');
  const [statusFilter, setStatusFilter] = useState<LeadStatusFilter>('ALL');
  const [societyFilter, setSocietyFilter] = useState<SocietyLeadStatusFilter>('ALL');
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [societyNotesDraft, setSocietyNotesDraft] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered =
    statusFilter === 'ALL' ? leads : leads.filter((l) => l.status === statusFilter);
  const filteredSociety =
    societyFilter === 'ALL'
      ? societyLeads
      : societyLeads.filter((l) => l.status === societyFilter);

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
    if (channel === 'society') {
      const csv = generateSocietyLeadsCsv(filteredSociety);
      downloadCsv(`moneyestate-society-leads-${today}.csv`, csv);
      return;
    }
    const csv = generateLeadsCsv(filtered);
    downloadCsv(`moneyestate-leads-${today}.csv`, csv);
  };

  const handleSocietyStatusChange = async (
    lead: SocietyLeadRecord,
    nextStatus: SocietyLeadStatus,
  ) => {
    setActionError(null);
    setSavingId(lead.id);
    try {
      await updateSocietyLeadStatus(lead.id, nextStatus);
      onSocietyLeadsChange?.(
        societyLeads.map((item) =>
          item.id === lead.id ? { ...item, status: nextStatus } : item,
        ),
      );
      setSavedId(lead.id);
      setTimeout(() => setSavedId((curr) => (curr === lead.id ? null : curr)), 2000);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to update society lead status.',
      );
    } finally {
      setSavingId(null);
    }
  };

  const handleSaveSocietyNote = async (lead: SocietyLeadRecord) => {
    setActionError(null);
    setSavingId(lead.id);
    const notes = societyNotesDraft[lead.id] ?? lead.notes;
    try {
      await updateSocietyLeadStatus(lead.id, lead.status, notes);
      onSocietyLeadsChange?.(
        societyLeads.map((item) =>
          item.id === lead.id ? { ...item, notes } : item,
        ),
      );
      setSavedId(lead.id);
      setTimeout(() => setSavedId((curr) => (curr === lead.id ? null : curr)), 2000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save note.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <SegmentedControl<LeadChannel>
        ariaLabel="Lead source type"
        value={channel}
        onChange={setChannel}
        rounded="2xl"
        className="w-full sm:w-auto"
        options={[
          { value: 'property', label: `Property Leads (${leads.length})` },
          { value: 'society', label: `Society Explorer (${societyLeads.length})` },
        ]}
      />

      {channel === 'property' ? (
        <>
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
        </>
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {(['ALL', ...SOCIETY_LEAD_STATUS_OPTIONS] as SocietyLeadStatusFilter[]).map(
                (filter) => {
                  const active = societyFilter === filter;
                  const label =
                    filter === 'ALL' ? 'All' : filter.replace(/_/g, ' ');
                  return (
                    <button
                      key={filter}
                      type="button"
                      onClick={() => setSocietyFilter(filter)}
                      className={`apple-press min-h-[44px] rounded-xl px-4 py-2 text-sm font-semibold capitalize transition ${
                        active
                          ? 'bg-accent text-white shadow-sm'
                          : 'border border-line bg-surface text-muted hover:text-ink'
                      }`}
                    >
                      {label}
                    </button>
                  );
                },
              )}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              disabled={filteredSociety.length === 0}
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

          {societyLeadsLoading ? (
            <div className="apple-card flex items-center justify-center rounded-2xl py-12 text-muted">
              <Loader2 className="mr-2 h-5 w-5 animate-spin text-accent" aria-hidden="true" />
              <span>Loading society explorer leads…</span>
            </div>
          ) : societyLeadsError ? (
            <div className="apple-card rounded-2xl p-6 text-center">
              <p className="mb-3 text-sm font-medium text-red-700">{societyLeadsError}</p>
              {onRetrySocietyLeads && (
                <button
                  type="button"
                  onClick={onRetrySocietyLeads}
                  className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              )}
            </div>
          ) : filteredSociety.length === 0 ? (
            <div className="apple-card rounded-2xl p-8 text-center">
              <p className="text-base font-semibold text-ink">No explorer leads yet</p>
              <p className="mt-1 text-sm text-muted">
                Shortlist &amp; site-visit requests submitted from /explore will appear here.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSociety.map((lead) => {
                const currentNote = societyNotesDraft[lead.id] ?? lead.notes;
                const isSaving = savingId === lead.id;
                const isSaved = savedId === lead.id;
                const waText = `Hi ${lead.name}, this is Vikas Singh from MoneyEstate regarding your Gurgaon Flat Finder shortlist (${lead.society_ids.join(', ') || 'Gurgaon'}).`;

                return (
                  <article key={lead.id} className="apple-card rounded-2xl p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="apple-title-2 text-base font-semibold text-ink">
                            {lead.name}
                          </h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${SOCIETY_LEAD_STATUS_BADGE[lead.status]}`}
                          >
                            {lead.status.replace(/_/g, ' ')}
                          </span>
                          <span className="rounded-full border border-line bg-subtle px-2.5 py-0.5 text-xs font-medium uppercase text-muted">
                            {lead.intent.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-accent">{lead.phone}</p>
                        {(lead.budget_label || lead.bhk_pref) && (
                          <p className="text-sm text-ink">
                            {[lead.bhk_pref, lead.budget_label].filter(Boolean).join(' · ')}
                          </p>
                        )}
                        {lead.society_ids.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {lead.society_ids.map((sid) => (
                              <span
                                key={sid}
                                className="rounded-full border border-softline bg-soft px-2.5 py-0.5 text-xs font-medium text-accent"
                              >
                                {sid}
                              </span>
                            ))}
                          </div>
                        )}
                        <p className="text-xs text-muted">
                          {formatTimestamp(lead.created_at)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <label htmlFor={`soc-lead-status-${lead.id}`} className="sr-only">
                          Status for {lead.name}
                        </label>
                        <select
                          id={`soc-lead-status-${lead.id}`}
                          value={lead.status}
                          disabled={isSaving}
                          onChange={(e) =>
                            void handleSocietyStatusChange(
                              lead,
                              e.target.value as SocietyLeadStatus,
                            )
                          }
                          className="apple-input min-h-[44px] px-3.5 py-2 text-sm font-semibold capitalize text-ink"
                        >
                          {SOCIETY_LEAD_STATUS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt.replace(/_/g, ' ')}
                            </option>
                          ))}
                        </select>
                        {isSaved && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-accent">
                            <Check className="h-4 w-4" aria-hidden="true" />
                            Saved
                          </span>
                        )}
                      </div>
                    </div>

                    {lead.source_url && (
                      <a
                        href={lead.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent hover:underline"
                      >
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Open shared board link</span>
                      </a>
                    )}

                    <div className="mt-3.5 space-y-2">
                      <label
                        htmlFor={`soc-lead-note-${lead.id}`}
                        className="block text-xs font-semibold uppercase tracking-wide text-muted"
                      >
                        Private Notes
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        <textarea
                          id={`soc-lead-note-${lead.id}`}
                          rows={2}
                          value={currentNote}
                          onChange={(e) =>
                            setSocietyNotesDraft((prev) => ({
                              ...prev,
                              [lead.id]: e.target.value,
                            }))
                          }
                          placeholder="Add follow-up notes, preferred societies, or visit date…"
                          className="apple-input w-full px-3.5 py-2 text-sm text-ink placeholder:text-muted/60"
                        />
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleSaveSocietyNote(lead)}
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
        </>
      )}
    </div>
  );
}
