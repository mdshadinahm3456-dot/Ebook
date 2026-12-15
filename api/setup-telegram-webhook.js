import crypto from 'node:crypto';

const WEBHOOK_URL = 'https://portebio.vercel.app/api/telegram-webhook';
const ALLOWED_UPDATES = ['callback_query'];

function constantTimeEquals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
    return false;
  }
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ success: false, message: 'Method Not Allowed' });
  }

  res.setHeader('Cache-Control', 'no-store, max-age=0');

  const setupKey =
    typeof process.env.WEBHOOK_SETUP_KEY === 'string'
      ? process.env.WEBHOOK_SETUP_KEY.trim()
      : '';

  if (!setupKey) {
    console.error('[api/setup-telegram-webhook] Missing environment variable: WEBHOOK_SETUP_KEY');
    return res.status(503).json({
      success: false,
      message: 'WEBHOOK_SETUP_KEY is not configured.',
    });
  }

  const headerRaw = req.headers['x-setup-key'];
  const providedKey = (Array.isArray(headerRaw) ? headerRaw[0] : headerRaw || '').trim();
  if (!constantTimeEquals(providedKey, setupKey)) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  const tgToken =
    typeof process.env.TG_TOKEN === 'string' ? process.env.TG_TOKEN.trim() : '';
  const tgWebhookSecret =
    typeof process.env.TG_WEBHOOK_SECRET === 'string'
      ? process.env.TG_WEBHOOK_SECRET.trim()
      : '';

  const missingEnvVars = [];
  if (!tgToken) missingEnvVars.push('TG_TOKEN');
  if (!tgWebhookSecret) missingEnvVars.push('TG_WEBHOOK_SECRET');

  if (missingEnvVars.length > 0) {
    console.error(
      '[api/setup-telegram-webhook] Missing environment variables:',
      missingEnvVars.join(', '),
    );
    return res.status(503).json({
      success: false,
      message: `Missing required environment variables: ${missingEnvVars.join(', ')}`,
    });
  }

  if (!/^[A-Za-z0-9_-]{1,256}$/.test(tgWebhookSecret)) {
    console.error(
      '[api/setup-telegram-webhook] TG_WEBHOOK_SECRET contains characters not allowed by Telegram setWebhook.',
    );
    return res.status(400).json({
      success: false,
      message:
        'TG_WEBHOOK_SECRET must be 1-256 characters using only A-Z, a-z, 0-9, _, or -.',
    });
  }

  try {
    const tgRes = await fetch(`https://api.telegram.org/bot${tgToken}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: WEBHOOK_URL,
        secret_token: tgWebhookSecret,
        allowed_updates: ALLOWED_UPDATES,
      }),
    });

    const tgJson = await tgRes.json().catch(() => null);
    if (!tgRes.ok || !tgJson?.ok) {
      const description =
        typeof tgJson?.description === 'string'
          ? tgJson.description
          : `Telegram API HTTP ${tgRes.status}`;
      console.error('[api/setup-telegram-webhook] Telegram setWebhook failed:', description);
      return res.status(502).json({
        success: false,
        description,
      });
    }

    return res.status(200).json({
      success: true,
      description:
        typeof tgJson.description === 'string' ? tgJson.description : 'Webhook was set',
    });
  } catch (err) {
    console.error(
      '[api/setup-telegram-webhook] Network error calling Telegram setWebhook:',
      err instanceof Error ? err.message : 'unknown_error',
    );
    return res.status(502).json({
      success: false,
      description: 'Failed to reach Telegram Bot API.',
    });
  }
}
