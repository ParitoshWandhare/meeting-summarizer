import fs from 'fs';
import path from 'path';
import { Request, Response } from 'express';
import { meetingService } from '../services/meeting.service';
import { FileUploadError, NotFoundError } from '../utils/errors';
import { listMeetingsQuerySchema, updateTranscriptSchema } from '../validations/meeting.validation';
import { uploadRootDir } from '../middleware/upload';

export const meetingController = {
  async upload(req: Request, res: Response): Promise<void> {
    if (!req.file) {
      throw new FileUploadError('No audio file was provided');
    }

    const meeting = await meetingService.uploadAndProcess({
      userId: req.user!.userId,
      title: req.body.title,
      file: req.file,
    });

    res.status(201).json({
      success: true,
      message: 'Audio uploaded successfully. Processing has started.',
      data: meeting,
    });
  },

  async list(req: Request, res: Response): Promise<void> {
    const { page, limit, search } = listMeetingsQuerySchema.parse(req.query);
    const result = await meetingService.listMeetings(req.user!.userId, page, limit, search);
    res.status(200).json({ success: true, data: result });
  },

  async getById(req: Request, res: Response): Promise<void> {
    const meeting = await meetingService.getMeetingById(req.params.id, req.user!.userId);
    res.status(200).json({ success: true, data: meeting });
  },

  async streamAudio(req: Request, res: Response): Promise<void> {
    const meeting = await meetingService.getMeetingById(req.params.id, req.user!.userId);
    const absolutePath = path.join(uploadRootDir, meeting.originalAudio);

    if (!fs.existsSync(absolutePath)) {
      throw new NotFoundError('Audio file not found on server');
    }

    res.setHeader('Content-Type', meeting.mimeType || 'audio/mpeg');
    fs.createReadStream(absolutePath).pipe(res);
  },

  async remove(req: Request, res: Response): Promise<void> {
    await meetingService.deleteMeeting(req.params.id, req.user!.userId);
    res.status(200).json({ success: true, message: 'Meeting deleted successfully' });
  },

  async updateTranscript(req: Request, res: Response): Promise<void> {
    const { transcript } = updateTranscriptSchema.parse(req.body);
    const meeting = await meetingService.updateTranscript(req.params.id, req.user!.userId, transcript);
    res.status(200).json({ success: true, message: 'Transcript updated', data: meeting });
  },

  async regenerateSummary(req: Request, res: Response): Promise<void> {
    const meeting = await meetingService.regenerateSummary(req.params.id, req.user!.userId);
    res.status(200).json({ success: true, message: 'Summary regenerated', data: meeting });
  },

  async stats(req: Request, res: Response): Promise<void> {
    const stats = await meetingService.getStats(req.user!.userId);
    res.status(200).json({ success: true, data: stats });
  },
};
