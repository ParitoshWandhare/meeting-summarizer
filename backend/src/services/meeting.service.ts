import fs from 'fs';
import path from 'path';
import { parseFile } from 'music-metadata';
import { Meeting, MeetingStatus, Prisma } from "@prisma/client";
import { meetingRepository } from '../repositories/meeting.repository';
import { whisperService } from './whisper.service';
import { openaiService } from './openai.service';
import { NotFoundError, ValidationError } from '../utils/errors';
import { logger } from '../utils/logger';
import { uploadRootDir } from '../middleware/upload';
import { PaginatedResult } from '../interfaces';


interface UploadMeetingParams {
  userId: string;
  title?: string;
  file: Express.Multer.File;
}

async function getAudioDuration(filePath: string): Promise<number | undefined> {
  try {
    const metadata = await parseFile(filePath);
    return metadata.format.duration;
  } catch (error) {
    logger.warn(`Could not read audio duration for ${filePath}`, {
      error: error instanceof Error ? error.message : error,
    });
    return undefined;
  }
}

/**
 * Runs transcription + summarization in the background and persists progress.
 * Errors are captured on the meeting record (status = FAILED) rather than thrown,
 * since this runs detached from the original HTTP request/response cycle.
 */
async function processMeetingPipeline(meetingId: string, absoluteAudioPath: string): Promise<void> {
  try {
    await meetingRepository.update(meetingId, { status: MeetingStatus.TRANSCRIBING });
    const transcript = await whisperService.transcribeAudio(absoluteAudioPath);
    await meetingRepository.update(meetingId, { transcript });

    await meetingRepository.update(meetingId, { status: MeetingStatus.SUMMARIZING });
    const aiResult = await openaiService.generateSummary(transcript);

    await meetingRepository.update(meetingId, {
      summary: aiResult.summary,
      keyPoints: aiResult.keyPoints,
      decisions: aiResult.decisions,
      actionItems: aiResult.actionItems as unknown as Prisma.InputJsonValue,
      followUps: aiResult.followUps,
      status: MeetingStatus.COMPLETED,
      errorMessage: null,
    });

    logger.info(`Meeting ${meetingId} processed successfully`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown processing error';
    logger.error(`Meeting ${meetingId} processing failed: ${message}`);
    await meetingRepository.update(meetingId, {
      status: MeetingStatus.FAILED,
      errorMessage: message,
    });
  }
}

export const meetingService = {
  async uploadAndProcess({ userId, title, file }: UploadMeetingParams): Promise<Meeting> {
    const duration = await getAudioDuration(file.path);
    const relativePath = path.relative(uploadRootDir, file.path);

    const meeting = await meetingRepository.create({
      title: title?.trim() || file.originalname.replace(/\.[^/.]+$/, ''),
      originalAudio: relativePath,
      mimeType: file.mimetype,
      fileSize: file.size,
      userId,
      status: MeetingStatus.UPLOADING,
    });

    if (duration) {
      await meetingRepository.update(meeting.id, { duration });
    }

    // Fire-and-forget: process transcription + summarization asynchronously
    // so the client gets an immediate response and can poll for status.
    void processMeetingPipeline(meeting.id, file.path);

    return meeting;
  },

  async listMeetings(userId: string, page: number, limit: number, search?: string): Promise<PaginatedResult<Meeting>> {
    const skip = (page - 1) * limit;
    const { items, total } = await meetingRepository.findMany({ userId, search, skip, take: limit });

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  },

  async getMeetingById(id: string, userId: string): Promise<Meeting> {
    const meeting = await meetingRepository.findById(id, userId);
    if (!meeting) {
      throw new NotFoundError('Meeting not found');
    }
    return meeting;
  },

  async deleteMeeting(id: string, userId: string): Promise<void> {
    const meeting = await meetingRepository.findById(id, userId);
    if (!meeting) {
      throw new NotFoundError('Meeting not found');
    }

    const absolutePath = path.join(uploadRootDir, meeting.originalAudio);
    if (fs.existsSync(absolutePath)) {
      fs.unlink(absolutePath, (err) => {
        if (err) logger.warn(`Failed to delete audio file ${absolutePath}: ${err.message}`);
      });
    }

    await meetingRepository.delete(id);
  },

  async updateTranscript(id: string, userId: string, transcript: string): Promise<Meeting> {
    const meeting = await meetingRepository.findById(id, userId);
    if (!meeting) {
      throw new NotFoundError('Meeting not found');
    }
    if (meeting.status === MeetingStatus.TRANSCRIBING || meeting.status === MeetingStatus.SUMMARIZING) {
      throw new ValidationError('Cannot edit transcript while processing is in progress');
    }

    return meetingRepository.update(id, { transcript });
  },

  async regenerateSummary(id: string, userId: string): Promise<Meeting> {
    const meeting = await meetingRepository.findById(id, userId);
    if (!meeting) {
      throw new NotFoundError('Meeting not found');
    }
    if (!meeting.transcript) {
      throw new ValidationError('Meeting has no transcript to summarize');
    }

    await meetingRepository.update(id, { status: MeetingStatus.SUMMARIZING, errorMessage: null });

    try {
      const aiResult = await openaiService.generateSummary(meeting.transcript);
      return await meetingRepository.update(id, {
        summary: aiResult.summary,
        keyPoints: aiResult.keyPoints,
        decisions: aiResult.decisions,
        actionItems: aiResult.actionItems as unknown as Prisma.InputJsonValue,
        followUps: aiResult.followUps,
        status: MeetingStatus.COMPLETED,
        errorMessage: null,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      await meetingRepository.update(id, { status: MeetingStatus.FAILED, errorMessage: message });
      throw error;
    }
  },

  async getStats(userId: string) {
    const [total, completed, processing, failed] = await Promise.all([
      meetingRepository.countByUser(userId),
      meetingRepository.countByStatus(userId, MeetingStatus.COMPLETED),
      Promise.all([
        meetingRepository.countByStatus(userId, MeetingStatus.TRANSCRIBING),
        meetingRepository.countByStatus(userId, MeetingStatus.SUMMARIZING),
        meetingRepository.countByStatus(userId, MeetingStatus.UPLOADING),
      ]).then((counts) => counts.reduce((a, b) => a + b, 0)),
      meetingRepository.countByStatus(userId, MeetingStatus.FAILED),
    ]);

    return { total, completed, processing, failed };
  },
};
