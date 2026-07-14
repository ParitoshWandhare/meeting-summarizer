import { Router } from 'express';
import { meetingController } from '../controllers/meeting.controller';
import { authenticate } from '../middleware/auth';
import { uploadAudio } from '../middleware/upload';
import { asyncHandler } from '../utils/asyncHandler';

const router = Router();

router.use(authenticate);

router.get('/stats', asyncHandler(meetingController.stats));
router.get('/', asyncHandler(meetingController.list));
router.post('/upload', uploadAudio.single('audio'), asyncHandler(meetingController.upload));
router.get('/:id', asyncHandler(meetingController.getById));
router.get('/:id/audio', asyncHandler(meetingController.streamAudio));
router.delete('/:id', asyncHandler(meetingController.remove));
router.patch('/:id/transcript', asyncHandler(meetingController.updateTranscript));
router.post('/:id/regenerate-summary', asyncHandler(meetingController.regenerateSummary));

export default router;
