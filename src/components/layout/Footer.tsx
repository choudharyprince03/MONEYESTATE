import { Link } from "react-router-dom";
import { ArrowRight, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { useSettings } from "../../contexts/SettingsContext";
import { buildWhatsAppUrl } from "../../lib/format";

export function Footer() {
  const { settings } = useSettings();
  const phone = settings.phone ?? "+91 98110 00000";
  const whatsapp = settings.whatsapp ?? phone;
  const email = settings.email ?? "contact@moneyestate.in";

  return (
    <footer className="border-t border-line bg-surface text-muted">
      <div className="mx-auto max-w-7xl px-4 pb-8 pt-16 sm:px-6 lg:px-8 lg:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="t-section">Speak to a person.</h2>
            <div className="mt-7 flex flex-wrap gap-3">
              <a
                href={buildWhatsAppUrl(
                  whatsapp,
                  "Hi, I would like to connect with MoneyEstate regarding Gurugram properties.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
              >
                <MessageCircle className="h-4 w-4" />
                Message on WhatsApp
              </a>
              <Link
                to="/contact"
                className="apple-press inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-line px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
              >
                Request a Callback
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-10 sm:grid-cols-[9rem_1fr] lg:col-span-6 lg:pl-10">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                Explore
              </h3>
              <ul className="mt-4 space-y-3 text-sm">
                {[
                  ["/listings", "Listings"],
                  ["/explore", "Explore Gurgaon"],
                  ["/sell", "Sell Property"],
                  ["/services", "Services"],
                  ["/contact", "Contact"],
                ].map(([to, label]) => (
                  <li key={to}>
                    <Link
                      to={to}
                      className="text-muted transition-colors hover:text-accent"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-ink">
                Office
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-muted">
                <li className="flex items-start gap-2.5">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>
                    {settings.office_address ??
                      "Sector 39, Gurugram, Haryana 122003"}
                  </span>
                </li>
                <li className="flex items-center gap-2.5">
                  <Phone className="h-4 w-4 shrink-0 text-accent" />
                  <a
                    href={`tel:${phone.replace(/\s+/g, "")}`}
                    className="text-muted transition-colors hover:text-accent"
                  >
                    {phone}
                  </a>
                </li>
                <li className="flex items-center gap-2.5">
                  <Mail className="h-4 w-4 shrink-0 text-accent" />
                  <a
                    href={`mailto:${email}`}
                    className="text-muted transition-colors [overflow-wrap:anywhere] hover:text-accent"
                  >
                    {email}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-line pt-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt=""
              className="h-8 w-8 shrink-0 rounded-lg"
            />
            <span>
              © {new Date().getFullYear()}{" "}
              {settings.business_name ?? "MoneyEstate"}. Led by{" "}
              {settings.director_name ?? "Vikas Singh"}.
              {settings.rera_note ? ` ${settings.rera_note}` : ""}
            </span>
          </p>
          <div className="flex items-center gap-5">
            {settings.business_hours && <span>{settings.business_hours}</span>}
            <Link
              to="/admin"
              className="text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
            >
              Owner Login
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
