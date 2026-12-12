const PACKAGE_LABELS = {
  'ebook-only': 'মূল ই-বুক (PDF)',
  'bundle-offer': 'ই-বুক + বোনাস বান্ডেল',
};

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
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
  const bumpPrice = Number.isFinite(Number(body.bumpPrice)) ? Math.max(0, Number(body.bumpPrice)) : 0;
  const coupon = cleanText(body.coupon, 40);
  const discount = Number.isFinite(Number(body.discount)) ? Math.max(0, Number(body.discount)) : 0;
  const total = Number(body.total);
  const method = body.method === 'nagad' ? 'nagad' : body.method === 'bkash' ? 'bkash' : '';
  const senderNumber = normalizeBdPhone(body.senderNumber);
  const trxId = cleanText(body.trxId, 40).toUpperCase();
  const source = cleanText(body.source, 120) || 'porteboi-landing';
  const showPublic = Boolean(body.showPublic);

  if (name.length < 2) {
    return res.status(400).json({ ok: false, message: 'সঠিক পুরো নাম দিন।' });
  }
  if (!isValidBdPhone(phone)) {
    return res.status(400).json({ ok: false, message: 'সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।' });
  }
  if (whatsapp && !isValidBdPhone(whatsapp)) {
    return res.status(400).json({ ok: false, message: 'সঠিক ১১ ডিজিটের WhatsApp নম্বর দিন (01XXXXXXXXX)।' });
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
      message: 'আপনি যে নম্বর থেকে টাকা পাঠিয়েছেন, সেখানে সঠিক ১১ ডিজিটের বাংলাদেশি নম্বর দিন (01XXXXXXXXX)।',
    });
  }
  if (trxId.length < 8) {
    return res.status(400).json({ ok: false, message: 'কমপক্ষে ৮ অক্ষরের সঠিক TrxID দিন।' });
  }
  if (!Number.isFinite(total) || total <= 0) {
    return res.status(400).json({ ok: false, message: 'অর্ডারের পরিমাণ সঠিক নয়।' });
  }

  const tgToken = process.env.TG_TOKEN;
  const tgChatId = process.env.TG_CHAT_ID;

  if (!tgToken || !tgChatId) {
    return res.status(503).json({
      ok: false,
      message: 'সার্ভার কনফিগারেশন এখনো সম্পন্ন হয়নি। দয়া করে WhatsApp-এ অর্ডার করুন।',
    });
  }

  const orderId = `PB-${Math.floor(100000 + Math.random() * 900000)}`;
  const packageLabel = PACKAGE_LABELS[pkg] || pkg || 'মূল ই-বুক (PDF)';

  const telegramLines = [
    '🛒 <b>নতুন অর্ডার — PorteBoi</b>',
    `🆔 অর্ডার আইডি: <code>${escapeHtml(orderId)}</code>`,
    `📚 বই: The Practical AI Handbook — 2027 Edition`,
    `📦 প্যাকেজ: ${escapeHtml(packageLabel)}`,
    bump ? `✨ বোনাস অ্যাড-অন: হ্যাঁ (৳${escapeHtml(bumpPrice)})` : '✨ বোনাস অ্যাড-অন: না',
    coupon ? `🎟️ কুপন: ${escapeHtml(coupon)} (-৳${escapeHtml(discount)})` : null,
    `💰 মোট টাকা: <b>৳${escapeHtml(total)}</b>`,
    '',
    `💳 মাধ্যম: <b>${escapeHtml(method === 'bkash' ? 'bKash (Personal)' : 'Nagad (Personal)')}</b>`,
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
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const tgResponse = await fetch(
      `https://api.telegram.org/bot${tgToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: tgChatId,
          text: telegramLines,
          parse_mode: 'HTML',
        }),
      },
    );

    if (!tgResponse.ok) {
      return res.status(502).json({
        ok: false,
        message: 'অর্ডার নোটিফিকেশন পাঠাতে সমস্যা হয়েছে। একটু পরে আবার চেষ্টা করুন।',
      });
    }

    return res.status(200).json({
      ok: true,
      orderId,
    });
  } catch {
    return res.status(500).json({
      ok: false,
      message: 'সার্ভারে সাময়িক সমস্যা হয়েছে। দয়া করে আবার চেষ্টা করুন।',
    });
  }
}
