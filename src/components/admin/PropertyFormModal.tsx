import { useEffect, useState, type ChangeEvent } from 'react';
import { Loader2, Star, Trash2, Upload } from 'lucide-react';
import {
  adminCreateProperty,
  adminUpdateProperty,
  adminUploadPropertyPhoto,
} from '../../lib/api';
import { formatIndianPrice, slugifyPropertyTitle } from '../../lib/format';
import { propertyFormSchema } from '../../lib/validators';
import { FluidSheetModal } from '../ui/FluidSheetModal';
import type {
  AreaUnit,
  Property,
  PropertyStatus,
  PropertyType,
  TransactionType,
} from '../../types/database';

interface PropertyFormModalProps {
  isOpen: boolean;
  initialProperty: Property | null;
  onClose: () => void;
  onSaved: (saved: Property) => void;
}

export function PropertyFormModal({
  isOpen,
  initialProperty,
  onClose,
  onSaved,
}: PropertyFormModalProps) {
  const isEditing = Boolean(initialProperty);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [status, setStatus] = useState<PropertyStatus>('DRAFT');
  const [transactionType, setTransactionType] = useState<TransactionType>('BUY');
  const [propertyType, setPropertyType] = useState<PropertyType>('RESIDENTIAL');
  const [priceAmount, setPriceAmount] = useState('');
  const [sector, setSector] = useState('');
  const [location, setLocation] = useState('');
  const [bedrooms, setBedrooms] = useState('3');
  const [bathrooms, setBathrooms] = useState('3');
  const [areaSize, setAreaSize] = useState('');
  const [areaUnit, setAreaUnit] = useState<AreaUnit>('sq.yd');
  const [possessionStatus, setPossessionStatus] = useState('Ready to Move');
  const [reraId, setReraId] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [description, setDescription] = useState('');
  const [amenitiesText, setAmenitiesText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [featured, setFeatured] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (initialProperty) {
      setTitle(initialProperty.title);
      setSlug(initialProperty.slug);
      setSlugTouched(true);
      setStatus(initialProperty.status);
      setTransactionType(initialProperty.transaction_type);
      setPropertyType(initialProperty.property_type);
      setPriceAmount(String(initialProperty.price_amount));
      setSector(initialProperty.sector);
      setLocation(initialProperty.location);
      setBedrooms(String(initialProperty.bedrooms));
      setBathrooms(String(initialProperty.bathrooms));
      setAreaSize(String(initialProperty.area_size));
      setAreaUnit(initialProperty.area_unit);
      setPossessionStatus(initialProperty.possession_status);
      setReraId(initialProperty.rera_id ?? '');
      setVideoUrl(initialProperty.video_url ?? '');
      setDescription(initialProperty.description);
      setAmenitiesText(initialProperty.amenities.join(', '));
      setImages(initialProperty.images);
      setFeatured(initialProperty.featured);
    } else {
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setStatus('DRAFT');
      setTransactionType('BUY');
      setPropertyType('RESIDENTIAL');
      setPriceAmount('');
      setSector('');
      setLocation('');
      setBedrooms('3');
      setBathrooms('3');
      setAreaSize('');
      setAreaUnit('sq.yd');
      setPossessionStatus('Ready to Move');
      setReraId('');
      setVideoUrl('');
      setDescription('');
      setAmenitiesText('');
      setImages([]);
      setFeatured(false);
    }
  }, [isOpen, initialProperty]);

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugifyPropertyTitle(val, sector));
    }
  };

  const handleSectorChange = (val: string) => {
    setSector(val);
    if (!slugTouched) {
      setSlug(slugifyPropertyTitle(title, val));
    }
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setError(null);
    setUploading(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of Array.from(files)) {
        const url = await adminUploadPropertyPhoto(file);
        uploadedUrls.push(url);
      }
      setImages((prev) => [...prev, ...uploadedUrls]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to upload one or more photos.',
      );
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleMakeCover = (index: number) => {
    setImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const next = [...prev];
      const [picked] = next.splice(index, 1);
      return [picked, ...next];
    });
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (targetStatus: PropertyStatus) => {
    setError(null);

    const amenities = amenitiesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const computedSlug =
      slug.trim() || slugifyPropertyTitle(title, sector) || `property-${Date.now()}`;

    const parsed = propertyFormSchema.safeParse({
      title,
      slug: computedSlug,
      status: targetStatus,
      transaction_type: transactionType,
      property_type: propertyType,
      price_amount: priceAmount,
      sector,
      location,
      bedrooms,
      bathrooms,
      area_size: areaSize,
      area_unit: areaUnit,
      possession_status: possessionStatus,
      rera_id: reraId.trim() ? reraId.trim() : null,
      description,
      amenities,
      images,
      video_url: videoUrl.trim() ? videoUrl.trim() : '',
      featured,
      is_sample: initialProperty?.is_sample ?? false,
    });

    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(issue?.message ?? 'Please check the highlighted property fields.');
      return;
    }

    setSaving(true);
    try {
      const saved = initialProperty
        ? await adminUpdateProperty(initialProperty.id, parsed.data)
        : await adminCreateProperty(parsed.data);
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not save property. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const livePriceNum = Number(priceAmount);
  const livePricePreview =
    Number.isFinite(livePriceNum) && livePriceNum > 0
      ? formatIndianPrice(livePriceNum, transactionType)
      : 'Enter amount in ₹ (e.g. 24000000 for ₹2.40 Cr)';

  return (
    <FluidSheetModal
      open={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Property' : 'Add New Property'}
      disableDismiss={saving}
      titleId="property-modal-title"
      maxWidthClass="sm:max-w-2xl"
    >
      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded-2xl border border-red-200/80 bg-red-50/90 px-4 py-3 text-sm font-medium text-red-800"
          >
            {error}
          </div>
        )}

        {/* Photo upload */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted">
            Property Photos
          </label>
          <label className="apple-press flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-accent/35 bg-subtle px-4 py-3 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent/5">
            {uploading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                <span>Compressing &amp; uploading…</span>
              </>
            ) : (
              <>
                <Upload className="h-5 w-5" aria-hidden="true" />
                <span>Upload Photos (Auto-compressed to WebP)</span>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={uploading}
              onChange={handlePhotoUpload}
              className="sr-only"
            />
          </label>

          {images.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {images.map((url, idx) => (
                <div
                  key={`${url}-${idx}`}
                  className="overflow-hidden rounded-xl border border-line bg-subtle"
                >
                  <div className="relative aspect-video bg-line">
                    <img
                      src={url}
                      alt={`Property upload ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {idx === 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-white">
                        Cover
                      </span>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 p-1.5">
                    {idx > 0 ? (
                      <button
                        type="button"
                        onClick={() => handleMakeCover(idx)}
                        className="apple-press inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 text-xs font-semibold text-accent hover:bg-accent/10"
                      >
                        <Star className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Make Cover</span>
                      </button>
                    ) : (
                      <span className="px-2 text-xs font-medium text-muted">
                        Primary Photo
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="apple-press flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Title & Slug */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="prop-title"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Property Title *
            </label>
            <input
              id="prop-title"
              type="text"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. Sector 45 Luxury 3 BHK Builder Floor"
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="prop-slug"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              URL Slug *
            </label>
            <input
              id="prop-slug"
              type="text"
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value.toLowerCase());
              }}
              placeholder="sector-45-luxury-3-bhk-builder-floor"
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-sm text-ink placeholder:text-muted/60"
            />
          </div>

          <div>
            <label
              htmlFor="prop-tx"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Listing For *
            </label>
            <select
              id="prop-tx"
              value={transactionType}
              onChange={(e) => setTransactionType(e.target.value as TransactionType)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            >
              <option value="BUY">Buy / Sale</option>
              <option value="RENT">Rent / Lease</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="prop-type"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Property Type *
            </label>
            <select
              id="prop-type"
              value={propertyType}
              onChange={(e) => setPropertyType(e.target.value as PropertyType)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            >
              <option value="RESIDENTIAL">Residential Apartment / Villa</option>
              <option value="BUILDER_FLOOR">Builder Floor</option>
              <option value="PLOT">Plot / Land</option>
              <option value="COMMERCIAL">Commercial / Office / Retail</option>
            </select>
          </div>
        </div>

        {/* Price */}
        <div>
          <label
            htmlFor="prop-price"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
          >
            Price in ₹ (INR) *
          </label>
          <input
            id="prop-price"
            type="number"
            min="1"
            step="1"
            value={priceAmount}
            onChange={(e) => setPriceAmount(e.target.value)}
            placeholder="e.g. 24000000"
            className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
          />
          <p className="mt-1.5 text-sm font-semibold text-accent">
            Displays as: {livePricePreview}
          </p>
        </div>

        {/* Sector & Location */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prop-sector"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Sector / Micro-Market *
            </label>
            <input
              id="prop-sector"
              type="text"
              value={sector}
              onChange={(e) => handleSectorChange(e.target.value)}
              placeholder="e.g. Sector 45"
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
            />
          </div>

          <div>
            <label
              htmlFor="prop-possession"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Possession Status
            </label>
            <input
              id="prop-possession"
              type="text"
              value={possessionStatus}
              onChange={(e) => setPossessionStatus(e.target.value)}
              placeholder="Ready to Move"
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="prop-location"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Full Location / Landmark *
            </label>
            <input
              id="prop-location"
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. HUDA Sector 45, Near HUDA City Centre Metro, Gurugram"
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
            />
          </div>
        </div>

        {/* Specs */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <label
              htmlFor="prop-beds"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Bedrooms
            </label>
            <input
              id="prop-beds"
              type="number"
              min="0"
              max="20"
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>
          <div>
            <label
              htmlFor="prop-baths"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Bathrooms
            </label>
            <input
              id="prop-baths"
              type="number"
              min="0"
              max="20"
              value={bathrooms}
              onChange={(e) => setBathrooms(e.target.value)}
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink"
            />
          </div>
          <div>
            <label
              htmlFor="prop-area"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Area Size *
            </label>
            <input
              id="prop-area"
              type="number"
              min="1"
              step="any"
              value={areaSize}
              onChange={(e) => setAreaSize(e.target.value)}
              placeholder="263"
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
            />
          </div>
          <div>
            <label
              htmlFor="prop-unit"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              Area Unit
            </label>
            <select
              id="prop-unit"
              value={areaUnit}
              onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
              className="apple-input min-h-[44px] w-full px-3 py-2 text-base text-ink"
            >
              <option value="sq.yd">sq.yd</option>
              <option value="sq.ft">sq.ft</option>
            </select>
          </div>
        </div>

        {/* RERA & Video */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="prop-rera"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              RERA ID (Optional)
            </label>
            <input
              id="prop-rera"
              type="text"
              value={reraId}
              onChange={(e) => setReraId(e.target.value)}
              placeholder="e.g. RC/REP/HARERA/GGM/..."
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
            />
          </div>
          <div>
            <label
              htmlFor="prop-video"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
            >
              YouTube Video Link (Optional)
            </label>
            <input
              id="prop-video"
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
            />
          </div>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="prop-desc"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
          >
            Description *
          </label>
          <textarea
            id="prop-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the floor plan, natural light, parking, and nearby landmarks..."
            className="apple-input w-full px-3.5 py-2.5 text-base text-ink placeholder:text-muted/60"
          />
        </div>

        {/* Amenities */}
        <div>
          <label
            htmlFor="prop-amenities"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted"
          >
            Amenities (comma-separated)
          </label>
          <input
            id="prop-amenities"
            type="text"
            value={amenitiesText}
            onChange={(e) => setAmenitiesText(e.target.value)}
            placeholder="Stilt Parking, Lift, Power Backup, Park Facing"
            className="apple-input min-h-[44px] w-full px-3.5 py-2 text-base text-ink placeholder:text-muted/60"
          />
        </div>

        {/* Featured & Status (when editing) */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-subtle p-3.5">
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-5 w-5 rounded border-line text-accent focus:ring-accent"
            />
            <span>Feature on Home Page</span>
          </label>

          {isEditing && (
            <div className="flex items-center gap-2">
              <label
                htmlFor="prop-status-edit"
                className="text-sm font-semibold text-ink"
              >
                Status:
              </label>
              <select
                id="prop-status-edit"
                value={status}
                onChange={(e) => setStatus(e.target.value as PropertyStatus)}
                className="apple-input min-h-[44px] px-3.5 py-1.5 text-sm font-semibold text-ink"
              >
                <option value="DRAFT">Draft</option>
                <option value="PUBLISHED">Published</option>
                <option value="SOLD">Sold</option>
              </select>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="apple-press min-h-[44px] rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-muted hover:text-ink"
          >
            Cancel
          </button>

          {isEditing ? (
            <button
              type="button"
              disabled={saving || uploading}
              onClick={() => void handleSave(status)}
              className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>Save Changes</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                disabled={saving || uploading}
                onClick={() => void handleSave('DRAFT')}
                className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-line bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-subtle disabled:opacity-60"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving || uploading}
                onClick={() => void handleSave('PUBLISHED')}
                className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>Publish Property</span>
              </button>
            </>
          )}
        </div>
      </div>
    </FluidSheetModal>
  );
}
