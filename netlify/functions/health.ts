export async function handler() {
  const supabaseConfigured = Boolean(
    (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL) &&
      (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY)
  );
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
