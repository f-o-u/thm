import { z } from 'zod';

export const RequirementCategorySchema = z.enum([
  'objective',
  'deliverable',
  'functional',
  'non_functional',
  'constraint',
  'budget',
  'deadline',
  'client_responsibility',
  'developer_responsibility',
  'acceptance_criterion',
  'dependency',
]);

export const PriorityLevelSchema = z.enum(['HIGH', 'MEDIUM', 'LOW']);

export const AnalyzeRequestSchema = z.object({
  projectName: z
    .string()
    .trim()
    .max(120, 'Project name must be 120 characters or fewer.')
    .optional()
    .default(''),
  clientRequest: z
    .string()
    .trim()
    .min(20, 'Please enter at least 20 characters describing the client request.')
    .max(15000, 'Client request must be 15,000 characters or fewer.'),
});

export const GeminiExtractedRequirementSchema = z.object({
  text: z.string().trim().min(2).max(1000),
  category: RequirementCategorySchema,
  proposedStatus: z.enum(['CONFIRMED', 'UNCLEAR']),
  supportingSentenceIds: z.array(z.string().trim().min(1)).default([]),
  reasoning: z.string().trim().min(2).max(1000),
});

export const GeminiMissingItemSchema = z.object({
  topic: z.string().trim().min(2).max(300),
  category: RequirementCategorySchema,
  impact: PriorityLevelSchema,
  description: z.string().trim().min(4).max(1000),
});

export const GeminiClarificationQuestionSchema = z.object({
  question: z.string().trim().min(5).max(600),
  priority: PriorityLevelSchema,
  relatedTo: z.string().trim().min(2).max(300),
  rationale: z.string().trim().min(4).max(800),
  supportingSentenceIds: z
    .array(z.string().trim())
    .nullable()
    .optional()
    .transform((v) => v ?? []),
});

export const GeminiContradictionSchema = z.object({
  title: z.string().trim().min(3).max(300),
  description: z.string().trim().min(5).max(1000),
  conflictingSentenceIds: z.array(z.string().trim().min(1)).min(1),
  clarificationQuestion: z.string().trim().min(5).max(600),
});

export const GeminiAnalysisSchema = z.object({
  suggestedProjectTitle: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((v) => v ?? ''),
  projectObjectiveSummary: z
    .object({
      text: z.string().trim().max(1000),
      supportingSentenceIds: z
        .array(z.string().trim())
        .nullable()
        .optional()
        .transform((v) => v ?? []),
    })
    .nullable()
    .optional(),
  extractedRequirements: z.array(GeminiExtractedRequirementSchema).min(1),
  missingInformation: z
    .array(GeminiMissingItemSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  clarificationQuestions: z
    .array(GeminiClarificationQuestionSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
  contradictions: z
    .array(GeminiContradictionSchema)
    .nullable()
    .optional()
    .transform((v) => v ?? []),
});

export type GeminiAnalysisPayload = z.infer<typeof GeminiAnalysisSchema>;
export type AnalyzeRequestInput = z.infer<typeof AnalyzeRequestSchema>;
