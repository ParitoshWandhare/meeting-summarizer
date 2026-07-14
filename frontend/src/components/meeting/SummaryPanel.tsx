import { CheckSquare, ListChecks, Lightbulb, ArrowRightCircle, Download, FileText } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/common/CopyButton';
import { Meeting } from '@/types';
import { exportMeetingSummaryToPdf } from '@/utils/pdfExport';

function summaryToPlainText(meeting: Meeting): string {
  const parts: string[] = [];
  if (meeting.summary) parts.push(`EXECUTIVE SUMMARY\n${meeting.summary}`);
  if (meeting.keyPoints?.length) parts.push(`KEY DISCUSSION POINTS\n${meeting.keyPoints.map((p) => `- ${p}`).join('\n')}`);
  if (meeting.decisions?.length) parts.push(`DECISIONS\n${meeting.decisions.map((d) => `- ${d}`).join('\n')}`);
  if (meeting.actionItems?.length)
    parts.push(
      `ACTION ITEMS\n${meeting.actionItems.map((a) => `- ${a.task} (Owner: ${a.owner}, Deadline: ${a.deadline})`).join('\n')}`
    );
  if (meeting.followUps?.length) parts.push(`FOLLOW-UPS\n${meeting.followUps.map((f) => `- ${f}`).join('\n')}`);
  return parts.join('\n\n');
}

export function SummaryPanel({ meeting }: { meeting: Meeting }) {
  if (!meeting.summary) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>AI Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {meeting.status === 'FAILED'
              ? 'Summary generation failed. You can edit the transcript and regenerate it.'
              : 'The AI-generated summary will appear here once processing completes.'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary" />
            Executive Summary
          </CardTitle>
          <div className="flex gap-2">
            <CopyButton text={meeting.summary} />
            <Button variant="outline" size="sm" onClick={() => exportMeetingSummaryToPdf(meeting)} className="gap-1.5">
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm leading-relaxed text-foreground/90">{meeting.summary}</p>
        </CardContent>
      </Card>

      {!!meeting.keyPoints?.length && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-warning" />
              Key Discussion Points
            </CardTitle>
            <CopyButton text={meeting.keyPoints.map((p) => `• ${p}`).join('\n')} />
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {meeting.keyPoints.map((point, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed text-foreground/90">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning" />
                  {point}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {!!meeting.decisions?.length && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-teal" />
              Decisions Taken
            </CardTitle>
            <CopyButton text={meeting.decisions.map((d) => `• ${d}`).join('\n')} />
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {meeting.decisions.map((decision, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed text-foreground/90">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal" />
                  {decision}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {!!meeting.actionItems?.length && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-success" />
              Action Items
            </CardTitle>
            <CopyButton
              text={meeting.actionItems.map((a) => `• ${a.task} — Owner: ${a.owner}, Deadline: ${a.deadline}`).join('\n')}
            />
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Task</th>
                    <th className="pb-2 pr-4 font-medium">Owner</th>
                    <th className="pb-2 font-medium">Deadline</th>
                  </tr>
                </thead>
                <tbody>
                  {meeting.actionItems.map((item, i) => (
                    <tr key={i} className="border-b border-border/50 last:border-0">
                      <td className="py-2.5 pr-4 text-foreground/90">{item.task}</td>
                      <td className="py-2.5 pr-4 text-muted-foreground">{item.owner}</td>
                      <td className="py-2.5 text-muted-foreground">{item.deadline}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {!!meeting.followUps?.length && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle className="flex items-center gap-2">
              <ArrowRightCircle className="h-4 w-4 text-violet" />
              Follow-up Tasks
            </CardTitle>
            <CopyButton text={meeting.followUps.map((f) => `• ${f}`).join('\n')} />
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {meeting.followUps.map((item, i) => (
                <li key={i} className="flex gap-2 text-sm leading-relaxed text-foreground/90">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-violet" />
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <CopyButton text={summaryToPlainText(meeting)} label="Copy full summary" />
    </div>
  );
}
