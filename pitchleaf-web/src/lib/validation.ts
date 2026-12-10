import { z } from 'zod';

export const credentialsSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8, 'Password must be at least 8 characters').max(72),
});

export const signupSchema = credentialsSchema.extend({
  name: z.string().trim().min(1).max(100),
  status: z.string().trim().max(200).optional(),
  skills: z.string().trim().max(1_000).optional(),
  background: z.string().trim().max(4_000).optional(),
});

export const profileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  status: z.string().trim().max(200).optional(),
  skills: z.string().trim().max(1_000).optional(),
  background: z.string().trim().max(4_000).optional(),
}).refine((value) => Object.keys(value).length > 0, 'At least one profile field is required');

export const generateEmailSchema = z.object({
  recipientEmail: z.string().trim().email().max(254),
  purpose: z.string().trim().max(2_000).optional(),
  tone: z.enum(['professional', 'friendly', 'confident', 'formal']).default('professional'),
  roleContext: z.string().trim().max(300).optional(),
  companyContext: z.string().trim().max(300).optional(),
  requirementsContext: z.string().trim().max(8_000).optional(),
});
