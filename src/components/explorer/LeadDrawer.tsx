import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, MessageCircle, X } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { submitSocietyLead } from '../../lib/explorer/explorerApi';
import { buildWhatsAppUrl } from '../../lib/format';
import { leadFormSchema } from '../../lib/validators';
import type {
  ExplorerFilters,
  LeadIntent,
  SocietyWithConfigs,
} from '../../types/explorer';

export interface LeadDrawerProps {
  open: boolean;
  societies: SocietyWithConfigs[];
  defaultIntent?: LeadIntent;
  filters: ExplorerFilters;
  onClose: () => void;
}

const INTENT_OPTIONS: ReadonlyArray<{ value: LeadIntent; label: string }> = [
  { value: 'site_visit', label: 'Site Visit' },
  { value: 'off_market', label: 'Off-Market Units' },
  { value: 'price_sheet', label: 'Floor Plans & Quotes' },
  { value: 'buy', label: 'Buy Advisory' },
  { value: 'rent', label: 'Rent Inquiry' },
];

function formatBudgetLabel(filters: ExplorerFilters): string {
  const unit = filters.mode === 'rent' ? 'K/mo' : 'Cr';
  if (filters.budgetMin !== null && filters.budgetMax !== null) {
    return `₹${filters.budgetMin}–${filters.budgetMax} ${unit}`;
  }
  if (filters.budgetMax !== null) {
    return `Up to ₹${filters.budgetMax} ${unit}`;
  }
  if (filters.budgetMin !== null) {
    return `₹${filters.budgetMin}+ ${unit}`;
  }
  return filters.mode === 'rent' ? 'Flexible Rent' : 'Flexible Buy';
}

export function LeadDrawer({
  open,
  societies,
  defaultIntent = 'site_visit',
  filters,
  onClose,
}: LeadDrawerProps) {
  const { settings } = useSettings();
  const [intent, setIntent] = useState<LeadIntent>(defaultIntent);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setIntent(defaultIntent);
      setErrorMessage(null);
      setSubmittedName(null);
    }
  }, [open, defaultIntent]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const societyIds = societies.map((s) => s.id);
  const budgetLabel = formatBudgetLabel(filters);
  const bhkPref =
    filters.bhk.length > 0 ? `${filters.bhk.join(', ')} BHK` : 'Any BHK';

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsed = leadFormSchema.safeParse({
      name,
      phone,
      message: '',
      honeypot,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ??
          'Please enter a valid name and 10-digit phone number.',
      );
      return;
    }

    setSubmitting(true);
    try {
      await submitSocietyLead({
        society_ids: societyIds,
        intent,
        budget_label: budgetLabel,
        bhk_pref: bhkPref,
        name: parsed.data.name,
        phone: parsed.data.phone,
        honeypot: parsed.data.honeypot,
        filter_context: {
          mode: filters.mode,
          preset: filters.preset,
          corridors: filters.corridors,
          smallestBedroomMinSqft: filters.smallestBedroomMinSqft,
          waterlogging: filters.waterlogging,
        },
        source_url: window.location.href,
      });
      setSubmittedName(parsed.data.name);
      setName('');
      setPhone('');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to submit right now. Please chat on WhatsApp directly.';
      setErrorMessage(
        msg.toLowerCase().includes('rate limit')
          ? 'Too many requests from this number. Please message us directly on WhatsApp.'
          : msg,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappPhone = settings.whatsapp || settings.phone || '919811000000';
  const societyNames =
    societies.length > 0
      ? societies
          .slice(0, 5)
          .map((s) => s.name)
          .join(', ')
      : 'Gurgaon societies matching my filters';
  const waText = `Hi MoneyEstate Desk, I'm ${submittedName ?? 'exploring Gurgaon'} (${intent.replace(/_/g, ' ')}). Interested in: ${societyNames}. Budget: ${budgetLabel}, ${bhkPref}. Board: ${window.location.href}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Request floor plans or site visit"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="apple-card dialog-in w-full max-w-md rounded-b-none p-5 sm:rounded-2xl sm:p-6"
        style={{ paddingBottom: 'max(1.25rem, env(safe-area-inset-bottom))' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-normal text-ink">
              MoneyEstate <em className="t-em">Desk</em>
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              {societies.length > 0
                ? `${societies.length} ${societies.length === 1 ? 'society' : 'societies'} selected · ${bhkPref} · ${budgetLabel}`
                : `Matching ${bhkPref} · ${budgetLabel}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="apple-press inline-flex h-9 w-9 items-center justify-center rounded-full border border-line bg-subtle text-muted [@media(hover:hover)_and_(pointer:fine)]:hover:text-ink"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {submittedName ? (
          <div
            role="status"
            className="mt-5 rounded-2xl border border-softline bg-soft p-5"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-accent"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-ink">
                  Shared — MoneyEstate Desk will WhatsApp your floor plans shortly
                </p>
                <p className="mt-1 text-xs text-muted">
                  Thank you, {submittedName}. You can also jump straight into
                  WhatsApp below.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <a
                    href={buildWhatsAppUrl(whatsappPhone, waText)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn--primary min-h-[40px] px-4 text-xs"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span>Chat on WhatsApp Now</span>
                  </a>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn btn--secondary min-h-[40px] px-4 text-xs"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Intent Chips */}
            <div>
              <span className="text-xs font-semibold text-muted">
                What do you need?
              </span>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {INTENT_OPTIONS.map((opt) => {
                  const active = intent === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setIntent(opt.value)}
                      className={`apple-press rounded-full border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? 'border-accent bg-accent text-white'
                          : 'border-line bg-subtle text-ink'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Two Required Fields (16px minimum to prevent iOS Safari zoom) */}
            <label className="block">
              <span className="text-xs font-semibold text-ink">Your Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rohan Mehta"
                autoComplete="name"
                className="apple-input mt-1 h-11 w-full px-3 text-base text-ink placeholder:text-muted"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-ink">
                WhatsApp / Mobile Number
              </span>
              <input
                type="tel"
                inputMode="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98110 XXXXX"
                autoComplete="tel"
                enterKeyHint="send"
                className="apple-input mt-1 h-11 w-full px-3 text-base tabular-nums text-ink placeholder:text-muted"
              />
            </label>

            {/* Hidden Honeypot */}
            <input
              type="text"
              name="company_website"
              tabIndex={-1}
              autoComplete="off"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            {errorMessage ? (
              <p role="alert" className="text-xs font-medium text-red-700">
                {errorMessage}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <a
                href={buildWhatsAppUrl(whatsappPhone, waText)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn--secondary min-h-[44px] flex-1 px-3 text-xs"
              >
                <MessageCircle className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>WhatsApp Directly</span>
              </a>
              <button
                type="submit"
                disabled={submitting}
                className="btn btn--primary min-h-[44px] flex-1 px-4 text-xs"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Sending…</span>
                  </>
                ) : (
                  <span>Send Request</span>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
