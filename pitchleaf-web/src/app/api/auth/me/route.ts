import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  ACCESS_TOKEN_COOKIE,
  REFRESH_TOKEN_COOKIE,
  verifyAccessToken,
  verifyRefreshToken,
  signAccessToken,
  ACCESS_TOKEN_MAX_AGE,
} from '@/lib/jwt';
import { rateLimit } from '@/lib/api-security';

export async function GET(req: NextRequest) {
  try {
    const limited = rateLimit(req, 'auth-me', 60, 15 * 60 * 1000);
    if (limited) return limited;
    const accessToken = req.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
    const refreshToken = req.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

    let userId: string | null = null;
    let newAccessToken: string | null = null;

    if (accessToken) {
      const payload = await verifyAccessToken(accessToken);
      if (payload) {
        userId = payload.userId;
      }
    }

    // If access token is missing/expired, try refresh token
    if (!userId && refreshToken) {
      const refreshPayload = await verifyRefreshToken(refreshToken);
      if (refreshPayload) {
        userId = refreshPayload.userId;
      }
    }

    if (!userId) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { profile: true },
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'User not found' }, { status: 401 });
    }

    if (!accessToken || !(await verifyAccessToken(accessToken))) {
      newAccessToken = await signAccessToken({
        userId: user.id,
        email: user.email,
        name: user.name,
      });
    }

    const response = NextResponse.json({
      success: true,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        profile: user.profile,
      },
    });

    if (newAccessToken) {
      response.cookies.set(ACCESS_TOKEN_COOKIE, newAccessToken, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: ACCESS_TOKEN_MAX_AGE,
      });
    }

    return response;
  } catch (error: any) {
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
