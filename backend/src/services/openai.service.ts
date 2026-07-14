import OpenAI from 'openai';
import { env } from '../config/env';
import { OpenAIError } from '../utils/errors';
import { logger } from '../utils/logger';
import { AiSummaryResult, ActionItem } from '../interfaces';

const openai = new OpenAI({ apiKey: env.openaiApiKey });

const SYSTEM_PROMPT = `You are an expert meeting analyst. You read raw meeting transcripts and produce
structured, accurate, and concise meeting intelligence. You never fabricate information that is not
supported by the transcript. If a section has no relevant content, return an empty array or an empty string
for that field rather than inventing content.

You MUST respond with ONLY valid JSON. Do not include markdown code fences, explanations, or any text
outside the JSON object. The JSON object must exactly match this shape:

{
  "summary": "string - a concise executive summary (3-6 sentences) of the meeting",
  "keyPoints": ["string", "..."],
  "decisions": ["string", "..."],
  "actionItems": [
    { "task": "string", "owner": "string (use 'Unassigned' if unknown)", "deadline": "string (use 'Not specified' if unknown)" }
  ],
  "followUps": ["string", "..."]
}`;

function buildUserPrompt(transcript: string): string {
  return `Analyze the following meeting transcript and extract structured information.

TRANSCRIPT:
"""
${transcript}
"""

Return ONLY the JSON object described in your instructions. No preamble, no markdown, no commentary.`;
}

function stripCodeFences(raw: string): string {
  return raw
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
}

function normalizeResult(parsed: unknown): AiSummaryResult {
  const obj = parsed as Partial<AiSummaryResult> | null;
  if (!obj || typeof obj !== 'object') {
    throw new Error('Parsed result is not an object');
  }

  const actionItems: ActionItem[] = Array.isArray(obj.actionItems)
    ? obj.actionItems.map((item) => ({
        task: String((item as ActionItem)?.task ?? '').trim(),
        owner: String((item as ActionItem)?.owner ?? 'Unassigned').trim() || 'Unassigned',
        deadline: String((item as ActionItem)?.deadline ?? 'Not specified').trim() || 'Not specified',
      }))
    : [];

  return {
    summary: typeof obj.summary === 'string' ? obj.summary.trim() : '',
    keyPoints: Array.isArray(obj.keyPoints) ? obj.keyPoints.map(String) : [],
    decisions: Array.isArray(obj.decisions) ? obj.decisions.map(String) : [],
    actionItems,
    followUps: Array.isArray(obj.followUps) ? obj.followUps.map(String) : [],
  };
}

async function requestSummary(transcript: string): Promise<string> {
  const completion = await openai.chat.completions.create({
    model: env.openaiModel,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: buildUserPrompt(transcript) },
    ],
    temperature: 0.3,
    response_format: { type: 'json_object' },
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error('OpenAI returned an empty response');
  }
  return content;
}

const MAX_ATTEMPTS = 3;

export const openaiService = {
  /**
   * Generates a structured meeting summary from a transcript.
   * Retries on JSON parse failures since LLM output can occasionally be malformed.
   */
  async generateSummary(transcript: string): Promise<AiSummaryResult> {
    if (!env.openaiApiKey) {
      throw new OpenAIError('OPENAI_API_KEY is not configured on the server');
    }

    let lastError: unknown;

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
      try {
        logger.info(`Requesting AI summary (attempt ${attempt}/${MAX_ATTEMPTS})`);
        const raw = await requestSummary(transcript);
        const cleaned = stripCodeFences(raw);
        const parsed = JSON.parse(cleaned);
        return normalizeResult(parsed);
      } catch (error) {
        lastError = error;
        const message = error instanceof Error ? error.message : 'Unknown error';
        logger.warn(`Summary generation attempt ${attempt} failed: ${message}`);
      }
    }

    const message = lastError instanceof Error ? lastError.message : 'Unknown error';
    throw new OpenAIError('Failed to generate a valid AI summary after multiple attempts', {
      originalError: message,
    });
  },
};
