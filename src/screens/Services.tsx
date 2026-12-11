import { LeadCaptureForm } from '../components/leads/LeadCaptureForm';
import { Reveal, Stagger, StaggerItem } from '../components/motion/Reveal';
import { DocumentHead } from '../components/seo/DocumentHead';

const SERVICES = [
  { title: 'Buying & selling', desc: 'Apartments, builder floors and plots with verified titles.' },
  { title: 'Leasing', desc: 'Vetted tenants and clean agreements.' },
  { title: 'Investment', desc: 'Sector-level insight on Golf Course Road, Dwarka Expressway and Sohna Road.' },
  { title: 'Pre-launch', desc: 'Early access to RERA-approved launches, with builder track-record checks.' },
  { title: 'Registry', desc: 'Sale deeds, mutation, RERA checks and loan coordination.' },
  { title: 'Interiors', desc: 'Trusted contractors for pre-move-in work.' },
];

export default function Services() {
  return (
    <div className="bg-surface text-ink">
      <DocumentHead
        title="Real Estate Advisory Services | MoneyEstate"
        description="Buying, selling, leasing, investment planning, pre-launch advisory, and documentation support in Gurugram."
        canonicalPath="/services"
      />

      <header className="mx-auto max-w-7xl px-4 pb-6 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <h1 className="t-hero">Services</h1>
        <p className="mt-6 max-w-[34ch] text-lg text-muted">Guidance at every step of a transaction.</p>
      </header>

      <div className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 sm:pb-28 lg:px-8">
        <Stagger className="mt-12 border-b border-line">
          {SERVICES.map((service) => (
            <StaggerItem key={service.title}>
              <article className="grid grid-cols-1 gap-2 border-t border-line py-7 sm:grid-cols-12 sm:gap-6 sm:py-9">
                <h2 className="font-display text-4xl text-ink sm:col-span-5 sm:text-5xl">{service.title}</h2>
                <p className="text-base text-muted sm:col-span-6 sm:col-start-7">{service.desc}</p>
              </article>
            </StaggerItem>
          ))}
        </Stagger>

        <section className="mt-24 grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16">
          <Reveal className="lg:col-span-5">
            <h2 className="t-section">Tell us what you need</h2>
            <p className="mt-5 max-w-[30ch] text-lg text-muted">Leave your number. We call back.</p>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-6 lg:col-start-7">
            <LeadCaptureForm source="SERVICES_PAGE" submitLabel="Request a call" />
          </Reveal>
        </section>
      </div>
    </div>
  );
}
