import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isAuthError, rateLimit, requireAuth, requireSameOrigin } from '@/lib/api-security';
import { profileSchema } from '@/lib/validation';

export async function GET(request: NextRequest) {
  try {
    const limited = rateLimit(request, 'profile-read', 60, 15 * 60 * 1000);
    if (limited) return limited;
    const auth = await requireAuth(request);
    if (isAuthError(auth)) return auth;
    const user = await prisma.user.findUnique({ where: { id: auth.userId }, include: { profile: true } });
    if (!user?.profile) return NextResponse.json({ success: false, error: 'Profile not found' }, { status: 404 });

    return NextResponse.json({
      success: true,
      profile: { id: user.profile.id, name: user.name, email: user.email, status: user.profile.status, skills: user.profile.skills, background: user.profile.background },
    });
  } catch (error) {
    console.error('Profile read error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const originError = requireSameOrigin(request);
    if (originError) return originError;
    const limited = rateLimit(request, 'profile-write', 20, 15 * 60 * 1000);
    if (limited) return limited;
    const auth = await requireAuth(request);
    if (isAuthError(auth)) return auth;
    const parsed = profileSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || 'Invalid profile data' }, { status: 400 });

    const { name, ...profileFields } = parsed.data;
    const user = await prisma.user.update({
      where: { id: auth.userId },
      data: {
        ...(name ? { name } : {}),
        profile: { upsert: { create: { status: '', skills: '', background: '', ...profileFields }, update: profileFields } },
      },
      include: { profile: true },
    });
    return NextResponse.json({ success: true, profile: { id: user.profile?.id, name: user.name, email: user.email, ...user.profile } });
  } catch (error) {
    console.error('Profile update error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
