import { useState } from 'react';
import { Pencil, Save, X, RefreshCw } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CopyButton } from '@/components/common/CopyButton';
import { useToast } from '@/hooks/useToast';
import { useUpdateTranscript, useRegenerateSummary } from '@/hooks/useMeetings';
import { getErrorMessage } from '@/api/client';
import { wordCount } from '@/utils/format';
import { Meeting } from '@/types';

const EDITABLE_STATUSES = new Set(['COMPLETED', 'FAILED']);

export function TranscriptPanel({ meeting }: { meeting: Meeting }) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(meeting.transcript || '');
  const { toast } = useToast();
  const updateTranscript = useUpdateTranscript();
  const regenerateSummary = useRegenerateSummary();

  const canEdit = EDITABLE_STATUSES.has(meeting.status);

  const startEditing = () => {
    setDraft(meeting.transcript || '');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    setIsEditing(false);
    setDraft(meeting.transcript || '');
  };

  const saveTranscript = async () => {
    try {
      await updateTranscript.mutateAsync({ id: meeting.id, transcript: draft });
      toast({ title: 'Transcript updated', variant: 'success' });
      setIsEditing(false);
    } catch (error) {
      toast({ title: 'Update failed', description: getErrorMessage(error), variant: 'destructive' });
    }
  };

  const handleRegenerate = async () => {
    try {
      await regenerateSummary.mutateAsync(meeting.id);
      toast({ title: 'Summary regenerated', description: 'The AI summary was rebuilt from the current transcript.', variant: 'success' });
    } catch (error) {
      toast({ title: 'Regeneration failed', description: getErrorMessage(error), variant: 'destructive' });
    }
  };

  if (!meeting.transcript) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Transcript</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">The transcript will appear here once transcription completes.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <div>
          <CardTitle>Transcript</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">{wordCount(meeting.transcript)} words</p>
        </div>
        <div className="flex items-center gap-2">
          {!isEditing && <CopyButton text={meeting.transcript} />}
          {!isEditing && canEdit && (
            <Button variant="outline" size="sm" onClick={startEditing} className="gap-1.5">
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent>
        {isEditing ? (
          <div className="space-y-3">
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="min-h-[280px] font-mono text-sm leading-relaxed"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">{wordCount(draft)} words</p>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={cancelEditing} className="gap-1.5">
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={saveTranscript}
                  isLoading={updateTranscript.isPending}
                  disabled={!draft.trim()}
                  className="gap-1.5"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save changes
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <p className="max-h-[420px] overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
              {meeting.transcript}
            </p>
            {canEdit && (
              <div className="mt-4 flex justify-end border-t border-border pt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleRegenerate}
                  isLoading={regenerateSummary.isPending}
                  className="gap-1.5"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Regenerate summary from transcript
                </Button>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
