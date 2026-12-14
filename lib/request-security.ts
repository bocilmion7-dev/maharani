// Browser mutations must originate from the same application origin.
export function sameOrigin(request: Request, configuredOrigin?: string): boolean {
  try {
    const origin = request.headers.get('origin');
    if (!origin || request.headers.get('sec-fetch-site') === 'cross-site') return false;
    const parsed = new URL(origin);
    if (!['http:', 'https:'].includes(parsed.protocol) || origin !== parsed.origin) return false;
    return parsed.origin === new URL(configuredOrigin || request.url).origin;
  } catch { return false; }
}
