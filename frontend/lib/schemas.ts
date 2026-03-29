import { z } from "zod";

/** One SSE `data:` JSON frame from the generation stream */
export const sseFrameSchema = z.object({
  token: z.string().optional(),
  done: z.boolean().optional(),
  error: z.string().optional(),
});

export type SseFrame = z.infer<typeof sseFrameSchema>;

export const loginRequestSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const generateRequestSchema = z.object({
  prompt: z.string().min(1),
  model: z.string().min(1),
  thread_id: z.string().min(1),
});

export const exportRequestSchema = z.object({
  report_id: z.string().min(1),
  format: z.enum(["pdf", "docx", "csv"]),
});

export const exportJobResponseSchema = z.object({
  job_id: z.string(),
});

export const jobStatusSchema = z.object({
  status: z.string(),
  output_key: z.string().optional(),
  download_url: z.string().url().optional(),
  error: z.string().optional(),
});

export type JobStatus = z.infer<typeof jobStatusSchema>;

export const reportSchema = z.object({
  id: z.string(),
  title: z.string(),
  updated_at: z.string(),
});

export type Report = z.infer<typeof reportSchema>;

export const loginResponseSchema = z.object({
  access_token: z.string(),
  token_type: z.string().optional(),
});
