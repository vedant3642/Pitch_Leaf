import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const email = searchParams.get('email') || 'priya@example.com';

    // 1. Look up user by email
    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { profile: true },
    });

    if (user && user.profile) {
      return NextResponse.json({
        success: true,
        profile: {
          id: user.profile.id,
          name: user.name,
          email: user.email,
          status: user.profile.status,
          skills: user.profile.skills,
          background: user.profile.background,
        },
      });
    }

    // Default fallback profile
    const defaultProfile = {
      id: 'default',
      name: 'Priya Sharma',
      email: email,
      status: 'Final year B.Tech CSE student at VIT',
      skills: 'React, Node.js, TypeScript, Python',
      background: 'Passionate about building fast, web-scale user experiences and AI applications.',
    };

    return NextResponse.json({ success: true, profile: defaultProfile });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, status, skills, background } = body;

    if (!email) {
      return NextResponse.json({ success: false, error: 'Email is required' }, { status: 400 });
    }

    // Upsert User and Profile
    let user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { profile: true },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: name || 'PitchLeaf User',
          email: email.toLowerCase(),
          password: 'oauth_or_guest',
          profile: {
            create: {
              status: status || 'Candidate',
              skills: skills || '',
              background: background || '',
            },
          },
        },
        include: { profile: true },
      });
    } else {
      if (user.profile) {
        await prisma.userProfile.update({
          where: { id: user.profile.id },
          data: { status, skills, background },
        });
      } else {
        await prisma.userProfile.create({
          data: {
            userId: user.id,
            status: status || 'Candidate',
            skills: skills || '',
            background: background || '',
          },
        });
      }
      if (name) {
        await prisma.user.update({
          where: { id: user.id },
          data: { name },
        });
      }
    }

    return NextResponse.json({
      success: true,
      profile: {
        name,
        email,
        status,
        skills,
        background,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
