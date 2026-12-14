import crypto from 'node:crypto';
import {
  buildOrderInlineKeyboard,
  buildStatusFooterHtml,
  escapeHtml,
} from './_lib/telegramOrders.js';

const PACKAGE_LABELS = {
  'ebook-only': 'মূল ই-বুক (PDF)',
  'bundle-offer': 'ই-বুক + বোনাস বান্ডেল',
};

const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;
const recentOrdersCache = new Map();

function pruneRecentOrders(now) {
  for (const [key, entry] of recentOrdersCache.entries()) {
    if (now - entry.timestamp > IDEMPOTENCY_TTL_MS) {
      recentOrdersCache.delete(key);
    }
  }
  while (recentOrdersCache.size > 200) {
    const oldestKey = recentOrdersCache.keys().next().value;
    if (!oldestKey) break;
    recentOrdersCache.delete(oldestKey);
  }
}

function maskEmailAddress(email) {
  const parts = String(email ?? '').split('@');
  if (parts.length !== 2) return '';
  const [local, domain] = parts;
  if (!local || !domain) return '';
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function cleanText(value, maxLen = 120) {
  return typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
}

const BN_TO_EN_DIGITS = {
  '০': '0',
  '১': '1',
  '২': '2',
  '৩': '3',
  '৪': '4',
  '৫': '5',
  '৬': '6',
  '৭': '7',
  '৮': '8',
  '৯': '9',
};

function normalizeBdPhone(value) {
  const ascii = cleanText(value, 30).replace(/[০-৯]/g, (d) => BN_TO_EN_DIGITS[d] ?? d);
  let digits = ascii.replace(/[\s\-().+]/g, '');
  if (digits.startsWith('8801') && digits.length === 13) {
    digits = digits.slice(2);
  }
  return digits;
}

function isValidBdPhone(value) {
  return /^01\d{9}$/.test(normalizeBdPhone(value));
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, message: 'Method Not Allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ ok: false, message: 'অবৈধ অনুরোধ তথ্য।' });
    }
  }
  if (!body || typeof body !== 'object') {
    return res.status(400).json({ ok: false, message: 'অনুরোধের তথ্য পাওয়া যায়নি।' });
  }

  // Honeypot spam protection: must remain empty
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return res.status(200).json({ ok: true, orderId: 'PB-RECEIVED' });
  }

  const name = cleanText(body.name, 100);
  const phone = normalizeBdPhone(body.phone);
  const whatsapp = cleanText(body.whatsapp, 30) ? normalizeBdPhone(body.whatsapp) : '';
  const email = cleanText(body.email, 160);
  const city = cleanText(body.city, 60) || 'বাংলাদেশ';
  const pkg = cleanText(body.pkg, 80);
  const bump = Boolean(body.bump);
  const bumpPrice = Number.isFinite(Number(body.bumpPrice))
    ? Math.max(0, Number(body.bumpPrice))
    : 0;
  const coupon = cleanText(body.coupon, 40);
  const discount = Number.isFinite(Number(body.discount))
    ? Math.max(0, Number(body.discount))
    : 0;
  const total = Number(body.total);
  const method = body.method === 'nagad' ? 'nagad' : body.method === 'bkash' ? 'bkash' : '';
  const senderNumber = normalizeBdPhone(body.senderNumber);
  const trxId = cleanText(body.trxId, 40).toUpperCase();
  const source = cleanText(body.source, 120) || 'porteboi-landing';
  const showPublic = Boolean(body.showPublic);
  const idempotencyKey = cleanText(body.idempotencyKey, 80);

  if (name.length < 2) {
    return res.status(400).json({ ok: false, message: 'সঠিক পুরো নাম দিন।' });
  }
  if (!isValidBdPhone(phone)) {
    return res.status(400).json({
      ok: false,
      message: 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।',
    });
  }
  if (whatsapp && !isValidBdPhone(whatsapp)) {
    return res.status(400).json({
      ok: false,
      message: 'সঠিক ১১ ডিজিটের WhatsApp নম্বর দিন (01XXXXXXXXX)।',
    });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ ok: false, message: 'সঠিক ইমেইল ঠিকানা দিন।' });
  }
  if (!method) {
    return res.status(400).json({ ok: false, message: 'সঠিক পেমেন্ট মাধ্যম নির্বাচন করুন।' });
  }
  if (!isValidBdPhone(senderNumber)) {
    return res.status(400).json({
      ok: false,
      message:
        'আপনি যে নম্বর থেকে টাকা পাঠিয়েছেন, সেখানে সঠিক ১১ ডিজিটের বাংলাদেশি নম্বর দিন (01XXXXXXXXX)।',
    });
  }
  if (trxId.length < 8) {
    return res.status(400).json({ ok: false, message: 'কমপক্ষে ৮ অক্ষরের সঠিক TrxID দিন।' });
  }
  if (!Number.isFinite(total) || total <= 0) {
    return res.status(400).json({ ok: false, message: 'অর্ডারের পরিমাণ সঠিক নয়।' });
  }

  const requiredEnv = {
    TG_TOKEN: typeof process.env.TG_TOKEN === 'string' ? process.env.TG_TOKEN.trim() : '',
    TG_CHAT_ID: typeof process.env.TG_CHAT_ID === 'string' ? process.env.TG_CHAT_ID.trim() : '',
    SUPABASE_URL:
      typeof process.env.SUPABASE_URL === 'string' ? process.env.SUPABASE_URL.trim() : '',
    SUPABASE_SERVICE_KEY:
      typeof process.env.SUPABASE_SERVICE_KEY === 'string'
        ? process.env.SUPABASE_SERVICE_KEY.trim()
        : '',
  };

  const missingEnvVars = Object.entries(requiredEnv)
    .filter(([, value]) => value.length === 0)
    .map(([key]) => key);

  if (missingEnvVars.length > 0) {
    console.error(
      '[api/order] Missing or empty environment variables:',
      missingEnvVars.join(', '),
    );
    return res.status(503).json({
      ok: false,
      missingEnvVars,
      message: `সার্ভার কনফিগারেশন এখনো সম্পন্ন হয়নি (Missing: ${missingEnvVars.join(', ')})। দয়া করে WhatsApp-এ অর্ডার করুন।`,
    });
  }

  const tgToken = requiredEnv.TG_TOKEN;
  const tgChatId = requiredEnv.TG_CHAT_ID;
  const supabaseUrl = requiredEnv.SUPABASE_URL;
  const supabaseServiceKey = requiredEnv.SUPABASE_SERVICE_KEY;

  const now = Date.now();
  pruneRecentOrders(now);

  const dedupeKey = idempotencyKey
    ? `idem:${idempotencyKey}`
    : `trx:${method}:${trxId}`;
  const cachedOrder = recentOrdersCache.get(dedupeKey);
  if (cachedOrder && now - cachedOrder.timestamp <= IDEMPOTENCY_TTL_MS) {
    return res.status(200).json({
      ok: true,
      orderId: cachedOrder.order.orderId,
      order: cachedOrder.order,
      deduplicated: true,
    });
  }

  const orderId = `PB-${crypto.randomInt(100000, 1000000)}`;
  const trackingToken = crypto.randomBytes(24).toString('hex');
  const firstName = name.split(/\s+/)[0].slice(0, 60);
  const packageId = pkg === 'bundle-offer' ? 'bundle-offer' : 'ebook-only';
  const packageLabel = PACKAGE_LABELS[pkg] || pkg || 'মূল ই-বুক (PDF)';
  const paymentMethodLabel = method === 'bkash' ? 'bKash (Personal)' : 'Nagad (Personal)';
  const includedLabel =
    packageId === 'bundle-offer' || bump
      ? 'Ebook + 3 Bonus Files'
      : 'Ebook (PDF, ১৩৫ পৃষ্ঠা)';
  const createdAt = new Date().toISOString();
  const baseSupabaseUrl = supabaseUrl.replace(/\/$/, '');
  const sbHeaders = {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
    'Content-Type': 'application/json',
  };

  try {
    // 1. Permanently persist order in Supabase (non-PII operational record)
    const sbInsertRes = await fetch(`${baseSupabaseUrl}/rest/v1/orders`, {
      method: 'POST',
      headers: {
        ...sbHeaders,
        Prefer: 'return=representation',
      },
      body: JSON.stringify({
        order_id: orderId,
        first_name: firstName,
        city,
        package: packageLabel,
        package_id: packageId,
        product: 'The Practical AI Handbook',
        edition: '2027 Edition',
        format: 'PDF',
        included: includedLabel,
        total,
        payment_method: paymentMethodLabel,
        created_at: createdAt,
        updated_at: createdAt,
        status: 'pending',
        order_status: 'PENDING',
        payment_status: 'PENDING',
        delivery_status: 'PENDING',
        tracking_token: trackingToken,
        show_public: showPublic,
      }),
    });

    if (!sbInsertRes.ok) {
      return res.status(502).json({
        ok: false,
        message: 'অর্ডার সংরক্ষণ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন বা WhatsApp করুন।',
      });
    }

    // 2. Record initial status history entry
    await fetch(`${baseSupabaseUrl}/rest/v1/order_status_history`, {
      method: 'POST',
      headers: {
        ...sbHeaders,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({
        order_id: orderId,
        previous_status: 'NEW',
        new_status: 'PENDING',
        action: 'CREATE',
        created_at: createdAt,
      }),
    }).catch(() => {});

    // 3. Send Telegram order notification with the 4 Inline Keyboard buttons
    const statusFooter = buildStatusFooterHtml({
      paymentStatus: 'PENDING',
      orderStatus: 'PENDING',
      deliveryStatus: 'PENDING',
    });

    const telegramText = [
      '🛒 <b>PORTEBOI — NEW ORDER</b>',
      `🆔 অর্ডার আইডি: <code>${escapeHtml(orderId)}</code>`,
      `📚 বই: The Practical AI Handbook — 2027 Edition`,
      `📦 প্যাকেজ: ${escapeHtml(packageLabel)}`,
      bump ? `✨ বোনাস অ্যাড-অন: হ্যাঁ (৳${escapeHtml(bumpPrice)})` : '✨ বোনাস অ্যাড-অন: না',
      coupon ? `🎟️ কুপন: ${escapeHtml(coupon)} (-৳${escapeHtml(discount)})` : null,
      `💰 মোট টাকা: <b>৳${escapeHtml(total)}</b>`,
      '',
      `💳 মাধ্যম: <b>${escapeHtml(paymentMethodLabel)}</b>`,
      `📱 প্রেরকের নম্বর: <code>${escapeHtml(senderNumber)}</code>`,
      `🧾 TrxID: <code>${escapeHtml(trxId)}</code>`,
      '',
      `👤 নাম: ${escapeHtml(name)}`,
      `📍 শহর: ${escapeHtml(city)}`,
      `📞 মোবাইল: <code>${escapeHtml(phone)}</code>`,
      whatsapp ? `💬 WhatsApp: <code>${escapeHtml(whatsapp)}</code>` : null,
      `✉️ ইমেইল: ${escapeHtml(email)}`,
      `👁️ পপ-আপ অনুমতি: ${showPublic ? 'হ্যাঁ' : 'না'}`,
      `🌐 সোর্স: ${escapeHtml(source)}`,
      '',
      statusFooter,
    ]
      .filter((line) => line !== null)
      .join('\n');

    const tgResponse = await fetch(
      `https://api.telegram.org/bot${tgToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: telegramText,
          parse_mode: 'HTML',
          reply_markup: buildOrderInlineKeyboard(orderId),
        }),
      },
    );

    if (!tgResponse.ok) {
      // Clean up unnotified order so retries remain clean
      await fetch(
        `${baseSupabaseUrl}/rest/v1/orders?order_id=eq.${encodeURIComponent(orderId)}`,
        {
          method: 'DELETE',
          headers: sbHeaders,
        },
      ).catch(() => {});

      return res.status(502).json({
        ok: false,
        message: 'অর্ডার নোটিফিকেশন পাঠাতে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।',
      });
    }

    const tgJson = await tgResponse.json().catch(() => null);
    const telegramMessageId = tgJson?.result?.message_id ?? null;
    const telegramChatId =
      tgJson?.result?.chat?.id !== undefined ? String(tgJson.result.chat.id) : String(tgChatId);

    if (telegramMessageId !== null) {
      await fetch(
        `${baseSupabaseUrl}/rest/v1/orders?order_id=eq.${encodeURIComponent(orderId)}`,
        {
          method: 'PATCH',
          headers: {
            ...sbHeaders,
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            telegram_chat_id: telegramChatId,
            telegram_message_id: telegramMessageId,
          }),
        },
      ).catch(() => {});
    }

    const confirmedOrder = {
      orderId,
      trackingToken,
      product: 'The Practical AI Handbook',
      edition: '2027 Edition',
      format: 'PDF',
      included: includedLabel,
      packageId,
      packageTitle: packageLabel,
      total,
      paymentMethodLabel,
      paymentStatus: 'Pending Verification',
      orderStatus: 'PENDING',
      deliveryStatus: 'PENDING',
      createdAt,
      maskedEmail: maskEmailAddress(email),
    };

    recentOrdersCache.set(dedupeKey, {
      timestamp: now,
      order: confirmedOrder,
    });
    if (trxId) {
      recentOrdersCache.set(`trx:${method}:${trxId}`, {
        timestamp: now,
        order: confirmedOrder,
      });
    }

    return res.status(200).json({
      ok: true,
      orderId,
      order: confirmedOrder,
    });
  } catch {
    return res.status(500).json({
      ok: false,
      message: 'সার্ভারে সাময়িক সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।',
    });
  }
}
