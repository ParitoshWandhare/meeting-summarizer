import { useCallback, useState, DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { UploadCloud, FileAudio, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { meetingApi } from '@/api/meeting.api';
import { getErrorMessage } from '@/api/client';
import { useToast } from '@/hooks/useToast';
import { meetingKeys } from '@/hooks/useMeetings';
import { formatFileSize, wordCount } from '@/utils/format';

const ACCEPTED_EXTENSIONS = ['.mp3', '.wav', '.m4a'];
const MAX_SIZE_BYTES = 100 * 1024 * 1024;

interface UploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function UploadDialog({ open, onOpenChange }: UploadDialogProps) {
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const validateAndSetFile = useCallback(
    (candidate: File) => {
      const ext = candidate.name.slice(candidate.name.lastIndexOf('.')).toLowerCase();
      if (!ACCEPTED_EXTENSIONS.includes(ext)) {
        toast({
          title: 'Unsupported file type',
          description: 'Please upload an mp3, wav, or m4a audio file.',
          variant: 'destructive',
        });
        return;
      }
      if (candidate.size > MAX_SIZE_BYTES) {
        toast({ title: 'File too large', description: 'Maximum file size is 100MB.', variant: 'destructive' });
        return;
      }
      setFile(candidate);
      if (!title) setTitle(candidate.name.replace(/\.[^/.]+$/, ''));
    },
    [title, toast]
  );

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) validateAndSetFile(dropped);
  };

  const reset = () => {
    setFile(null);
    setTitle('');
    setProgress(0);
    setIsUploading(false);
  };

  const handleClose = (next: boolean) => {
    if (!isUploading) {
      onOpenChange(next);
      if (!next) reset();
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    try {
      const meeting = await meetingApi.upload(file, title, setProgress);
      queryClient.invalidateQueries({ queryKey: meetingKeys.all });
      toast({
        title: 'Upload complete',
        description: 'Your meeting is now being transcribed and summarized.',
        variant: 'success',
      });
      onOpenChange(false);
      reset();
      navigate(`/meetings/${meeting.id}`);
    } catch (error) {
      toast({ title: 'Upload failed', description: getErrorMessage(error), variant: 'destructive' });
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Upload meeting audio</DialogTitle>
          <DialogDescription>Supported formats: MP3, WAV, M4A — up to 100MB.</DialogDescription>
        </DialogHeader>

        {!file ? (
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors ${
              isDragging ? 'border-primary bg-primary/5' : 'border-border'
            }`}
          >
            <UploadCloud className="h-10 w-10 text-muted-foreground" />
            <div>
              <p className="text-sm font-medium">Drag and drop your audio file here</p>
              <p className="text-xs text-muted-foreground">or click below to browse</p>
            </div>
            <label>
              <Input
                type="file"
                accept={ACCEPTED_EXTENSIONS.join(',')}
                className="hidden"
                onChange={(e) => {
                  const selected = e.target.files?.[0];
                  if (selected) validateAndSetFile(selected);
                }}
              />
              <span className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg bg-secondary px-4 text-sm font-medium hover:bg-secondary/80">
                Browse files
              </span>
            </label>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/40 p-3">
              <FileAudio className="h-8 w-8 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
              </div>
              {!isUploading && (
                <button onClick={() => setFile(null)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="meeting-title">Meeting title</Label>
              <Input
                id="meeting-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Q3 Product Roadmap Sync"
                disabled={isUploading}
              />
              {title && <p className="text-xs text-muted-foreground">{wordCount(title)} words</p>}
            </div>

            {isUploading && (
              <div className="space-y-1.5">
                <Progress value={progress} />
                <p className="text-right text-xs text-muted-foreground">{progress}%</p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => handleClose(false)} disabled={isUploading}>
            Cancel
          </Button>
          <Button onClick={handleUpload} disabled={!file} isLoading={isUploading}>
            Upload & process
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
