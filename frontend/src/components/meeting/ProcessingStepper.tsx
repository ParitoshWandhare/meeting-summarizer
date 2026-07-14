import { Check, Loader2, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { MeetingStatus } from '@/types';

const STEPS: { key: MeetingStatus; label: string }[] = [
  { key: 'UPLOADING', label: 'Uploading' },
  { key: 'TRANSCRIBING', label: 'Transcribing' },
  { key: 'SUMMARIZING', label: 'Summarizing' },
  { key: 'COMPLETED', label: 'Completed' },
];

const ORDER: MeetingStatus[] = ['UPLOADING', 'TRANSCRIBING', 'SUMMARIZING', 'COMPLETED'];

export function ProcessingStepper({ status, errorMessage }: { status: MeetingStatus; errorMessage?: string | null }) {
  const currentIndex = status === 'FAILED' ? ORDER.length : ORDER.indexOf(status);

  return (
    <div>
      <div className="flex items-center">
        {STEPS.map((step, index) => {
          const isComplete = status !== 'FAILED' && index < currentIndex;
          const isCurrent = status !== 'FAILED' && index === currentIndex;
          const isFailedHere = status === 'FAILED' && index === ORDER.indexOf('UPLOADING') + STEPS.length - 1;
          const isDone = status === 'COMPLETED';

          return (
            <div key={step.key} className="flex flex-1 items-center last:flex-initial">
              <div className="flex flex-col items-center gap-2">
                <div
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full border-2 text-xs font-semibold transition-colors',
                    isDone && 'border-success bg-success/15 text-success',
                    isComplete && !isDone && 'border-primary bg-primary/15 text-primary',
                    isCurrent && 'border-primary bg-primary/10 text-primary',
                    !isComplete && !isCurrent && status !== 'FAILED' && 'border-border text-muted-foreground',
                    status === 'FAILED' && !isDone && 'border-border text-muted-foreground'
                  )}
                >
                  {isComplete || isDone ? (
                    <Check className="h-4 w-4" />
                  ) : isCurrent ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    index + 1
                  )}
                </div>
                <span className={cn('text-xs font-medium', (isCurrent || isComplete || isDone) ? 'text-foreground' : 'text-muted-foreground')}>
                  {step.label}
                </span>
              </div>
              {index < STEPS.length - 1 && (
                <div className={cn('mx-2 h-0.5 flex-1 rounded-full', isComplete || isDone ? 'bg-primary' : 'bg-border')} />
              )}
            </div>
          );
        })}
      </div>
      {status === 'FAILED' && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          <X className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMessage || 'Processing failed. Please try again.'}</span>
        </div>
      )}
    </div>
  );
}
