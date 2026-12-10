import { NextRequest, NextResponse } from 'next/server';
import { ACCESS_TOKEN_COOKIE, type AccessTokenPayload, verifyAccessToken } from '@/lib/jwt';

type RateLimitEntry = { count: number; resetAt: number };
const rateLimitStore = new Map<string, RateLimitEntry>();

function clientIp(request: Request) {
  return request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
    || 'unknown';
}

/**
 * A small best-effort limiter for a single server instance. Use a shared store
 * (for example Upstash Redis) before relying on limits across Vercel instances.
 */
export function rateLimit(request: Request, scope: string, limit: number, windowMs: number) {
  const now = Date.now();
  const key = `${scope}:${clientIp(request)}`;
  const existing = rateLimitStore.get(key);
  const entry = !existing || existing.resetAt <= now
    ? { count: 0, resetAt: now + windowMs }
    : existing;

  entry.count += 1;
  rateLimitStore.set(key, entry);

  if (entry.count > limit) {
    return NextResponse.json(
      { success: false, error: 'Too many requests. Please try again later.' },
      { status: 429, headers: { 'Retry-After': String(Math.ceil((entry.resetAt - now) / 1000)) } }
    );
  }

  return null;
}

export async function requireAuth(request: NextRequest): Promise<AccessTokenPayload | NextResponse> {
  const token = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const payload = token ? await verifyAccessToken(token) : null;

  if (!payload?.userId || !payload.email) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  return payload;
}

export function isAuthError(value: AccessTokenPayload | NextResponse): value is NextResponse {
  return value instanceof NextResponse;
}

/** Reject cross-site state-changing browser requests. Same-origin requests and
 * non-browser server-to-server requests without an Origin header are allowed. */
export function requireSameOrigin(request: NextRequest): NextResponse | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;

  if (origin !== request.nextUrl.origin) {
    return NextResponse.json({ success: false, error: 'Invalid request origin' }, { status: 403 });
  }

  return null;
}
