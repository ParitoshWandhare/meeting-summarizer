import { useState } from 'react';
import { Plus, Search, Video, CheckCircle2, Loader2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard } from '@/components/dashboard/StatCard';
import { MeetingCard } from '@/components/meeting/MeetingCard';
import { UploadDialog } from '@/components/meeting/UploadDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useMeetings, useMeetingStats, useDeleteMeeting } from '@/hooks/useMeetings';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/hooks/useToast';
import { getErrorMessage } from '@/api/client';
import { Meeting } from '@/types';

export function DashboardPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [meetingToDelete, setMeetingToDelete] = useState<Meeting | null>(null);
  const debouncedSearch = useDebounce(search, 400);
  const { toast } = useToast();

  const { data: stats } = useMeetingStats();
  const { data, isLoading, isFetching } = useMeetings({ page, limit: 9, search: debouncedSearch || undefined });
  const deleteMutation = useDeleteMeeting();

  const handleDelete = async () => {
    if (!meetingToDelete) return;
    try {
      await deleteMutation.mutateAsync(meetingToDelete.id);
      toast({ title: 'Meeting deleted', variant: 'success' });
      setMeetingToDelete(null);
    } catch (error) {
      toast({ title: 'Delete failed', description: getErrorMessage(error), variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="mt-1 text-sm text-muted-foreground">Manage and review your meeting summaries.</p>
        </div>
        <Button onClick={() => setUploadOpen(true)} className="gap-2">
          <Plus className="h-4 w-4" />
          Upload meeting
        </Button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total meetings" value={stats?.total ?? 0} icon={Video} accent="primary" />
        <StatCard label="Completed" value={stats?.completed ?? 0} icon={CheckCircle2} accent="success" />
        <StatCard label="Processing" value={stats?.processing ?? 0} icon={Loader2} accent="warning" />
        <StatCard label="Failed" value={stats?.failed ?? 0} icon={AlertCircle} accent="destructive" />
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search meetings by title…"
          className="pl-9"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : !data || data.items.length === 0 ? (
        <EmptyState
          title={debouncedSearch ? 'No meetings match your search' : 'No meetings yet'}
          description={
            debouncedSearch
              ? 'Try a different title, or clear your search to see all meetings.'
              : 'Upload your first meeting recording to get an AI-generated transcript and summary.'
          }
          action={
            !debouncedSearch && (
              <Button onClick={() => setUploadOpen(true)} className="gap-2">
                <Plus className="h-4 w-4" />
                Upload your first meeting
              </Button>
            )
          }
        />
      ) : (
        <>
          <div className={`grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 ${isFetching ? 'opacity-60' : ''}`}>
            {data.items.map((meeting) => (
              <MeetingCard key={meeting.id} meeting={meeting} onDelete={setMeetingToDelete} />
            ))}
          </div>

          {data.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <Button variant="outline" size="icon" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {data.page} of {data.totalPages}
              </span>
              <Button
                variant="outline"
                size="icon"
                disabled={page >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}

      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen} />

      <ConfirmDialog
        open={!!meetingToDelete}
        onOpenChange={(open) => !open && setMeetingToDelete(null)}
        title="Delete this meeting?"
        description={`"${meetingToDelete?.title}" and its audio file will be permanently deleted. This action cannot be undone.`}
        confirmLabel="Delete meeting"
        isLoading={deleteMutation.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
