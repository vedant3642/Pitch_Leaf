import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { generateEmailWithLocalLLM } from '@/lib/llm';
import { isAuthError, rateLimit, requireAuth, requireSameOrigin } from '@/lib/api-security';
import { generateEmailSchema } from '@/lib/validation';

export async function POST(request: NextRequest) {
  try {
    const originError = requireSameOrigin(request);
    if (originError) return originError;
    const limited = rateLimit(request, 'email-generate', 10, 15 * 60 * 1000);
    if (limited) return limited;
    const auth = await requireAuth(request);
    if (isAuthError(auth)) return auth;
    const parsed = generateEmailSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message || 'Invalid generation request' }, { status: 400 });

    const user = await prisma.user.findUnique({ where: { id: auth.userId }, include: { profile: true } });
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    const endpoint = process.env.LOCAL_LLM_ENDPOINT;
    if (!endpoint) {
      console.error('LOCAL_LLM_ENDPOINT is not configured');
      return NextResponse.json({ success: false, error: 'Email service is not configured' }, { status: 503 });
    }

    const input = parsed.data;
    const generated = await generateEmailWithLocalLLM({
      userProfile: user.profile ? { name: user.name, status: user.profile.status, skills: user.profile.skills, background: user.profile.background } : null,
      ...input,
    }, endpoint, user.id);
    const draft = await prisma.draft.create({ data: {
      userId: user.id, recipientEmail: input.recipientEmail, subject: generated.subject, body: generated.body,
      tone: input.tone, purpose: input.purpose, roleContext: input.roleContext, companyContext: input.companyContext,
    } });
    return NextResponse.json({ success: true, draft });
  } catch (error) {
    console.error('Email generation error:', error);
    return NextResponse.json({ success: false, error: 'Unable to generate an email right now' }, { status: 502 });
  }
}
