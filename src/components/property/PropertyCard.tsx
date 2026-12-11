import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bath, BedDouble, MapPin, Maximize2, ShieldCheck } from 'lucide-react';
import {
  formatArea,
  formatIndianPrice,
  formatPricePerArea,
  resolvePropertyPhotoUrl,
} from '../../lib/format';
import type { Property } from '../../types/database';

const FALLBACK_PHOTO = '/photos/dlf-almeda-1.jpg';

export interface PropertyCardProps {
  property: Property;
}

export function PropertyCard({ property }: PropertyCardProps) {
  const initialSrc = resolvePropertyPhotoUrl(property.images[0]);
  const [imgSrc, setImgSrc] = useState(initialSrc);

  const isSold = property.status === 'SOLD';
  const txLabel = property.transaction_type === 'RENT' ? 'For Rent' : 'For Sale';
  const rateBadge = formatPricePerArea(
    property.price_amount,
    property.area_size,
    property.area_unit,
    property.transaction_type,
  );

  return (
    <article className="apple-card apple-card-press group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <Link
        to={`/property/${property.slug}`}
        className="flex h-full flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="zoom-frame relative aspect-[16/10] w-full bg-subtle">
          <img
            src={imgSrc}
            alt={`${property.title} in ${property.sector}, Gurugram`}
            loading="lazy"
            width={640}
            height={400}
            onError={() => {
              if (imgSrc !== FALLBACK_PHOTO) {
                setImgSrc(FALLBACK_PHOTO);
              }
            }}
            className="h-full w-full object-cover"
          />

          <div className="absolute left-3.5 top-3.5 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-white shadow-xs">
              {txLabel}
            </span>
            {property.rera_id && (
              <span className="inline-flex items-center gap-1 rounded-full border border-softline bg-soft px-2.5 py-1 text-xs font-semibold text-accent shadow-xs">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                RERA Verified
              </span>
            )}
            {isSold && (
              <span className="rounded-full bg-red-700 px-3 py-1 text-xs font-semibold text-white shadow-xs">
                Sold
              </span>
            )}
            {property.is_sample && (
              <span className="rounded-full border border-line bg-surface/95 px-2.5 py-1 text-xs font-medium text-muted shadow-xs">
                Sample
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-1 flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-2">
              <p className="tabular-nums text-2xl font-bold tracking-tight text-ink">
                {formatIndianPrice(property.price_amount, property.transaction_type)}
              </p>
              {rateBadge && (
                <span className="tabular-nums rounded-full border border-line bg-subtle px-2.5 py-1 text-xs font-semibold text-muted">
                  {rateBadge}
                </span>
              )}
            </div>
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-ink transition-colors duration-200 group-hover:border-accent group-hover:bg-accent group-hover:text-white">
              <ArrowUpRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover:translate-x-px group-hover:-translate-y-px" />
            </span>
          </div>

          <h3 className="mt-3.5 line-clamp-2 text-[1.0625rem] font-semibold leading-snug text-ink">
            {property.title}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
            <MapPin className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span className="line-clamp-1">
              {property.sector}, {property.location}
            </span>
          </p>

          <div className="mt-auto pt-4">
            <div className="tabular-nums grid grid-cols-3 divide-x divide-line border-t border-line pt-3.5 text-sm font-medium text-ink">
              <div className="flex items-center gap-1.5 pr-2">
                <BedDouble className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="truncate">
                  {property.bedrooms > 0 ? `${property.bedrooms} BHK` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-center gap-1.5 px-2">
                <Bath className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="truncate">
                  {property.bathrooms > 0 ? `${property.bathrooms} Baths` : '—'}
                </span>
              </div>
              <div className="flex items-center justify-end gap-1.5 pl-2">
                <Maximize2 className="h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                <span className="truncate">
                  {formatArea(property.area_size, property.area_unit)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </article>
  );
}
