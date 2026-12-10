import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  REFRESH_TOKEN_COOKIE,
  verifyRefreshToken,
  signAccessToken,
  signRefreshToken,
  setAuthCookies,
  clearAuthCookies,
} from '@/lib/jwt';
import { rateLimit, requireSameOrigin } from '@/lib/api-security';

export async function POST(req: NextRequest) {
  try {
    const originError = requireSameOrigin(req);
    if (originError) return originError;
    const limited = rateLimit(req, 'refresh', 20, 15 * 60 * 1000);
    if (limited) return limited;
    const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

    if (!refreshToken) {
      return NextResponse.json({ success: false, error: 'No refresh token' }, { status: 401 });
    }

    const payload = await verifyRefreshToken(refreshToken);
    if (!payload) {
      const res = NextResponse.json({ success: false, error: 'Invalid or expired refresh token' }, { status: 401 });
      clearAuthCookies(res);
      return res;
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { profile: true },
    });

    if (!user) {
      const res = NextResponse.json({ success: false, error: 'User not found' }, { status: 401 });
      clearAuthCookies(res);
      return res;
    }

    const newAccessToken = await signAccessToken({
      userId: user.id,
      email: user.email,
      name: user.name,
    });
    const newRefreshToken = await signRefreshToken({
      userId: user.id,
      email: user.email,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        profile: user.profile,
      },
    });

    setAuthCookies(response, newAccessToken, newRefreshToken);
    return response;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Refresh failed' }, { status: 500 });
  }
}

