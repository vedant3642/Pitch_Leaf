export interface GenerateEmailInput {
  userProfile?: {
    name: string;
    status: string;
    skills: string;
    background: string;
  } | null;
  recipientEmail: string;
  purpose?: string;
  tone: string;
  roleContext?: string;
  companyContext?: string;
  requirementsContext?: string;
}

export interface GenerateEmailOutput {
  subject: string;
  body: string;
}

export async function generateEmailWithLocalLLM(
  input: GenerateEmailInput,
  endpoint: string,
  userId: string
): Promise<GenerateEmailOutput> {
  const { userProfile, recipientEmail, purpose, tone, roleContext, companyContext, requirementsContext } = input;

  try {
    const response = await fetch(`${endpoint}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Internal-Api-Key': process.env.INTERNAL_API_KEY || '',
        'X-PitchLeaf-User-Id': userId,
      },
      body: JSON.stringify({
        userProfile: userProfile ? {
          name: userProfile.name,
          status: userProfile.status,
          skills: userProfile.skills,
          background: userProfile.background,
        } : null,
        recipientEmail,
        purpose,
        tone,
        roleContext,
        companyContext,
        requirementsContext,
      }),
    });

    if (!response.ok) {
      throw new Error(`FastAPI backend returned status ${response.status}`);
    }

    const data = await response.json();
    return {
      subject: data.subject || `Application for ${roleContext || 'Position'}`,
      body: data.body || `Dear Team,\n\nI am writing to express my interest in opportunities at ${companyContext || 'your company'}.`,
    };
  } catch (error) {
    console.error('FastAPI backend generation failed:', error);
    throw new Error('Email generation service unavailable');
  }
}
