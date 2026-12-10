import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { signAccessToken, signRefreshToken, setAuthCookies } from '@/lib/jwt';
import { rateLimit, requireSameOrigin } from '@/lib/api-security';
import { credentialsSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const originError = requireSameOrigin(req);
    if (originError) return originError;
    const limited = rateLimit(req, 'login', 5, 15 * 60 * 1000);
    if (limited) return limited;
    const parsed = credentialsSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid email or password format' }, { status: 400 });
    }
    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: {
        profile: true,
      },
    });

    if (!user) {
      return NextResponse.json({ success: false, error: 'Invalid email or password' }, { status: 401 });
    }

    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) {
      return NextResponse.json({ success: false, error: 'Invalid email or password' }, { status: 401 });
    }

    const accessToken = await signAccessToken({
      userId: user.id,
      email: user.email,
      name: user.name,
    });
    const refreshToken = await signRefreshToken({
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

    setAuthCookies(response, accessToken, refreshToken);
    return response;
  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
