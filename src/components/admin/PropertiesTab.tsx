import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { adminDeleteProperty, adminUpdateProperty } from '../../lib/api';
import {
  formatArea,
  formatIndianPrice,
  resolvePropertyPhotoUrl,
} from '../../lib/format';
import type { Property, PropertyStatus } from '../../types/database';
import { PropertyFormModal } from './PropertyFormModal';

type StatusFilter = 'ALL' | PropertyStatus;

interface PropertiesTabProps {
  properties: Property[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onPropertiesChange: (next: Property[]) => void;
}

const STATUS_BADGE: Record<PropertyStatus, string> = {
  PUBLISHED: 'bg-emerald-100/90 text-emerald-800',
  DRAFT: 'bg-amber-100/90 text-amber-800',
  SOLD: 'bg-line/80 text-muted',
};

export function PropertiesTab({
  properties,
  loading,
  error,
  onRetry,
  onPropertiesChange,
}: PropertiesTabProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const filtered =
    statusFilter === 'ALL'
      ? properties
      : properties.filter((p) => p.status === statusFilter);

  const handleTogglePublish = async (property: Property) => {
    setActionError(null);
    setBusyId(property.id);
    const nextStatus: PropertyStatus =
      property.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      const updated = await adminUpdateProperty(property.id, { status: nextStatus });
      onPropertiesChange(
        properties.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkSold = async (property: Property) => {
    setActionError(null);
    setBusyId(property.id);
    try {
      const updated = await adminUpdateProperty(property.id, { status: 'SOLD' });
      onPropertiesChange(
        properties.map((item) => (item.id === updated.id ? updated : item)),
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to mark as sold.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setActionError(null);
    setBusyId(id);
    try {
      await adminDeleteProperty(id);
      onPropertiesChange(properties.filter((item) => item.id !== id));
      setConfirmDeleteId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete property.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaved = (saved: Property) => {
    const exists = properties.some((p) => p.id === saved.id);
    if (exists) {
      onPropertiesChange(properties.map((p) => (p.id === saved.id ? saved : p)));
    } else {
      onPropertiesChange([saved, ...properties]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['ALL', 'PUBLISHED', 'DRAFT', 'SOLD'] as StatusFilter[]).map((filter) => {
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
          onClick={() => {
            setEditingProperty(null);
            setModalOpen(true);
          }}
          className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>Add Property</span>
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
          <span>Loading properties…</span>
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
          <p className="text-base font-semibold text-ink">No properties found</p>
          <p className="mt-1 text-sm text-muted">
            Add your first Gurugram listing or switch the status filter.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((property) => {
            const isBusy = busyId === property.id;
            const thumb = resolvePropertyPhotoUrl(property.images[0]);
            return (
              <article
                key={property.id}
                className="apple-card rounded-2xl p-4 sm:p-5"
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  <img
                    src={thumb}
                    alt={property.title}
                    onError={(e) => {
                      e.currentTarget.src = '/photos/dlf-almeda-1.jpg';
                    }}
                    className="h-40 w-full shrink-0 rounded-xl bg-subtle object-cover sm:h-28 sm:w-40"
                  />

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold tracking-wide ${STATUS_BADGE[property.status]}`}
                      >
                        {property.status}
                      </span>
                      <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
                        {property.transaction_type}
                      </span>
                      {property.is_sample && (
                        <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-semibold text-purple-800">
                          Sample
                        </span>
                      )}
                    </div>

                    <h3 className="apple-title-2 text-base font-semibold text-ink">
                      {property.title}
                    </h3>
                    <p className="text-base font-bold text-accent">
                      {formatIndianPrice(property.price_amount, property.transaction_type)}
                    </p>
                    <p className="text-sm text-muted">
                      {property.sector} • {formatArea(property.area_size, property.area_unit)}
                    </p>
                  </div>
                </div>

                {/* Action buttons */}
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-3.5">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleTogglePublish(property)}
                    className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-subtle px-4 py-2 text-sm font-semibold text-ink hover:bg-line disabled:opacity-60"
                  >
                    {property.status === 'PUBLISHED' ? (
                      <>
                        <EyeOff className="h-4 w-4" aria-hidden="true" />
                        <span>Unpublish</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4" aria-hidden="true" />
                        <span>Publish</span>
                      </>
                    )}
                  </button>

                  {property.status !== 'SOLD' && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleMarkSold(property)}
                      className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-subtle px-4 py-2 text-sm font-semibold text-ink hover:bg-line disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      <span>Mark Sold</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => {
                      setEditingProperty(property);
                      setModalOpen(true);
                    }}
                    className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-line bg-subtle px-4 py-2 text-sm font-semibold text-ink hover:bg-line disabled:opacity-60"
                  >
                    <Edit3 className="h-4 w-4" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {property.status === 'PUBLISHED' && (
                    <Link
                      to={`/property/${property.slug}`}
                      className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-accent/20 bg-accent/5 px-4 py-2 text-sm font-semibold text-accent hover:bg-accent/10"
                    >
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>View on Site</span>
                    </Link>
                  )}

                  {confirmDeleteId === property.id ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleDelete(property.id)}
                        className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
                      >
                        Confirm Delete
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="apple-press inline-flex min-h-[44px] items-center rounded-xl border border-line bg-surface px-4 py-2 text-sm font-semibold text-muted hover:text-ink"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setConfirmDeleteId(property.id)}
                      className="apple-press inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-200 bg-red-50/90 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <PropertyFormModal
        isOpen={modalOpen}
        initialProperty={editingProperty}
        onClose={() => setModalOpen(false)}
        onSaved={handleSaved}
      />
    </div>
  );
}
