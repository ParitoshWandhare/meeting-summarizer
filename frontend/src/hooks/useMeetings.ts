import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { meetingApi, ListMeetingsParams } from '@/api/meeting.api';

export const meetingKeys = {
  all: ['meetings'] as const,
  list: (params: ListMeetingsParams) => [...meetingKeys.all, 'list', params] as const,
  detail: (id: string) => [...meetingKeys.all, 'detail', id] as const,
  stats: () => [...meetingKeys.all, 'stats'] as const,
};

export function useMeetings(params: ListMeetingsParams) {
  return useQuery({
    queryKey: meetingKeys.list(params),
    queryFn: () => meetingApi.list(params),
    placeholderData: (prev) => prev,
  });
}

export function useMeetingStats() {
  return useQuery({
    queryKey: meetingKeys.stats(),
    queryFn: () => meetingApi.getStats(),
  });
}

export function useMeeting(id: string | undefined, options?: { pollWhileProcessing?: boolean }) {
  return useQuery({
    queryKey: meetingKeys.detail(id || ''),
    queryFn: () => meetingApi.getById(id as string),
    enabled: !!id,
    refetchInterval: (query) => {
      if (!options?.pollWhileProcessing) return false;
      const status = query.state.data?.status;
      return status === 'UPLOADING' || status === 'TRANSCRIBING' || status === 'SUMMARIZING' ? 3000 : false;
    },
  });
}

export function useDeleteMeeting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => meetingApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: meetingKeys.all });
    },
  });
}

export function useUpdateTranscript() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, transcript }: { id: string; transcript: string }) => meetingApi.updateTranscript(id, transcript),
    onSuccess: (data) => {
      queryClient.setQueryData(meetingKeys.detail(data.id), data);
    },
  });
}

export function useRegenerateSummary() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => meetingApi.regenerateSummary(id),
    onSuccess: (data) => {
      queryClient.setQueryData(meetingKeys.detail(data.id), data);
      queryClient.invalidateQueries({ queryKey: meetingKeys.all });
    },
  });
}
