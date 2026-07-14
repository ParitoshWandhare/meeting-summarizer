import { CheckCircle2, AlertCircle, Loader2, UploadCloud } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { MeetingStatus } from '@/types';

const STATUS_CONFIG: Record<MeetingStatus, { label: string; variant: 'default' | 'success' | 'warning' | 'destructive'; icon: typeof CheckCircle2 }> = {
  UPLOADING: { label: 'Uploading', variant: 'warning', icon: UploadCloud },
  TRANSCRIBING: { label: 'Transcribing', variant: 'default', icon: Loader2 },
  SUMMARIZING: { label: 'Summarizing', variant: 'default', icon: Loader2 },
  COMPLETED: { label: 'Completed', variant: 'success', icon: CheckCircle2 },
  FAILED: { label: 'Failed', variant: 'destructive', icon: AlertCircle },
};

export function StatusBadge({ status }: { status: MeetingStatus }) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;
  const isSpinning = status === 'TRANSCRIBING' || status === 'SUMMARIZING';

  return (
    <Badge variant={config.variant}>
      <Icon className={isSpinning ? 'h-3 w-3 animate-spin' : 'h-3 w-3'} />
      {config.label}
    </Badge>
  );
}
