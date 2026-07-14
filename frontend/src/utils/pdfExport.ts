import jsPDF from 'jspdf';
import { Meeting } from '@/types';
import { formatDateTime, formatDuration } from './format';

const MARGIN = 15;
const PAGE_WIDTH = 210;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2;

export function exportMeetingSummaryToPdf(meeting: Meeting): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  let y = MARGIN;

  const addSpace = (amount: number) => {
    y += amount;
    if (y > 280) {
      doc.addPage();
      y = MARGIN;
    }
  };

  const addHeading = (text: string) => {
    addSpace(9);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.setTextColor(30, 30, 40);
    doc.text(text, MARGIN, y);
    doc.setDrawColor(124, 111, 240);
    doc.setLineWidth(0.5);
    doc.line(MARGIN, y + 2, MARGIN + 30, y + 2);
  };

  const addParagraph = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(60, 60, 70);
    const lines = doc.splitTextToSize(text, CONTENT_WIDTH);
    lines.forEach((line: string) => {
      addSpace(5.5);
      doc.text(line, MARGIN, y);
    });
  };

  const addBullet = (text: string) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(60, 60, 70);
    const lines = doc.splitTextToSize(text, CONTENT_WIDTH - 6);
    lines.forEach((line: string, idx: number) => {
      addSpace(5.5);
      doc.text(idx === 0 ? `•  ${line}` : `   ${line}`, MARGIN, y);
    });
  };

  // Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(20, 20, 30);
  doc.text(meeting.title, MARGIN, y);

  addSpace(7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(120, 120, 130);
  doc.text(
    `Generated ${formatDateTime(new Date().toISOString())}  •  Meeting date ${formatDateTime(meeting.createdAt)}  •  Duration ${formatDuration(meeting.duration)}`,
    MARGIN,
    y
  );

  if (meeting.summary) {
    addHeading('Executive Summary');
    addParagraph(meeting.summary);
  }

  if (meeting.keyPoints?.length) {
    addHeading('Key Discussion Points');
    meeting.keyPoints.forEach((point) => addBullet(point));
  }

  if (meeting.decisions?.length) {
    addHeading('Decisions Taken');
    meeting.decisions.forEach((d) => addBullet(d));
  }

  if (meeting.actionItems?.length) {
    addHeading('Action Items');
    meeting.actionItems.forEach((item) => {
      addBullet(`${item.task} — Owner: ${item.owner}, Deadline: ${item.deadline}`);
    });
  }

  if (meeting.followUps?.length) {
    addHeading('Follow-up Tasks');
    meeting.followUps.forEach((f) => addBullet(f));
  }

  doc.save(`${meeting.title.replace(/[^a-z0-9]/gi, '_')}_summary.pdf`);
}
