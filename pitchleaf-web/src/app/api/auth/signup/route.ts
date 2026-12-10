import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { signAccessToken, signRefreshToken, setAuthCookies } from '@/lib/jwt';
import { rateLimit, requireSameOrigin } from '@/lib/api-security';
import { signupSchema } from '@/lib/validation';

export async function POST(req: NextRequest) {
  try {
    const originError = requireSameOrigin(req);
    if (originError) return originError;
    const limited = rateLimit(req, 'signup', 3, 60 * 60 * 1000);
    if (limited) return limited;
    const parsed = signupSchema.safeParse(await req.json());

    if (!parsed.success) {
      return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || 'Invalid signup details' }, { status: 400 });
    }
    const { name, email, password, status, skills, background } = parsed.data;

    const existing = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });

    if (existing) {
      return NextResponse.json({ success: false, error: 'User with this email already exists' }, { status: 409 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        password: hashedPassword,
        profile: {
          create: {
            status: status || 'Candidate',
            skills: skills || 'React, TypeScript, Python',
            background: background || 'Passionate about building software.',
          },
        },
      },
      include: {
        profile: true,
      },
    });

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
    console.error('Signup error:', error);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
