import { Calendar, MessageCircle, Phone } from 'lucide-react';
import { useSettings } from '../../contexts/SettingsContext';
import { buildWhatsAppUrl } from '../../lib/format';

export interface StickyContactBarProps {
  propertyTitle: string;
  onRequestVisit: () => void;
}

export function StickyContactBar({
  propertyTitle,
  onRequestVisit,
}: StickyContactBarProps) {
  const { settings } = useSettings();
  const phone = (settings.phone ?? '+919811000000').replace(/\s+/g, '');
  const whatsapp = settings.whatsapp ?? phone;

  const currentUrl =
    typeof window !== 'undefined' ? window.location.href : '';
  const whatsappUrl = buildWhatsAppUrl(
    whatsapp,
    `Hi ${settings.director_name ?? 'Vikas'}, I am interested in "${propertyTitle}" on MoneyEstate. ${currentUrl}`.trim(),
  );

  return (
    <div className="apple-glass-bar fixed inset-x-0 bottom-0 z-40 px-3 py-2.5 lg:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-3 gap-2">
        <a
          href={`tel:${phone}`}
          className="apple-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink transition hover:bg-subtle"
        >
          <Phone className="h-4 w-4 text-accent" />
          <span>Call</span>
        </a>

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="apple-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 text-xs font-semibold text-white transition hover:bg-emerald-800"
        >
          <MessageCircle className="h-4 w-4" />
          <span>WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={onRequestVisit}
          className="apple-press inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-white transition hover:bg-accent-hover"
        >
          <Calendar className="h-4 w-4" />
          <span>Visit</span>
        </button>
      </div>
    </div>
  );
}
