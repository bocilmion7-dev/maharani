import {db} from './db';

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first && first.length <= 45 && /^[a-fA-F0-9.:]+$/.test(first)) return first;
  }
  const real = request.headers.get('x-real-ip');
  if (real && real.length <= 45) return real.trim();
  return 'unknown';
}

export async function hitRateLimit(key: string, max: number, windowMinutes: number): Promise<boolean> {
  const s = db();
  const [row] = await s`
    insert into rate_limits(key, attempts, window_start)
    values (${key}, 1, now())
    on conflict (key) do update set
      attempts = case when rate_limits.window_start < now() - interval '1 minute' * ${windowMinutes}
        then 1 else rate_limits.attempts + 1 end,
      window_start = case when rate_limits.window_start < now() - interval '1 minute' * ${windowMinutes}
        then now() else rate_limits.window_start end
    returning attempts`;
  return !!row && row.attempts <= max;
}

export async function clearRateLimit(key: string): Promise<void> {
  await db()`delete from rate_limits where key = ${key}`;
}
