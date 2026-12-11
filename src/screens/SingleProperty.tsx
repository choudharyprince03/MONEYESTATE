import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  PlayCircle,
  RefreshCw,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { LeadCaptureForm } from '../components/leads/LeadCaptureForm';
import { RequestVisitModal } from '../components/leads/RequestVisitModal';
import { PhotoGallery } from '../components/property/PhotoGallery';
import { PropertyCard } from '../components/property/PropertyCard';
import { StickyContactBar } from '../components/property/StickyContactBar';
import { DocumentHead } from '../components/seo/DocumentHead';
import { useSettings } from '../contexts/SettingsContext';
import { getPropertyBySlugOrId, listPublishedProperties } from '../lib/api';
import {
  buildWhatsAppUrl,
  formatArea,
  formatIndianPrice,
  formatPricePerArea,
  resolvePropertyPhotoUrl,
} from '../lib/format';
import type { Property, PropertyType } from '../types/database';

const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  RESIDENTIAL: 'Residential Apartment',
  COMMERCIAL: 'Commercial Space',
  PLOT: 'Residential Plot',
  BUILDER_FLOOR: 'Builder Floor',
};

export default function SingleProperty() {
  const { slug } = useParams<{ slug: string }>();
  const { settings } = useSettings();

  const [property, setProperty] = useState<Property | null>(null);
  const [similar, setSimilar] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [visitModalOpen, setVisitModalOpen] = useState(false);

  const loadProperty = useCallback(async () => {
    if (!slug) {
      setProperty(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const found = await getPropertyBySlugOrId(slug);
      setProperty(found);

      if (found) {
        const all = await listPublishedProperties();
        const others = all.filter((item) => item.id !== found.id);
        const sameSector = others.filter(
          (item) => item.sector.toLowerCase() === found.sector.toLowerCase(),
        );
        const combined = [
          ...sameSector,
          ...others.filter(
            (item) => item.sector.toLowerCase() !== found.sector.toLowerCase(),
          ),
        ];
        setSimilar(combined.slice(0, 3));
      } else {
        setSimilar([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not load property details.',
      );
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadProperty();
  }, [loadProperty]);

  const phone = (settings.phone ?? '+919811000000').replace(/\s+/g, '');
  const whatsapp = settings.whatsapp ?? phone;
  const director = settings.director_name ?? 'Vikas Singh';

  const jsonLd = useMemo(() => {
    if (!property) return undefined;
    return {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: property.title,
      description: property.description,
      image: resolvePropertyPhotoUrl(property.images[0]),
      offers: {
        '@type': 'Offer',
        price: property.price_amount,
        priceCurrency: 'INR',
      },
      address: {
        '@type': 'PostalAddress',
        addressLocality: `${property.sector}, ${property.location}`,
        addressRegion: 'Haryana',
        addressCountry: 'IN',
      },
    };
  }, [property]);

  if (loading) {
    return (
      <div className="min-h-screen bg-subtle pb-24 pt-6 sm:pt-8 lg:pb-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="h-11 w-36 animate-pulse rounded-xl bg-surface" />
          <div className="mt-5 space-y-3 border-b border-line pb-6">
            <div className="h-6 w-28 animate-pulse rounded-full bg-surface" />
            <div className="h-9 w-3/4 animate-pulse rounded-xl bg-surface" />
            <div className="h-5 w-1/2 animate-pulse rounded-xl bg-surface" />
          </div>
          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-8">
              <div className="aspect-video w-full animate-pulse rounded-2xl bg-surface" />
              <div className="h-44 animate-pulse rounded-2xl bg-surface" />
              <div className="h-56 animate-pulse rounded-2xl bg-surface" />
            </div>
            <div className="hidden lg:col-span-4 lg:block">
              <div className="h-96 animate-pulse rounded-2xl bg-surface" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-subtle px-4 py-16 text-center sm:px-6">
        <div
          role="alert"
          className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-8"
        >
          <h1 className="apple-title-2 text-xl text-red-900">
            Unable to load property
          </h1>
          <p className="mt-2 text-base text-red-800">{error}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => void loadProperty()}
              className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white"
            >
              <RefreshCw className="h-4 w-4" />
              Try Again
            </button>
            <Link
              to="/listings"
              className="apple-press inline-flex min-h-[44px] items-center rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink"
            >
              Back to Listings
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="min-h-screen bg-subtle px-4 py-16 text-center sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-line bg-surface p-10">
          <DocumentHead
            title="Property Not Found | MoneyEstate"
            description="This Gurugram property listing is no longer available."
          />
          <h1 className="apple-title-1 text-ink">Property Not Found</h1>
          <p className="mt-2 text-base text-muted">
            This listing may have been sold or removed. Browse our latest
            verified Gurugram properties.
          </p>
          <Link
            to="/listings"
            className="apple-press mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Listings
          </Link>
        </div>
      </div>
    );
  }

  const formattedPrice = formatIndianPrice(
    property.price_amount,
    property.transaction_type,
  );
  const rateBadge = formatPricePerArea(
    property.price_amount,
    property.area_size,
    property.area_unit,
    property.transaction_type,
  );
  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : '';
  const shareUrl = `https://wa.me/?text=${encodeURIComponent(
    `Check out ${property.title} (${formattedPrice}) in ${property.sector}, Gurugram on MoneyEstate: ${currentUrl}`,
  )}`;
  const inquiryUrl = buildWhatsAppUrl(
    whatsapp,
    `Hi ${director}, I am interested in "${property.title}" (${formattedPrice}) in ${property.sector}. ${currentUrl}`,
  );

  return (
    <div className="min-h-screen bg-subtle pb-24 pt-6 text-ink sm:pt-8 lg:pb-16">
      <DocumentHead
        title={`${property.title} | ${property.sector} | MoneyEstate`}
        description={`${formattedPrice} — ${property.title} in ${property.sector}, ${property.location}. ${property.description.slice(0, 140)}`}
        canonicalPath={`/property/${property.slug}`}
        ogImage={resolvePropertyPhotoUrl(property.images[0])}
        ogType="article"
        jsonLd={jsonLd}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="mb-5">
          <Link
            to="/listings"
            className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink shadow-xs transition hover:border-accent"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Listings
          </Link>
        </nav>

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-line pb-6 md:flex-row md:items-end">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent px-3.5 py-1 text-xs font-semibold text-white">
                {property.transaction_type === 'RENT' ? 'For Rent' : 'For Sale'}
              </span>
              {property.rera_id && (
                <span className="inline-flex items-center gap-1 rounded-full border border-softline bg-soft px-3 py-1 text-xs font-semibold text-accent">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  RERA Verified
                </span>
              )}
              {property.status === 'SOLD' && (
                <span className="rounded-full bg-red-700 px-3.5 py-1 text-xs font-semibold text-white">
                  Sold
                </span>
              )}
              {property.is_sample && (
                <span className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
                  Sample Listing
                </span>
              )}
            </div>
            <h1 className="apple-title-1 text-ink">{property.title}</h1>
            <p className="flex items-center gap-1.5 text-base text-muted">
              <MapPin
                className="h-4 w-4 shrink-0 text-accent"
                aria-hidden="true"
              />
              <span>
                {property.sector}, {property.location}
              </span>
            </p>
          </div>

          <div className="flex flex-col items-start gap-2.5 md:items-end">
            <div className="flex flex-wrap items-baseline gap-2.5 md:justify-end">
              <p className="tabular-nums text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {formattedPrice}
              </p>
              {rateBadge && (
                <span className="tabular-nums rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted">
                  {rateBadge}
                </span>
              )}
            </div>
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink shadow-xs transition hover:border-accent"
            >
              <Share2 className="h-4 w-4 text-emerald-700" />
              Share on WhatsApp
            </a>
          </div>
        </div>

        {/* Main 2-Column Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-8 lg:col-span-8">
            <PhotoGallery images={property.images} title={property.title} />

            {/* Bento Specs Grid */}
            <section
              aria-label="Property specifications"
              className="grid grid-cols-2 gap-3 rounded-2xl border border-line bg-surface p-4 sm:grid-cols-3 sm:p-5"
            >
              {property.bedrooms > 0 && (
                <div className="rounded-xl border border-line bg-subtle p-3.5">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <BedDouble className="h-4 w-4 text-accent" />
                    Bedrooms
                  </span>
                  <p className="tabular-nums mt-1 text-base font-semibold text-ink">
                    {property.bedrooms} BHK
                  </p>
                </div>
              )}
              {property.bathrooms > 0 && (
                <div className="rounded-xl border border-line bg-subtle p-3.5">
                  <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                    <Bath className="h-4 w-4 text-accent" />
                    Bathrooms
                  </span>
                  <p className="tabular-nums mt-1 text-base font-semibold text-ink">
                    {property.bathrooms}
                  </p>
                </div>
              )}
              <div className="rounded-xl border border-line bg-subtle p-3.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Maximize2 className="h-4 w-4 text-accent" />
                  Area
                </span>
                <p className="tabular-nums mt-1 text-base font-semibold text-ink">
                  {formatArea(property.area_size, property.area_unit)}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-subtle p-3.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Building2 className="h-4 w-4 text-accent" />
                  Property Type
                </span>
                <p className="mt-1 text-base font-semibold text-ink">
                  {PROPERTY_TYPE_LABELS[property.property_type]}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-subtle p-3.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                  <Calendar className="h-4 w-4 text-accent" />
                  Possession
                </span>
                <p className="mt-1 text-base font-semibold text-ink">
                  {property.possession_status}
                </p>
              </div>
              {property.rera_id && (
                <div className="rounded-xl border border-softline bg-soft p-3.5">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-accent">
                    <ShieldCheck className="h-4 w-4" />
                    RERA ID
                  </span>
                  <p className="mt-1 break-all text-sm font-semibold text-ink">
                    {property.rera_id}
                  </p>
                </div>
              )}
            </section>

            {/* External Video Tour Card (no autoplay) */}
            {property.video_url && (
              <section className="apple-card rounded-2xl p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <PlayCircle className="h-8 w-8 shrink-0 text-accent" />
                    <div>
                      <h2 className="apple-title-2 text-base text-ink">
                        Property Video Tour Available
                      </h2>
                      <p className="text-sm text-muted">
                        Watch the walkthrough video in a new tab.
                      </p>
                    </div>
                  </div>
                  <a
                    href={property.video_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
                  >
                    Watch Video Tour
                    <ExternalLink className="h-4 w-4" />
                  </a>
                </div>
              </section>
            )}

            {/* Description */}
            <section className="apple-card rounded-2xl p-6 sm:p-7">
              <h2 className="apple-title-2 text-xl text-ink">
                About This Property
              </h2>
              <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-muted">
                {property.description}
              </p>
            </section>

            {/* Amenities */}
            {property.amenities.length > 0 && (
              <section className="apple-card rounded-2xl p-6 sm:p-7">
                <h2 className="apple-title-2 text-xl text-ink">
                  Key Features &amp; Amenities
                </h2>
                <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {property.amenities.map((amenity) => (
                    <li
                      key={amenity}
                      className="flex items-center gap-2.5 text-base text-ink"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                      <span>{amenity}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>

          {/* Desktop Sticky Inquiry Card */}
          <aside className="lg:col-span-4">
            <div className="apple-card sticky top-24 space-y-5 rounded-2xl p-6">
              <div className="border-b border-line pb-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                  {director} • Principal Advisor
                </p>
                <h2 className="apple-title-2 mt-1 text-lg text-ink">
                  Interested in this property?
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Speak directly with our Gurugram advisory desk or request a
                  private site visit.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <a
                  href={`tel:${phone}`}
                  className="apple-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-sm font-semibold text-white transition hover:bg-accent-hover"
                >
                  <Phone className="h-4 w-4" />
                  Call Now
                </a>
                <a
                  href={inquiryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="apple-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              </div>

              <button
                type="button"
                onClick={() => setVisitModalOpen(true)}
                className="apple-press inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-line bg-subtle px-4 py-2.5 text-sm font-semibold text-accent transition hover:border-accent hover:bg-surface"
              >
                <Calendar className="h-4 w-4" />
                Schedule a Site Visit
              </button>

              <div className="border-t border-line pt-4">
                <LeadCaptureForm
                  source="PROPERTY_PAGE"
                  propertyId={property.id}
                  propertyTitle={property.title}
                  submitLabel="Send Property Inquiry"
                  defaultMessage={`I am interested in ${property.title} in ${property.sector}.`}
                />
              </div>
            </div>
          </aside>
        </div>

        {/* Similar Properties */}
        {similar.length > 0 && (
          <section className="mt-14 border-t border-line pt-10">
            <h2 className="apple-title-1 text-ink">
              Similar Properties in Gurugram
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {similar.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}
      </div>

      <StickyContactBar
        propertyTitle={property.title}
        onRequestVisit={() => setVisitModalOpen(true)}
      />

      <RequestVisitModal
        open={visitModalOpen}
        onClose={() => setVisitModalOpen(false)}
        propertyId={property.id}
        propertyTitle={property.title}
      />
    </div>
  );
}
