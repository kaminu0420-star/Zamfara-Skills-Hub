export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('Origin') || '';
  const configuredAppUrl = Deno.env.get('APP_URL') || '';

  let allowedOrigin = '';
  if (origin) {
    try {
      const parsed = new URL(origin);
      const host = parsed.hostname.toLowerCase();
      const isAllowed =
        (configuredAppUrl && origin === configuredAppUrl) ||
        host === 'localhost' ||
        host === '127.0.0.1' ||
        host.endsWith('.netlify.app') ||
        host.endsWith('.run.app');
      if (isAllowed) {
        allowedOrigin = origin;
      }
    } catch {
      allowedOrigin = '';
    }
  }

  return {
    ...(allowedOrigin ? { 'Access-Control-Allow-Origin': allowedOrigin } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}
