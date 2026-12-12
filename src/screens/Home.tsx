import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Building2,
  RefreshCw,
  Search,
} from 'lucide-react';
import { motion } from 'motion/react';
import { Reveal, Stagger, StaggerItem } from '../components/motion/Reveal';
import { SplitHeading } from '../components/motion/SplitHeading';
import { gsap, NO_REDUCED_MOTION, useGSAP } from '../lib/gsap';
import { LeadCaptureForm } from '../components/leads/LeadCaptureForm';
import { ExplorerTeaserSection } from '../components/explorer/ExplorerTeaserSection';
import { PropertyCard } from '../components/property/PropertyCard';
import { DocumentHead } from '../components/seo/DocumentHead';
import { useSettings } from '../contexts/SettingsContext';
import { listPublishedProperties, listTestimonials } from '../lib/api';
import {
  DEFAULT_FILTERS,
  serializeFiltersToSearchParams,
} from '../lib/filters';
import type { Property, Testimonial, TransactionType } from '../types/database';

const EASE = [0.23, 1, 0.32, 1] as const;

const POPULAR_SECTORS = [
  'Sector 45',
  'Sector 47',
  'Sector 73',
  'DLF Phase 2',
  'Golf Course Road',
  'Sohna Road',
];

const MICRO_MARKETS = [
  { sector: 'Sector 45', tagline: 'Builder floors and HUDA plots' },
  { sector: 'Sector 47', tagline: 'Established blocks, Metro access' },
  { sector: 'Sector 73', tagline: 'Gated floors near SPR' },
  { sector: 'DLF Phase 2', tagline: 'Kothis and luxury floors' },
  { sector: 'Golf Course Road', tagline: 'Luxury towers and offices' },
  { sector: 'Sohna Road', tagline: 'Commercial hubs, gated communities' },
];

const HERO_TX_OPTIONS = [
  { label: 'Buy', value: 'BUY' },
  { label: 'Rent', value: 'RENT' },
] as const;

