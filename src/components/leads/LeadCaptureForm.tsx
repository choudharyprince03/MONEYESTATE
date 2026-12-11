import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { createLead } from '../../lib/api';
import { buildWhatsAppUrl } from '../../lib/format';
import { leadFormSchema } from '../../lib/validators';
import type { LeadSource } from '../../types/database';

export interface LeadCaptureFormProps {
  source: LeadSource;
  propertyId?: string | null;
  propertyTitle?: string | null;
  submitLabel?: string;
  defaultMessage?: string;
  onSuccess?: () => void;
}

export function LeadCaptureForm({
  source,
  propertyId = null,
  propertyTitle = null,
  submitLabel = 'Request Callback',
  defaultMessage = '',
  onSuccess,
}: LeadCaptureFormProps) {
  const { settings } = useSettings();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState(defaultMessage);
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submittedName, setSubmittedName] = useState('');

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsed = leadFormSchema.safeParse({
      name,
      phone,
      message,
      honeypot,
    });

    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message;
      setErrorMessage(firstIssue ?? 'Please check your details and try again.');
      return;
    }

    setSubmitting(true);
    try {
      await createLead({
        name: parsed.data.name,
        phone: parsed.data.phone,
        message: parsed.data.message,
        source,
        property_id: propertyId,
        property_title: propertyTitle,
        honeypot: parsed.data.honeypot,
      });
      setSubmittedName(parsed.data.name);
      setSubmitted(true);
      setName('');
      setPhone('');
      setMessage('');
      onSuccess?.();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to submit inquiry right now. Please call or WhatsApp us.';
      if (msg.toLowerCase().includes('rate limit')) {
        setErrorMessage(
          'Too many inquiries from this phone number. Please WhatsApp or call us directly.',
        );
      } else {
        setErrorMessage(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    const whatsappPhone = settings.whatsapp || settings.phone || '919811000000';
    const whatsappText = propertyTitle
      ? `Hi ${settings.director_name ?? 'Vikas'}, I just submitted an inquiry on MoneyEstate for "${propertyTitle}" (Name: ${submittedName}).`
      : `Hi ${settings.director_name ?? 'Vikas'}, I just requested a callback on MoneyEstate (Name: ${submittedName}).`;

    return (
      <div
        role="status"
        className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-emerald-950"
      >
        <div className="flex items-start gap-3">
          <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
          <div className="space-y-3">
            <div>
              <h3 className="text-base font-semibold text-emerald-900">
                Inquiry Received
              </h3>
              <p className="mt-1 text-sm text-emerald-800">
                Thank you, {submittedName}. Our advisory team will call you
                shortly.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={buildWhatsAppUrl(whatsappPhone, whatsappText)}
                target="_blank"
                rel="noopener noreferrer"
                className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp Now
              </a>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="apple-press min-h-[44px] rounded-xl px-3 py-2 text-sm font-medium text-emerald-900 underline underline-offset-4 hover:text-emerald-950"
              >
                Send another inquiry
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {errorMessage}
        </div>
      )}

      {/* Offscreen honeypot field for spam bots */}
      <div className="sr-only" aria-hidden="true">
        <label htmlFor={`website_url_${source}`}>Website URL</label>
        <input
          id={`website_url_${source}`}
          name="website_url"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div>
        <label
          htmlFor={`lead_name_${source}`}
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Full Name <span className="text-red-600">*</span>
        </label>
        <input
          id={`lead_name_${source}`}
          name="name"
          type="text"
          required
          autoComplete="name"
          placeholder="e.g., Rohit Sharma"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="apple-input min-h-[44px] w-full px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/65"
        />
      </div>

      <div>
        <label
          htmlFor={`lead_phone_${source}`}
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Phone / WhatsApp Number <span className="text-red-600">*</span>
        </label>
        <input
          id={`lead_phone_${source}`}
          name="phone"
          type="tel"
          required
          autoComplete="tel"
          placeholder="e.g., 98110 12345"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="apple-input min-h-[44px] w-full px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/65"
        />
      </div>

      <div>
        <label
          htmlFor={`lead_message_${source}`}
          className="mb-1.5 block text-sm font-medium text-ink"
        >
          Message <span className="text-xs text-muted">(Optional)</span>
        </label>
        <textarea
          id={`lead_message_${source}`}
          name="message"
          rows={3}
          placeholder="Preferred sector, budget, or visit timing..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="apple-input min-h-[88px] w-full px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/65"
        />
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="apple-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
      >
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {submitting ? 'Submitting...' : submitLabel}
      </button>
    </form>
  );
}
