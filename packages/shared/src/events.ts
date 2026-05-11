import { z } from 'zod';

export const tagMapSchema = z.record(z.string(), z.string()).default({});

export const latencyBreakdownSchema = z.object({
  endToEndMs: z.number().nonnegative(),
  providerMs: z.number().nonnegative().default(0),
  ttftMs: z.number().nonnegative().default(0),
  toolMs: z.number().nonnegative().default(0),
  retrievalMs: z.number().nonnegative().default(0),
});

export const toolCallSchema = z.object({
  toolName: z.string(),
  status: z.enum(['success', 'error']),
  latencyMs: z.number().nonnegative(),
  input: z.string().optional(),
  output: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const retrievalEventSchema = z.object({
  retrievalId: z.string(),
  sourceId: z.string(),
  score: z.number(),
  chunkText: z.string(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const spanEventSchema = z.object({
  spanId: z.string(),
  parentSpanId: z.string().optional(),
  spanName: z.string(),
  spanType: z.enum(['llm', 'tool', 'retrieval', 'guardrail', 'custom']),
  startMs: z.number().nonnegative(),
  endMs: z.number().nonnegative(),
  latencyMs: z.number().nonnegative(),
  status: z.enum(['success', 'error']),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const evaluationResultSchema = z.object({
  evaluationType: z.enum(['hallucination', 'quality', 'safety']),
  evaluatorName: z.string(),
  evaluatorMethod: z.enum(['rule', 'retrieval_consistency', 'llm_judge', 'hybrid']),
  score: z.number().min(0).max(1),
  label: z.boolean(),
  confidence: z.number().min(0).max(1),
  reason: z.string(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const llmEventSchema = z.object({
  eventId: z.string(),
  timestamp: z.string().datetime(),
  orgId: z.string(),
  projectId: z.string(),
  environmentId: z.string(),
  deploymentId: z.string(),
  traceId: z.string(),
  sessionId: z.string(),
  requestId: z.string(),
  userId: z.string().optional(),
  provider: z.string(),
  model: z.string(),
  route: z.string(),
  useCase: z.string().default('chat'),
  deploymentName: z.string(),
  environmentName: z.string(),
  projectName: z.string(),
  promptTemplateId: z.string().optional(),
  promptTemplateVersion: z.string().optional(),
  promptText: z.string(),
  responseText: z.string().default(''),
  normalizedPrompt: z.string(),
  promptFingerprint: z.string(),
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
  totalTokens: z.number().int().nonnegative(),
  latency: latencyBreakdownSchema,
  costEstimated: z.number().nonnegative(),
  cacheStatus: z.enum(['hit', 'miss', 'none']).default('none'),
  status: z.enum(['success', 'error', 'hallucinated']),
  errorType: z.string().optional(),
  retryCount: z.number().int().nonnegative().default(0),
  tags: tagMapSchema,
  metadata: z.record(z.string(), z.unknown()).default({}),
  toolCalls: z.array(toolCallSchema).default([]),
  retrievalEvents: z.array(retrievalEventSchema).default([]),
  spans: z.array(spanEventSchema).default([]),
  evaluations: z.array(evaluationResultSchema).default([]),
});

export const batchEventSchema = z.object({
  events: z.array(llmEventSchema).min(1),
});

export const feedbackEventSchema = z.object({
  eventId: z.string(),
  timestamp: z.string().datetime(),
  orgId: z.string(),
  projectId: z.string(),
  environmentId: z.string(),
  deploymentId: z.string(),
  traceId: z.string(),
  requestId: z.string(),
  score: z.number().int().min(-1).max(1),
  sentiment: z.enum(['up', 'down', 'neutral']),
  comment: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).default({}),
});

export const evaluationEventSchema = z.object({
  eventId: z.string(),
  timestamp: z.string().datetime(),
  orgId: z.string(),
  projectId: z.string(),
  environmentId: z.string(),
  deploymentId: z.string(),
  traceId: z.string(),
  requestId: z.string(),
  result: evaluationResultSchema,
});

export type LlmEvent = z.infer<typeof llmEventSchema>;
export type BatchEvent = z.infer<typeof batchEventSchema>;
export type FeedbackEvent = z.infer<typeof feedbackEventSchema>;
export type EvaluationEvent = z.infer<typeof evaluationEventSchema>;
export type EvaluationResult = z.infer<typeof evaluationResultSchema>;

