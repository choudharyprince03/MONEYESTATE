import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Building2, RefreshCw } from 'lucide-react';
import { FilterBar } from '../components/property/FilterBar';
import { PropertyCard } from '../components/property/PropertyCard';
import { DocumentHead } from '../components/seo/DocumentHead';
import { listPublishedProperties } from '../lib/api';
import {
  DEFAULT_FILTERS,
  filterAndSortProperties,
  parseFiltersFromSearchParams,
  serializeFiltersToSearchParams,
  type PropertyFilterState,
} from '../lib/filters';
import type { Property } from '../types/database';

export default function Listings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const filters = useMemo(
    () => parseFiltersFromSearchParams(searchParams),
    [searchParams],
  );

  const loadProperties = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listPublishedProperties();
      setProperties(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load Gurugram property listings right now.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProperties();
  }, [loadProperties]);

  const availableSectors = useMemo(
    () => Array.from(new Set(properties.map((p) => p.sector).filter(Boolean))),
    [properties],
  );

  const filteredProperties = useMemo(
    () => filterAndSortProperties(properties, filters),
    [properties, filters],
  );

  const handleFilterChange = (next: PropertyFilterState) => {
    setSearchParams(serializeFiltersToSearchParams(next), { replace: true });
  };

  const handleReset = () => {
    setSearchParams(serializeFiltersToSearchParams(DEFAULT_FILTERS), {
      replace: true,
    });
  };

  return (
    <div className="min-h-screen bg-subtle text-ink">
      <DocumentHead
        title="Verified Gurugram Property Listings | MoneyEstate"
        description="Browse verified apartments, builder floors, plots, and commercial properties for sale and rent across Gurugram sectors."
        canonicalPath="/listings"
      />

      {/* Header Band */}
      <header className="mx-auto max-w-7xl px-4 pb-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <h1 className="t-hero">Listings</h1>
        <p className="mt-6 text-lg text-muted">Verified homes across Gurugram.</p>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        <FilterBar
          filters={filters}
          availableSectors={availableSectors}
          onChange={handleFilterChange}
          onReset={handleReset}
        />

        {loading ? (
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className="apple-card h-96 animate-pulse rounded-2xl bg-surface"
              />
            ))}
          </div>
        ) : error ? (
          <div
            role="alert"
            className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-8 text-center"
          >
            <p className="text-base font-medium text-red-900">{error}</p>
            <button
              type="button"
              onClick={() => void loadProperties()}
              className="apple-press mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
            >
              <RefreshCw className="h-4 w-4" />
              Retry Loading
            </button>
          </div>
        ) : (
          <>
            <h2 className="sr-only">Property Listings</h2>
            <div className="mt-7 flex items-center justify-between">
              <p className="tabular-nums text-sm font-medium text-muted">
                Showing{' '}
                <span className="font-semibold text-ink">
                  {filteredProperties.length}
                </span>{' '}
                {filteredProperties.length === 1 ? 'property' : 'properties'}
              </p>
            </div>

            {filteredProperties.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-line bg-surface p-10 text-center">
                <Building2 className="mx-auto h-10 w-10 text-muted" />
                <h2 className="apple-title-2 mt-3 text-lg text-ink">
                  No matching properties found
                </h2>
                <p className="mt-1.5 text-base text-muted">
                  Try widening your budget or clearing your active filters.
                </p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="apple-press mt-5 inline-flex min-h-[44px] items-center rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
                >
                  Clear Filters
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredProperties.map((property) => (
                  <PropertyCard key={property.id} property={property} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
