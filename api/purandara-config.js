// The URL and anon key are intentionally public client configuration. Never expose a service-role key here.
module.exports = function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  res.setHeader('Cache-Control', 'no-store');
  // Deployment operators can pause registration without changing the page.
  if (process.env.PURANDARA_REGISTRATION_ENABLED === 'false') return res.status(503).json({ error: 'Registration is not enabled yet.' });
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !anonKey) return res.status(503).json({ error: 'Registration is not configured yet.' });
  return res.status(200).json({ url, anonKey });
};
