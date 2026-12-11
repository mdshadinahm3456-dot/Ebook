export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ orders: [] });
  }

  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=30');

  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

  if (!supabaseUrl || !supabaseServiceKey) {
    return res.status(200).json({ orders: [] });
  }

  try {
    const cutoff48h = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const baseSupabaseUrl = supabaseUrl.replace(/\/$/, '');
    const queryUrl =
      `${baseSupabaseUrl}/rest/v1/orders` +
      `?select=first_name,city,package,created_at` +
      `&status=eq.approved` +
      `&show_public=eq.true` +
      `&created_at=gte.${encodeURIComponent(cutoff48h)}` +
      `&order=created_at.desc` +
      `&limit=10`;

    const response = await fetch(queryUrl, {
      method: 'GET',
      headers: {
        apikey: supabaseServiceKey,
        Authorization: `Bearer ${supabaseServiceKey}`,
      },
    });

    if (!response.ok) {
      return res.status(200).json({ orders: [] });
    }

    const rows = await response.json();
    if (!Array.isArray(rows)) {
      return res.status(200).json({ orders: [] });
    }

    const orders = rows
      .filter((row) => row && row.first_name && row.package && row.created_at)
      .map((row) => ({
        first_name: String(row.first_name).trim(),
        city: String(row.city || 'বাংলাদেশ').trim(),
        package: String(row.package).trim(),
        created_at: String(row.created_at),
      }));

    return res.status(200).json({ orders });
  } catch {
    return res.status(200).json({ orders: [] });
  }
}
