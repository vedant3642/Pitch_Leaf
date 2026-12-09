import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateEmailWithLocalLLM } from '@/lib/llm';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      userEmail = 'priya@example.com',
      recipientEmail,
      purpose,
      tone = 'professional',
      roleContext,
      companyContext,
      requirementsContext
    } = body;

    if (!recipientEmail) {
      return NextResponse.json({ success: false, error: 'Recipient email is required' }, { status: 400 });
    }

    // Fetch user and profile from DB for personalization
    const user = await prisma.user.findUnique({
      where: { email: userEmail.toLowerCase() },
      include: { profile: true },
    });

    const profileData = user?.profile
      ? {
          name: user.name,
          email: user.email,
          status: user.profile.status,
          skills: user.profile.skills,
          background: user.profile.background,
        }
      : {
          name: 'Priya Sharma',
          email: userEmail,
          status: 'Final year B.Tech CSE student at VIT',
          skills: 'React, Node.js, TypeScript, Python',
          background: 'Passionate about building fast, web-scale user experiences and AI applications.',
        };

    // Fetch config for local LLM if stored
    const llmConfig = await prisma.llmConfig.findUnique({
      where: { id: 'default' },
    });

    const endpoint = llmConfig?.endpoint || process.env.LOCAL_LLM_ENDPOINT || 'http://localhost:8000';
    const model = llmConfig?.modelName || process.env.LOCAL_LLM_MODEL || 'qwen2.5:7b';

    // Generate draft using local model service
    const generated = await generateEmailWithLocalLLM({
      userProfile: profileData as any,
      recipientEmail,
      purpose,
      tone,
      roleContext,
      companyContext,
      requirementsContext,
    }, endpoint, model);

    // Save generated draft into history DB
    const draft = await prisma.draft.create({
      data: {
        userId: user?.id,
        recipientEmail,
        subject: generated.subject,
        body: generated.body,
        tone,
        purpose,
        roleContext,
        companyContext,
      },
    });

    return NextResponse.json({
      success: true,
      draft: {
        id: draft.id,
        subject: draft.subject,
        body: draft.body,
        recipientEmail: draft.recipientEmail,
        tone: draft.tone,
        createdAt: draft.createdAt,
      }
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
