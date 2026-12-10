import { NextRequest, NextResponse } from 'next/server';
import { clearAuthCookies } from '@/lib/jwt';
import { requireSameOrigin } from '@/lib/api-security';

export async function POST(req: NextRequest) {
  const originError = requireSameOrigin(req);
  if (originError) return originError;
  const response = NextResponse.json({ success: true });
  clearAuthCookies(response);
  return response;
}

