import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { adminDeleteSampleProperties, adminUpdateSettings } from '../../lib/api';
import { siteSettingsSchema } from '../../lib/validators';

interface SettingsTabProps {
  sampleCount: number;
  onSamplesCleared: () => void;
}

export function SettingsTab({ sampleCount, onSamplesCleared }: SettingsTabProps) {
  const { settings, refreshSettings } = useSettings();

  const [businessName, setBusinessName] = useState(settings.business_name ?? 'MoneyEstate');
  const [directorName, setDirectorName] = useState(settings.director_name ?? 'Vikas Singh');
  const [phone, setPhone] = useState(settings.phone ?? '');
  const [whatsapp, setWhatsapp] = useState(settings.whatsapp ?? '');
  const [email, setEmail] = useState(settings.email ?? '');
  const [officeAddress, setOfficeAddress] = useState(settings.office_address ?? '');
  const [businessHours, setBusinessHours] = useState(settings.business_hours ?? '');
  const [reraNote, setReraNote] = useState(settings.rera_note ?? '');

  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [confirmClearSamples, setConfirmClearSamples] = useState(false);
  const [clearingSamples, setClearingSamples] = useState(false);
  const [samplesClearedMsg, setSamplesClearedMsg] = useState<string | null>(null);

  useEffect(() => {
    setBusinessName(settings.business_name ?? 'MoneyEstate');
    setDirectorName(settings.director_name ?? 'Vikas Singh');
    setPhone(settings.phone ?? '');
    setWhatsapp(settings.whatsapp ?? '');
    setEmail(settings.email ?? '');
    setOfficeAddress(settings.office_address ?? '');
    setBusinessHours(settings.business_hours ?? '');
    setReraNote(settings.rera_note ?? '');
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(false);

    const parsed = siteSettingsSchema.safeParse({
      business_name: businessName,
      director_name: directorName,
      phone,
      whatsapp,
      email,
      office_address: officeAddress,
      business_hours: businessHours,
      rera_note: reraNote.trim() ? reraNote.trim() : null,
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check the settings fields.');
      return;
    }

    setSaving(true);
    try {
      await adminUpdateSettings(parsed.data);
      await refreshSettings();
      setSavedBanner(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save site settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearSamples = async () => {
    setError(null);
    setClearingSamples(true);
    try {
      await adminDeleteSampleProperties();
      onSamplesCleared();
      setConfirmClearSamples(false);
      setSamplesClearedMsg('All sample listings have been removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove sample listings.');
    } finally {
      setClearingSamples(false);
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit}
        className="apple-card space-y-5 rounded-2xl p-5 sm:p-7"
        noValidate
      >
        <div>
          <h2 className="apple-title-2 text-lg font-semibold text-ink">
            Business &amp; Contact Details
          </h2>
          <p className="mt-1 text-sm text-muted">
            Updates your public header, footer, WhatsApp links, and Contact page.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}

        {savedBanner && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/90 px-4 py-3 text-sm font-semibold text-emerald-800"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Settings saved and published to the website.</span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="set-business"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Business Name
            </label>
            <input
              id="set-business"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="set-director"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Director Name
            </label>
            <input
              id="set-director"
              type="text"
              value={directorName}
              onChange={(e) => setDirectorName(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="set-phone"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Call Phone Number
            </label>
            <input
              id="set-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="set-whatsapp"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              WhatsApp Number (with country code)
            </label>
            <input
              id="set-whatsapp"
              type="tel"
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="set-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Contact Email
            </label>
            <input
              id="set-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>

          <div>
            <label
              htmlFor="set-hours"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Business Hours
            </label>
            <input
              id="set-hours"
              type="text"
              value={businessHours}
              onChange={(e) => setBusinessHours(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="set-address"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Office Address
            </label>
            <input
              id="set-address"
              type="text"
              value={officeAddress}
              onChange={(e) => setOfficeAddress(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="set-rera"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              RERA / Advisory Note
            </label>
            <input
              id="set-rera"
              type="text"
              value={reraNote}
              onChange={(e) => setReraNote(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="apple-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          <span>Save Settings</span>
        </button>
      </form>

      {/* Sample Data Cleanup */}
      <div className="apple-card rounded-2xl p-5 sm:p-7">
        <h2 className="apple-title-2 text-lg font-semibold text-ink">
          Sample Data Cleanup
        </h2>
        <p className="mt-1 text-sm text-muted">
          Currently {sampleCount} sample {sampleCount === 1 ? 'listing' : 'listings'} on the
          website. Remove demo listings in one tap when you are ready to go live.
        </p>

        {samplesClearedMsg && (
          <p className="mt-3 text-sm font-semibold text-emerald-700">{samplesClearedMsg}</p>
        )}

        <div className="mt-4">
          {confirmClearSamples ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={clearingSamples}
                onClick={() => void handleClearSamples()}
                className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-red-600 px-5 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {clearingSamples && (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                <span>Yes, Remove All Sample Listings</span>
              </button>
              <button
                type="button"
                disabled={clearingSamples}
                onClick={() => setConfirmClearSamples(false)}
                className="apple-press min-h-[44px] rounded-xl border border-line bg-surface px-5 py-2 text-sm font-semibold text-muted hover:text-ink"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={sampleCount === 0}
              onClick={() => setConfirmClearSamples(true)}
              className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-red-200 bg-red-50/90 px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Remove All Sample Listings</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
