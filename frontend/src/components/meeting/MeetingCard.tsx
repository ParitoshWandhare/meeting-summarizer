import { Link } from 'react-router-dom';
import { Clock, Trash2, FileText } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Meeting } from '@/types';
import { formatDuration, formatRelativeTime, wordCount } from '@/utils/format';

interface MeetingCardProps {
  meeting: Meeting;
  onDelete: (meeting: Meeting) => void;
}

export function MeetingCard({ meeting, onDelete }: MeetingCardProps) {
  return (
    <Card className="group flex flex-col transition-transform duration-200 hover:-translate-y-0.5">
      <CardHeader className="flex-row items-start justify-between gap-2 space-y-0">
        <div className="min-w-0 flex-1">
          <Link to={`/meetings/${meeting.id}`} className="line-clamp-1 font-display text-base font-semibold hover:text-primary">
            {meeting.title}
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">{formatRelativeTime(meeting.createdAt)}</p>
        </div>
        <StatusBadge status={meeting.status} />
      </CardHeader>
      <CardContent className="flex flex-1 flex-col gap-3">
        <p className="line-clamp-3 flex-1 text-sm text-muted-foreground">
          {meeting.summary || 'Summary will appear here once processing completes.'}
        </p>

        <div className="flex items-center justify-between border-t border-border pt-3">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {formatDuration(meeting.duration)}
            </span>
            <span className="flex items-center gap-1">
              <FileText className="h-3.5 w-3.5" />
              {wordCount(meeting.transcript)} words
            </span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7 text-muted-foreground hover:text-destructive"
            onClick={() => onDelete(meeting)}
            title="Delete meeting"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
