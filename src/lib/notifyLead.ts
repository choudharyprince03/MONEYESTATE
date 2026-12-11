import type { LeadSource } from '../types/database';

export interface NotifyLeadPayload {
  name: string;
  phone: string;
  message: string;
  source: LeadSource;
  property_title?: string | null;
}

/**
 * Best-effort non-blocking lead notification dispatcher.
 * Sends to Web3Forms (if configured) and `/api/notify-lead`. Never throws.
 */
export async function notifyLead(payload: NotifyLeadPayload): Promise<void> {
  const web3FormsKey = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

  const tasks: Promise<unknown>[] = [];

  if (web3FormsKey && web3FormsKey !== 'your-web3forms-access-key') {
    tasks.push(
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: web3FormsKey,
          subject: `New MoneyEstate Lead (${payload.source}): ${payload.name}`,
          from_name: 'MoneyEstate Website',
          name: payload.name,
          phone: payload.phone,
          source: payload.source,
          property: payload.property_title ?? 'General Inquiry',
          message: payload.message || '(No message provided)',
        }),
      }).catch(() => undefined),
    );
  }

  tasks.push(
    fetch('/api/notify-lead', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }).catch(() => undefined),
  );

  await Promise.allSettled(tasks);
}
