interface Env {
  RESEND_API_KEY?: string;
  NOTIFY_TO_EMAIL?: string;
  NOTIFY_FROM_EMAIL?: string;
}

interface LeadPayload {
  name?: string;
  phone?: string;
  message?: string;
  source?: string;
  property_title?: string;
}

function jsonResponse(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export const onRequestPost = async (context: {
  request: Request;
  env: Env;
}): Promise<Response> => {
  const { request, env } = context;

  let payload: LeadPayload;
  try {
    payload = (await request.json()) as LeadPayload;
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON body' }, 400);
  }

  const name = String(payload?.name ?? '').trim();
  const phone = String(payload?.phone ?? '').trim();
  const source = String(payload?.source ?? '').trim();

  if (name.length < 2 || phone.length < 10) {
    return jsonResponse({ ok: false, error: 'Missing required lead fields' }, 400);
  }

  if (!env.RESEND_API_KEY) {
    return jsonResponse({ ok: true, skipped: true });
  }

  const toEmail = env.NOTIFY_TO_EMAIL || 'moneyestate.singh@gmail.com';
  const fromEmail = env.NOTIFY_FROM_EMAIL || 'MoneyEstate Leads <onboarding@resend.dev>';
  const subject = payload.property_title
    ? `New MoneyEstate Lead (${source || 'WEB'}): ${payload.property_title}`
    : `New MoneyEstate Lead (${source || 'WEB'}): ${name}`;

  const textBody = [
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Source: ${source || 'UNKNOWN'}`,
    payload.property_title ? `Property: ${payload.property_title}` : null,
    payload.message ? `Message: ${payload.message}` : null,
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject,
        text: textBody,
      }),
    });

    if (!resendRes.ok) {
      return jsonResponse({ ok: true, skipped: true, reason: 'email_provider_error' });
    }

    return jsonResponse({ ok: true, skipped: false });
  } catch {
    return jsonResponse({ ok: true, skipped: true, reason: 'network_error' });
  }
};