export default function Home() {
  const navigate = useNavigate();
  const { settings } = useSettings();

  const [txType, setTxType] = useState<TransactionType>('BUY');
  const [sector, setSector] = useState('ALL');

  const [properties, setProperties] = useState<Property[]>([]);
  const [propLoading, setPropLoading] = useState(true);
  const [propError, setPropError] = useState<string | null>(null);

  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [testLoading, setTestLoading] = useState(true);
  const [testError, setTestError] = useState<string | null>(null);

  const loadProperties = useCallback(async () => {
    setPropLoading(true);
    setPropError(null);
    try {
      const data = await listPublishedProperties();
      const featured = data.filter((item) => item.featured);
      setProperties((featured.length > 0 ? featured : data).slice(0, 6));
    } catch (err) {
      setPropError(
        err instanceof Error ? err.message : 'Could not load featured properties.',
      );
    } finally {
      setPropLoading(false);
    }
  }, []);

  const loadTestimonials = useCallback(async () => {
    setTestLoading(true);
    setTestError(null);
    try {
      const data = await listTestimonials();
      setTestimonials(data.slice(0, 6));
    } catch (err) {
      setTestError(
        err instanceof Error ? err.message : 'Could not load client reviews.',
      );
    } finally {
      setTestLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProperties();
    void loadTestimonials();
  }, [loadProperties, loadTestimonials]);

  const handleQuickSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const params = serializeFiltersToSearchParams({
      ...DEFAULT_FILTERS,
      transactionType: txType,
      sector,
    });
    const qs = params.toString();
    navigate(qs ? `/listings?${qs}` : '/listings');
  };

  const director = settings.director_name ?? 'Vikas Singh';

  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(NO_REDUCED_MOTION, () => {
        // Hero depth: glows and the flagship card drift at different speeds while scrolling.
        gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
          gsap.to(el, {
            y: Number(el.dataset.parallax),
            ease: 'none',
            scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: 0.6 },
          });
        });

        // Process: the line draws and each step lights up as the section scrolls through.
        const steps = gsap.utils.toArray<HTMLElement>('[data-step]');
        if (steps.length) {
          const tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: { trigger: '[data-process]', start: 'top 65%', end: 'bottom 70%', scrub: 0.5 },
          });
          tl.fromTo('[data-progress]', { scaleX: 0 }, { scaleX: 1, duration: steps.length });
          steps.forEach((step, i) => {
            const at = i;
            tl.fromTo(step.querySelector('[data-copy]'), { opacity: 0.3, y: 12 }, { opacity: 1, y: 0, duration: 0.5 }, at);
          });
        }
      });
    },
    { scope: root },
  );

  return (
    <div ref={root} className="overflow-x-clip bg-surface text-ink">
      <DocumentHead
        title="MoneyEstate | Verified Properties in Gurugram"
        description="Find RERA-verified homes, builder floors, commercial spaces, and plots in Gurugram with direct advisory from Vikas Singh at MoneyEstate."
        canonicalPath="/"
      />

      {/* Hero */}
      <section data-hero className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-black text-white">
        <motion.div
          className="absolute inset-0 -z-20"
          initial={{ scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: EASE }}
        >
          <img
            data-parallax="60"
            src="/photos/hero.jpg"
            alt=""
            width={960}
            height={540}
            {...({ fetchpriority: 'high' } as Record<string, string>)}
            className="absolute inset-x-0 -top-[10%] h-[120%] w-full object-cover object-[50%_60%]"
          />
        </motion.div>
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/30 to-black/45"
        />

        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-4 pb-14 pt-32 sm:px-6 sm:pb-20 lg:px-8">
          <h1 className="t-hero max-w-[14ch] text-white">
            {['Find', 'a'].map((w, i) => (
              <motion.span
                key={w}
                className="mr-[0.22em] inline-block"
                initial={{ opacity: 0, y: 32 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.15 + i * 0.07, ease: EASE }}
              >
                {w}
              </motion.span>
            ))}
            <motion.span
              className="mr-[0.22em] inline-block italic"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.29, ease: EASE }}
            >
              trusted
            </motion.span>
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.36, ease: EASE }}
            >
              home
            </motion.span>
            <br />
            <motion.span
              className="mr-[0.22em] inline-block"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.43, ease: EASE }}
            >
              in
            </motion.span>
            <motion.span
              className="inline-block"
              initial={{ opacity: 0, y: 32 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.5, ease: EASE }}
            >
              Gurugram
            </motion.span>
          </h1>

          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7, ease: EASE }}
            className="mt-6 max-w-[36ch] text-lg text-white/85"
          >
            Title and RERA checked by {director}, before you visit.
          </motion.p>

          <motion.form
            onSubmit={handleQuickSearch}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.85, ease: EASE }}
            className="mt-10 w-full max-w-3xl rounded-2xl bg-surface p-2 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)]"
          >
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[8.5rem_1fr_auto]">
              <div className="relative">
                <label htmlFor="hero-tx" className="sr-only">
                  Buy or rent
                </label>
                <select
                  id="hero-tx"
                  value={txType}
                  onChange={(e) => setTxType(e.target.value as TransactionType)}
                  className="min-h-[52px] w-full cursor-pointer appearance-none rounded-xl bg-transparent px-4 pr-9 text-sm font-semibold text-ink outline-none transition-colors hover:bg-subtle focus-visible:ring-2 focus-visible:ring-accent"
                >
                  {HERO_TX_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              </div>
              <div className="relative sm:border-l sm:border-line">
                <label htmlFor="hero-sector" className="sr-only">
                  Sector
                </label>
                <select
                  id="hero-sector"
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  className="min-h-[52px] w-full cursor-pointer appearance-none rounded-xl bg-transparent px-4 pr-9 text-sm font-medium text-ink outline-none transition-colors hover:bg-subtle focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <option value="ALL">All Gurugram sectors</option>
                  {POPULAR_SECTORS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              </div>
              <button type="submit" className="btn btn--primary min-h-[52px] rounded-xl px-7">
                <Search className="h-4 w-4" />
                Search
              </button>
            </div>
          </motion.form>
        </div>
      </section>

      {/* Featured */}
      <section className="border-t border-line bg-surface py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <SplitHeading className="t-section">Featured</SplitHeading>
            <Link to="/listings" className="group inline-flex items-center gap-2 text-sm font-semibold text-ink">
              <span className="link-draw pb-0.5">All listings</span>
              <ArrowRight className="m-arrow h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </Reveal>

          {propLoading ? (
            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="apple-card h-[24rem] animate-pulse rounded-2xl bg-surface" />
              ))}
            </div>
          ) : propError ? (
            <div role="alert" className="mt-12 rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
              <p className="text-base font-medium text-red-900">{propError}</p>
              <button type="button" onClick={() => void loadProperties()} className="btn btn--primary mt-4">
                <RefreshCw className="h-4 w-4" />
                Try again
              </button>
            </div>
          ) : properties.length === 0 ? (
            <div className="mt-12 rounded-2xl border border-line p-10 text-center">
              <Building2 className="mx-auto h-8 w-8 text-muted" />
              <p className="mx-auto mt-3 max-w-sm text-base text-muted">
                New listings soon. Ask about off-market options.
              </p>
              <Link to="/contact" className="btn btn--primary mt-6">
                Ask us
              </Link>
            </div>
          ) : (
            <Stagger className="mt-12 grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
              {properties.map((property) => (
                <StaggerItem key={property.id}>
                  <PropertyCard property={property} />
                </StaggerItem>
              ))}
            </Stagger>
          )}
        </div>
      </section>

      {/* Gurgaon Society Explorer Teaser */}
      <div className="border-t border-line">
        <ExplorerTeaserSection />
      </div>

      {/* Sectors */}
      <section className="border-t border-line bg-surface py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SplitHeading className="t-section">Sectors</SplitHeading>
          <Stagger className="mt-12 border-b border-line">
            {MICRO_MARKETS.map((market) => (
              <StaggerItem key={market.sector}>
                <Link
                  to={`/listings?sector=${encodeURIComponent(market.sector)}`}
                  className="group grid grid-cols-1 items-baseline gap-1 border-t border-line py-6 sm:grid-cols-12 sm:gap-6 sm:py-7"
                >
                  <span className="font-display text-4xl text-ink transition-transform duration-300 ease-out group-hover:translate-x-2 group-hover:text-accent sm:col-span-6 sm:text-5xl">
                    {market.sector}
                  </span>
                  <span className="text-base text-muted sm:col-span-5">{market.tagline}</span>
                  <span className="hidden justify-self-end sm:col-span-1 sm:block">
                    <ArrowUpRight className="h-5 w-5 text-muted transition-colors duration-200 group-hover:text-accent" />
                  </span>
                </Link>
              </StaggerItem>
            ))}
          </Stagger>
        </div>
      </section>

      {/* Process */}
      <section data-process className="border-t border-line bg-surface py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SplitHeading className="t-section">How it works</SplitHeading>

          <div className="relative mt-14 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
            <div aria-hidden="true" className="absolute left-0 right-0 top-0 hidden h-px bg-line md:block">
              <div data-progress className="h-full origin-left bg-accent" />
            </div>
            {[
              { step: '01', title: 'Brief', desc: 'Your sectors, budget and timeline.' },
              { step: '02', title: 'Visit', desc: 'Private walkthroughs of checked properties.' },
              { step: '03', title: 'Close', desc: 'Clean title, fair price, smooth registry.' },
            ].map((item) => (
              <div key={item.step} data-step className="md:pt-8">
                <div data-copy>
                  <p className="tabular-nums text-sm font-semibold text-accent">{item.step}</p>
                  <h3 className="mt-3 font-display text-5xl text-ink">{item.title}</h3>
                  <p className="mt-3 max-w-[28ch] text-base text-muted">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Reviews */}
      {(testLoading || testError || testimonials.length > 0) && (
        <section className="border-t border-line bg-surface py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <SplitHeading className="t-section">Clients</SplitHeading>

            {testLoading ? (
              <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="apple-card h-44 animate-pulse rounded-2xl bg-surface" />
                ))}
              </div>
            ) : testError ? (
              <div role="alert" className="mt-12 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-900">
                <p>{testError}</p>
                <button type="button" onClick={() => void loadTestimonials()} className="btn btn--primary mt-3 min-h-[44px]">
                  <RefreshCw className="h-4 w-4" />
                  Retry
                </button>
              </div>
            ) : (
              <Stagger className="mt-12 grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-3">
                {testimonials.slice(0, 3).map((t) => (
                  <StaggerItem key={t.id}>
                    <figure className="flex h-full flex-col justify-between border-t border-ink pt-6">
                      <blockquote className="font-display text-[1.65rem] leading-[1.25] text-ink">
                        “{t.review}”
                      </blockquote>
                      <figcaption className="mt-8 text-sm">
                        <span className="font-semibold text-ink">{t.client_name}</span>
                        <span className="text-muted">, {t.client_location}</span>
                      </figcaption>
                    </figure>
                  </StaggerItem>
                ))}
              </Stagger>
            )}
          </div>
        </section>
      )}

      {/* Callback */}
      <section className="border-t border-line bg-surface py-20 sm:py-28">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-16 lg:px-8">
          <Reveal className="lg:col-span-5">
            <SplitHeading className="t-section">Request a call</SplitHeading>
            <p className="mt-5 max-w-[30ch] text-lg text-muted">
              Leave your number. {director} calls back.
            </p>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-6 lg:col-start-7">
            <LeadCaptureForm source="HOME_PAGE" submitLabel="Request a call" />
          </Reveal>
        </div>
      </section>
    </div>
  );
}
