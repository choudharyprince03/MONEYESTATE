import { ArrowRight, Compass, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';

const TEASER_PRESETS = [
  { id: 'cyber_city_20', label: 'Cyber City 20m' },
  { id: 'family_3bhk_real', label: 'Family 3BHK — Real Rooms' },
  { id: 'low_waterlogging', label: 'Low Waterlogging Risk' },
] as const;

const PREVIEW_PINS = [
  { name: 'Golf Course Rd', price: '₹7.5 Cr', top: '24%', left: '60%', active: true },
  { name: 'Dwarka Exp', price: '₹2.4 Cr', top: '42%', left: '22%', active: true },
  { name: 'SPR · Sec 65', price: '₹3.8 Cr', top: '64%', left: '54%', active: false },
] as const;

/**
 * Lightweight homepage section introducing the separate /explore Gurgaon Flat Finder.
 * Zero MapLibre imports and zero seed JSON bundled on the home page.
 */
export function ExplorerTeaserSection() {
  return (
    <section
      aria-labelledby="explorer-teaser-heading"
      className="bg-surface py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="apple-card grid items-center gap-8 overflow-hidden p-6 sm:p-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-7">
            <h2
              id="explorer-teaser-heading"
              className="t-section text-ink"
            >
              Explore Gurgaon <em className="t-em">societies</em>
            </h2>
            <p className="mt-4 max-w-xl text-base text-muted sm:text-lg">
              Compare smallest bedroom sizes, monsoon drainage, and true commute
              times across Gurugram before scheduling a visit.
            </p>

            <div className="mt-6 flex flex-wrap gap-2">
              {TEASER_PRESETS.map((preset) => (
                <Link
                  key={preset.id}
                  to={`/explore?preset=${preset.id}`}
                  className="apple-press inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-subtle px-4 py-1.5 text-sm font-medium text-ink transition-colors [@media(hover:hover)_and_(pointer:fine)]:hover:border-accent/40 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-soft [@media(hover:hover)_and_(pointer:fine)]:hover:text-accent"
                >
                  <Compass className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                  <span>{preset.label}</span>
                </Link>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/explore" className="btn btn--primary">
                <span>Open Flat Finder</span>
                <ArrowRight className="m-arrow h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/explore?inv=1" className="btn btn--secondary">
                <span>Active Desk Units</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <Link
              to="/explore"
              aria-label="Open interactive Gurgaon society map"
              className="apple-card-press relative block aspect-[4/3] overflow-hidden rounded-2xl border border-line bg-subtle p-5"
            >
              {/* Subtle schematic corridor lines */}
              <svg
                viewBox="0 0 400 300"
                className="pointer-events-none absolute inset-0 h-full w-full text-line"
                aria-hidden="true"
              >
                <path
                  d="M 28 220 Q 120 140 245 78 T 372 42"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <path
                  d="M 45 70 L 185 248"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
                <path
                  d="M 140 168 L 355 215"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                />
              </svg>

              {PREVIEW_PINS.map((pin) => (
                <div
                  key={pin.name}
                  style={{ top: pin.top, left: pin.left }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-3 py-1.5 shadow-sm transition-transform ${
                    pin.active
                      ? 'border border-accent-hover bg-accent text-white'
                      : 'border border-line bg-surface text-ink'
                  }`}
                >
                  <div className="flex items-center gap-1.5 whitespace-nowrap text-xs font-semibold tabular-nums">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{pin.price}</span>
                  </div>
                </div>
              ))}

              <div className="absolute inset-x-4 bottom-4 flex items-center justify-between rounded-xl border border-line bg-surface/95 px-3.5 py-2.5 backdrop-blur-sm">
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-ink">
                    Interactive Gurgaon Map
                  </p>
                  <p className="truncate text-xs text-muted">
                    HRERA · Carpet Reality · All-in Cost
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-soft px-2.5 py-1 text-xs font-semibold text-accent">
                  Explore
                </span>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
