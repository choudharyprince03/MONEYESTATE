import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2, MessageCircle } from 'lucide-react';
import { DocumentHead } from '../components/seo/DocumentHead';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { useSettings } from '../contexts/SettingsContext';
import { createLead } from '../lib/api';
import { buildWhatsAppUrl, formatIndianPrice } from '../lib/format';
import { sellPropertyFormSchema } from '../lib/validators';
import type { AreaUnit, PropertyType } from '../types/database';

const INTENT_OPTIONS = [
  { label: 'Sell Property', value: 'SELL' },
  { label: 'Rent Out Property', value: 'RENT_OUT' },
] as const;

export default function SellProperty() {
  const { settings } = useSettings();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [sector, setSector] = useState('');
  const [intent, setIntent] = useState<'SELL' | 'RENT_OUT'>('SELL');
  const [propertyType, setPropertyType] = useState<PropertyType>('RESIDENTIAL');
  const [areaSize, setAreaSize] = useState('');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sq.ft');
  const [expectedPrice, setExpectedPrice] = useState('');
  const [details, setDetails] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submittedName, setSubmittedName] = useState('');

  const parsedExpectedPrice = Number(expectedPrice);
  const showPricePreview =
    expectedPrice.trim().length > 0 &&
    Number.isFinite(parsedExpectedPrice) &&
    parsedExpectedPrice > 0;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);

    const parsed = sellPropertyFormSchema.safeParse({
      name,
      phone,
      sector,
      propertyType,
      areaSize,
      areaUnit,
      expectedPriceInr: expectedPrice.trim() ? expectedPrice : undefined,
      message: details,
      honeypot,
    });

    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ??
          'Please check the highlighted fields and try again.',
      );
      return;
    }

    const intentLabel = intent === 'SELL' ? 'Sell Property' : 'Rent Out Property';
    const priceLabel = parsed.data.expectedPriceInr
      ? formatIndianPrice(
          parsed.data.expectedPriceInr,
          intent === 'RENT_OUT' ? 'RENT' : 'BUY',
        )
      : 'Not specified';

    const compiledMessage = [
      `Intent: ${intentLabel}`,
      `Sector/Locality: ${parsed.data.sector}`,
      `Property Type: ${parsed.data.propertyType}`,
      `Area: ${parsed.data.areaSize} ${parsed.data.areaUnit}`,
      `Expected Price: ${priceLabel}`,
      parsed.data.message ? `Details: ${parsed.data.message}` : null,
    ]
      .filter(Boolean)
      .join(' | ');

    setSubmitting(true);
    try {
      await createLead({
        name: parsed.data.name,
        phone: parsed.data.phone,
        message: compiledMessage,
        source: 'SELL_PAGE',
        honeypot: parsed.data.honeypot,
      });
      setSubmittedName(parsed.data.name);
      setSubmitted(true);
      setName('');
      setPhone('');
      setSector('');
      setAreaSize('');
      setExpectedPrice('');
      setDetails('');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to submit property details right now. Please call or WhatsApp us.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsapp = settings.whatsapp ?? settings.phone ?? '919811000000';

  return (
    <div className="bg-subtle text-ink">
      <DocumentHead
        title="Sell or Lease Your Property in Gurugram | MoneyEstate"
        description="List your Gurugram home, builder floor, plot, or commercial property with MoneyEstate for serious, verified buyers and tenants."
        canonicalPath="/sell"
      />

      <header className="mx-auto max-w-3xl px-4 pb-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <h1 className="t-hero">Sell or lease</h1>
        <p className="mt-6 text-lg text-muted">
          Share a few details. {settings.director_name ?? 'Vikas Singh'} will call you.
        </p>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {submitted ? (
          <div
            role="status"
            className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950 shadow-sm sm:p-8"
          >
            <div className="flex items-start gap-3.5">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-700" />
              <div className="space-y-4">
                <div>
                  <h2 className="apple-title-2 text-xl text-emerald-950">
                    Property Details Received
                  </h2>
                  <p className="mt-1.5 text-base leading-relaxed text-emerald-900">
                    Thank you, {submittedName}. Our advisory team will review your
                    property details and call you shortly.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <a
                    href={buildWhatsAppUrl(
                      whatsapp,
                      `Hi ${settings.director_name ?? 'Vikas'}, I just submitted my property details on MoneyEstate (Name: ${submittedName}).`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Share Photos on WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="apple-press min-h-[44px] rounded-xl border border-emerald-300 bg-surface px-5 py-2.5 text-sm font-semibold text-emerald-950 hover:bg-emerald-100"
                  >
                    Submit Another Property
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="apple-card space-y-6 rounded-2xl border border-line bg-surface p-6 sm:p-10"
          >
            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              >
                {errorMessage}
              </div>
            )}

            {/* Honeypot */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor="sell_website_url">Website URL</label>
              <input
                id="sell_website_url"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {/* Intent */}
            <div>
              <span className="mb-2 block text-sm font-semibold text-ink">
                I want to
              </span>
              <SegmentedControl
                ariaLabel="Property intent"
                rounded="full"
                className="w-full"
                value={intent}
                onChange={setIntent}
                options={INTENT_OPTIONS}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sell_name"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Your Name <span className="text-red-700">*</span>
                </label>
                <input
                  id="sell_name"
                  type="text"
                  required
                  placeholder="e.g., Rajesh Verma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink placeholder:text-muted/80"
                />
              </div>

              <div>
                <label
                  htmlFor="sell_phone"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Phone / WhatsApp Number{' '}
                  <span className="text-red-700">*</span>
                </label>
                <input
                  id="sell_phone"
                  type="tel"
                  required
                  placeholder="e.g., 98110 12345"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink placeholder:text-muted/80"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="sell_sector"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Sector / Locality <span className="text-red-700">*</span>
                </label>
                <input
                  id="sell_sector"
                  type="text"
                  required
                  placeholder="e.g., Sector 45, Gurugram"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink placeholder:text-muted/80"
                />
              </div>

              <div>
                <label
                  htmlFor="sell_property_type"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Property Type
                </label>
                <select
                  id="sell_property_type"
                  value={propertyType}
                  onChange={(e) =>
                    setPropertyType(e.target.value as PropertyType)
                  }
                  className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink"
                >
                  <option value="RESIDENTIAL">Residential Apartment</option>
                  <option value="BUILDER_FLOOR">Builder Floor</option>
                  <option value="PLOT">Plot / Land</option>
                  <option value="COMMERCIAL">Commercial Space</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="sell_area_size"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Area Size <span className="text-red-700">*</span>
                </label>
                <input
                  id="sell_area_size"
                  type="number"
                  min="1"
                  required
                  placeholder="e.g., 2400"
                  value={areaSize}
                  onChange={(e) => setAreaSize(e.target.value)}
                  className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink placeholder:text-muted/80"
                />
              </div>

              <div>
                <label
                  htmlFor="sell_area_unit"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Unit
                </label>
                <select
                  id="sell_area_unit"
                  value={areaUnit}
                  onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
                  className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink"
                >
                  <option value="sq.ft">sq.ft</option>
                  <option value="sq.yd">sq.yd</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="sell_expected_price"
                  className="mb-1.5 block text-sm font-medium text-ink"
                >
                  Expected Price (₹){' '}
                  <span className="text-xs font-normal text-muted">
                    (Optional)
                  </span>
                </label>
                <input
                  id="sell_expected_price"
                  type="number"
                  min="1"
                  placeholder="e.g., 35000000"
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(e.target.value)}
                  className="apple-input min-h-[44px] w-full px-3.5 text-sm text-ink placeholder:text-muted/80"
                />
                {showPricePreview && (
                  <p className="mt-1.5 text-xs font-semibold tabular-nums text-accent">
                    {formatIndianPrice(
                      parsedExpectedPrice,
                      intent === 'RENT_OUT' ? 'RENT' : 'BUY',
                    )}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="sell_details"
                className="mb-1.5 block text-sm font-medium text-ink"
              >
                Additional Details{' '}
                <span className="text-xs font-normal text-muted">
                  (Optional)
                </span>
              </label>
              <textarea
                id="sell_details"
                rows={3}
                placeholder="Floor number, facing, furnishing, or preferred time to call..."
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                className="apple-input min-h-[96px] w-full px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/80"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="apple-press inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? 'Submitting...' : 'Submit Property for Valuation'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
