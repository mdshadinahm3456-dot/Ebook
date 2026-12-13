import crypto from 'node:crypto';

function constantTimeEquals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) {
    return false;
  }
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false, message: 'Method Not Allowed' });
  }

  res.setHeader('Cache-Control', 'no-store, max-age=0');

  const rawOrderId = typeof req.query?.orderId === 'string' ? req.query.orderId.trim() : '';
  const rawToken = typeof req.query?.token === 'string' ? req.query.token.trim() : '';

  if (!/^PB-\d{6}$/.test(rawOrderId) || !/^[a-f0-9]{48}$/i.test(rawToken)) {
    return res.status(404).json({ ok: false, message: 'অর্ডার পাওয়া যায়নি।' });
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;
  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(503).json({ ok: false, message: 'সার্ভার কনফিগারেশন অনুপস্থিত।' });
  }

  const baseSupabaseUrl = supabaseUrl.replace(/\/$/, '');
  const sbHeaders = {
    apikey: supabaseServiceKey,
    Authorization: `Bearer ${supabaseServiceKey}`,
  };

  try {
    const selectFields = [
      'order_id',
      'product',
      'edition',
      'format',
      'included',
      'package_id',
      'package',
      'total',
      'payment_method',
      'order_status',
      'payment_status',
      'delivery_status',
      'tracking_token',
      'created_at',
      'status_updated_at',
    ].join(',');

    const response = await fetch(
      `${baseSupabaseUrl}/rest/v1/orders?order_id=eq.${encodeURIComponent(rawOrderId)}&select=${selectFields}&limit=1`,
      { headers: sbHeaders },
    );

    if (!response.ok) {
      return res.status(502).json({ ok: false, message: 'অর্ডার তথ্য যাচাই করা যায়নি।' });
    }

    const rows = await response.json();
    const row = Array.isArray(rows) ? rows[0] : null;
    if (!row || !constantTimeEquals(rawToken.toLowerCase(), String(row.tracking_token || '').toLowerCase())) {
      return res.status(404).json({ ok: false, message: 'অর্ডার পাওয়া যায়নি।' });
    }

    const paymentStatusRaw = String(row.payment_status || 'PENDING').toUpperCase();
    const orderStatusRaw = String(row.order_status || 'PENDING').toUpperCase();
    const deliveryStatusRaw = String(row.delivery_status || 'PENDING').toUpperCase();

    return res.status(200).json({
      ok: true,
      order: {
        orderId: row.order_id,
        product: row.product || 'The Practical AI Handbook',
        edition: row.edition || '2027 Edition',
        format: row.format || 'PDF',
        included: row.included || 'Ebook (PDF, ১৩৫ পৃষ্ঠা)',
        packageId: row.package_id === 'bundle-offer' ? 'bundle-offer' : 'ebook-only',
        packageTitle: row.package || 'মূল ই-বুক (PDF)',
        total: Number(row.total) || 0,
        paymentMethodLabel: row.payment_method || 'bKash (Personal)',
        paymentStatus: paymentStatusRaw === 'PENDING' ? 'Pending Verification' : paymentStatusRaw,
        orderStatus: orderStatusRaw,
        deliveryStatus: deliveryStatusRaw,
        createdAt: row.created_at,
        statusUpdatedAt: row.status_updated_at || null,
      },
    });
  } catch {
    return res.status(500).json({ ok: false, message: 'সার্ভারে সাময়িক সমস্যা হয়েছে।' });
  }
}
