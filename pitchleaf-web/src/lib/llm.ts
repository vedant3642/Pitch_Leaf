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
  endpoint: string = process.env.BACKEND_API_URL || 'http://localhost:8000',
  model: string = process.env.LOCAL_LLM_MODEL || 'qwen2.5:7b'
): Promise<GenerateEmailOutput> {
  const { userProfile, recipientEmail, purpose, tone, roleContext, companyContext, requirementsContext } = input;

  try {
    const response = await fetch(`${endpoint}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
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
    console.warn('FastAPI backend generation failed or endpoint not reached. Returning structured fallback draft.', error);
    
    // Fallback template if local FastAPI backend or Docker container is not actively running during dev test
    const senderName = userProfile?.name || 'Applicant';
    const role = roleContext || 'the open position';
    const company = companyContext ? `at ${companyContext}` : '';

    return {
      subject: `Application for ${role} - ${senderName}`,
      body: `Hi there,\n\nI hope this email finds you well.\n\nI am reaching out regarding ${role} ${company}. With my background in ${userProfile?.skills || 'software development'} and experience as a ${userProfile?.status || 'professional'}, I am excited about the opportunity to contribute to your team.\n\n${userProfile?.background ? userProfile.background + '\n\n' : ''}I would love to connect and discuss how my skills align with your goals.\n\nBest regards,\n${senderName}`,
    };
  }
}
