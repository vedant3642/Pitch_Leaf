import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAuthError, rateLimit, requireAuth } from '@/lib/api-security';

export async function GET(request: NextRequest) {
  try {
    const limited = rateLimit(request, 'drafts-read', 60, 15 * 60 * 1000);
    if (limited) return limited;
    const auth = await requireAuth(request);
    if (isAuthError(auth)) return auth;
    const drafts = await prisma.draft.findMany({ where: { userId: auth.userId }, orderBy: { createdAt: 'desc' }, take: 20 });
    return NextResponse.json({ success: true, drafts });
  } catch (error) {
    console.error('Draft list error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
