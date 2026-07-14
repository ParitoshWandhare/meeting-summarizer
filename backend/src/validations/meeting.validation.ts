import { z } from 'zod';

export const uploadMeetingSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200).optional(),
});

export const listMeetingsQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
  search: z.string().trim().optional(),
});

export const updateTranscriptSchema = z.object({
  transcript: z.string().min(1, 'Transcript cannot be empty'),
});

export type UploadMeetingInput = z.infer<typeof uploadMeetingSchema>;
export type ListMeetingsQuery = z.infer<typeof listMeetingsQuerySchema>;
export type UpdateTranscriptInput = z.infer<typeof updateTranscriptSchema>;
