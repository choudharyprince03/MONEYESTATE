import { Clock, Mail, MapPin, MessageCircle, Phone, User } from 'lucide-react';
import { LeadCaptureForm } from '../components/leads/LeadCaptureForm';
import { DocumentHead } from '../components/seo/DocumentHead';
import { useSettings } from '../contexts/SettingsContext';
import { buildWhatsAppUrl } from '../lib/format';

export default function Contact() {
  const { settings } = useSettings();

  const phone = settings.phone ?? '+91 98110 00000';
  const phoneHref = `tel:${phone.replace(/\s+/g, '')}`;
  const whatsapp = settings.whatsapp ?? phone;
  const email = settings.email ?? 'contact@moneyestate.in';
  const whatsappUrl = buildWhatsAppUrl(
    whatsapp,
    `Hi ${settings.director_name ?? 'Vikas'}, I would like to connect with MoneyEstate regarding Gurugram properties.`,
  );

  return (
    <div className="bg-subtle text-ink">
      <DocumentHead
        title="Contact MoneyEstate | Sector 39, Gurugram"
        description="Visit MoneyEstate in Sector 39, Gurugram or call Vikas Singh directly for verified residential and commercial properties."
        canonicalPath="/contact"
      />

      <header className="mx-auto max-w-7xl px-4 pb-4 pt-16 sm:px-6 sm:pt-24 lg:px-8">
        <h1 className="t-hero">Contact</h1>
        <p className="mt-6 text-lg text-muted">Sector 39, Gurugram.</p>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Office Details & Map */}
          <div className="space-y-6 lg:col-span-6">
            <div className="apple-card rounded-2xl border border-line bg-surface p-6 sm:p-8">
              <h2 className="apple-title-2 mt-1.5 text-2xl text-ink">
                {settings.business_name ?? 'MoneyEstate'}
              </h2>

              <dl className="mt-6 space-y-5 text-base">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-accent">
                    <User className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <dt className="apple-eyebrow text-muted">
                      Principal Advisor
                    </dt>
                    <dd className="mt-0.5 font-semibold text-ink">
                      {settings.director_name ?? 'Vikas Singh'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-accent">
                    <MapPin className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <dt className="apple-eyebrow text-muted">
                      Office Address
                    </dt>
                    <dd className="mt-0.5 text-muted">
                      {settings.office_address ??
                        'Sector 39, Near Medanta Hospital, Gurugram, Haryana 122003'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-accent">
                    <Clock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <dt className="apple-eyebrow text-muted">
                      Business Hours
                    </dt>
                    <dd className="mt-0.5 text-muted">
                      {settings.business_hours ?? 'Mon – Sun: 9:30 AM – 7:30 PM'}
                    </dd>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-subtle text-accent">
                    <Mail className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <dt className="apple-eyebrow text-muted">Email</dt>
                    <dd className="mt-0.5 break-all">
                      <a
                        href={`mailto:${email}`}
                        className="font-medium text-accent hover:underline"
                      >
                        {email}
                      </a>
                    </dd>
                  </div>
                </div>
              </dl>

              <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <a
                  href={phoneHref}
                  className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
                >
                  <Phone className="h-4 w-4 shrink-0" />
                  <span className="truncate">Call {phone}</span>
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="apple-press inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#15803D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#166534]"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  WhatsApp Now
                </a>
              </div>
            </div>

            <div className="apple-card overflow-hidden rounded-2xl border border-line bg-surface">
              <iframe
                title="MoneyEstate Sector 39 Office Map"
                src="https://www.google.com/maps?q=Sector+39,+Gurugram,+Haryana+122003&output=embed"
                loading="lazy"
                className="h-72 w-full border-0"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
          </div>

          {/* Contact Form */}
          <div className="apple-card rounded-2xl border border-line bg-surface p-6 sm:p-10 lg:col-span-6">
            <h2 className="apple-title-2 mt-1.5 text-2xl text-ink">
              Send Us a Message
            </h2>
            <p className="mt-2 mb-6 text-sm leading-relaxed text-muted">
              Share your query and we will call you back shortly.
            </p>
            <LeadCaptureForm
              source="CONTACT_PAGE"
              submitLabel="Send Message"
            />
          </div>
        </div>
      </div>

      {/* Floating WhatsApp Button */}
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat with MoneyEstate on WhatsApp"
        className="apple-press fixed bottom-5 right-5 z-40 inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-full bg-emerald-700 p-3.5 text-white shadow-lg hover:bg-emerald-800"
      >
        <MessageCircle className="h-6 w-6" />
      </a>
    </div>
  );
}
