export async function handler() {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '')
    .trim()
    .replace(/\/(rest|auth|storage|functions)\/v1\/?$/i, '')
    .replace(/\/+$/, '');
  const supabaseKey = (
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  )
    .trim()
    .replace(/^(key|bearer)\s+/i, '')
    .trim();
  const supabaseConfigured = Boolean(supabaseUrl && supabaseKey);
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY);

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ok: true,
      hosting: 'netlify',
      supabaseConfigured,
      geminiConfigured,
      timestamp: new Date().toISOString(),
    }),
  };
}
