import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Trash2, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { ProcessingStepper } from '@/components/meeting/ProcessingStepper';
import { AudioPlayer } from '@/components/meeting/AudioPlayer';
import { TranscriptPanel } from '@/components/meeting/TranscriptPanel';
import { SummaryPanel } from '@/components/meeting/SummaryPanel';
import { useMeeting, useDeleteMeeting } from '@/hooks/useMeetings';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/api/client';
import { formatDateTime } from '@/utils/format';

export function MeetingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: meeting, isLoading } = useMeeting(id, { pollWhileProcessing: true });
  const deleteMutation = useDeleteMeeting();

  const handleDelete = async () => {
    if (!id) return;
    try {
      await deleteMutation.mutateAsync(id);
      toast({ title: 'Meeting deleted', variant: 'success' });
      navigate('/dashboard');
    } catch (error) {
      toast({ title: 'Delete failed', description: getErrorMessage(error), variant: 'destructive' });
    }
  };

  if (isLoading || !meeting) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  const isProcessing = meeting.status === 'UPLOADING' || meeting.status === 'TRANSCRIBING' || meeting.status === 'SUMMARIZING';

  return (
    <div className="space-y-6">
      <div>
        <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
      </div>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight">{meeting.title}</h1>
            <StatusBadge status={meeting.status} />
          </div>
          <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            {formatDateTime(meeting.createdAt)}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setDeleteOpen(true)} className="gap-1.5 text-destructive hover:text-destructive">
          <Trash2 className="h-3.5 w-3.5" />
          Delete meeting
        </Button>
      </div>

      {isProcessing && (
        <div className="glass-card rounded-xl p-6">
          <ProcessingStepper status={meeting.status} errorMessage={meeting.errorMessage} />
          <p className="mt-4 text-center text-sm text-muted-foreground">
            This page updates automatically as your meeting is processed.
          </p>
        </div>
      )}

      {meeting.status === 'FAILED' && !isProcessing && (
        <div className="glass-card rounded-xl p-6">
          <ProcessingStepper status={meeting.status} errorMessage={meeting.errorMessage} />
        </div>
      )}

      <AudioPlayer meetingId={meeting.id} title={meeting.title} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <TranscriptPanel meeting={meeting} />
        <SummaryPanel meeting={meeting} />
      </div>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this meeting?"
        description={`"${meeting.title}" and its audio file will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Delete meeting"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
