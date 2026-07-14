import fs from 'fs';
import OpenAI from 'openai';
import { env } from '../config/env';
import { WhisperError } from '../utils/errors';
import { logger } from '../utils/logger';

const openai = new OpenAI({ apiKey: env.openaiApiKey });

/**
 * Sends an audio file to OpenAI's Whisper API and returns the transcript text.
 */
export const whisperService = {
  async transcribeAudio(filePath: string): Promise<string> {
    if (!env.openaiApiKey) {
      throw new WhisperError('OPENAI_API_KEY is not configured on the server');
    }

    try {
      logger.info(`Starting transcription for file: ${filePath}`);

      console.log("API Key exists:", !!env.openaiApiKey);
      console.log("Model:", env.whisperModel);
      console.log("File exists:", fs.existsSync(filePath));
      console.log("File size:", fs.statSync(filePath).size);

      const response = await openai.audio.transcriptions.create({
        file: fs.createReadStream(filePath),
        model: env.whisperModel,
        response_format: 'text',
      });

      // The SDK types response_format: 'text' loosely; response is the raw string.
      const transcript = typeof response === 'string' ? response : String(response);

      if (!transcript || transcript.trim().length === 0) {
        throw new WhisperError('Transcription returned empty text');
      }

      logger.info(`Transcription completed (${transcript.length} chars)`);
      return transcript.trim();
    } catch (error) {
      if (error instanceof WhisperError) throw error;
      const message = error instanceof Error ? error.message : 'Unknown transcription error';
      logger.error(`Whisper transcription failed: ${message}`);
      throw new WhisperError('Failed to transcribe audio file', { originalError: message });
    }
  },
};
