import { apiClient, API_BASE_URL } from './client';
import { ApiResponse, Meeting, MeetingStats, PaginatedResult } from '@/types';

export interface ListMeetingsParams {
  page?: number;
  limit?: number;
  search?: string;
}

export const meetingApi = {
  async upload(file: File, title: string, onProgress?: (percent: number) => void): Promise<Meeting> {
    const formData = new FormData();
    formData.append('audio', file);
    if (title) formData.append('title', title);

    const { data } = await apiClient.post<ApiResponse<Meeting>>('/meetings/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (event) => {
        if (onProgress && event.total) {
          onProgress(Math.round((event.loaded / event.total) * 100));
        }
      },
    });
    return data.data;
  },

  async list(params: ListMeetingsParams): Promise<PaginatedResult<Meeting>> {
    const { data } = await apiClient.get<ApiResponse<PaginatedResult<Meeting>>>('/meetings', { params });
    return data.data;
  },

  async getById(id: string): Promise<Meeting> {
    const { data } = await apiClient.get<ApiResponse<Meeting>>(`/meetings/${id}`);
    return data.data;
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/meetings/${id}`);
  },

  async updateTranscript(id: string, transcript: string): Promise<Meeting> {
    const { data } = await apiClient.patch<ApiResponse<Meeting>>(`/meetings/${id}/transcript`, { transcript });
    return data.data;
  },

  async regenerateSummary(id: string): Promise<Meeting> {
    const { data } = await apiClient.post<ApiResponse<Meeting>>(`/meetings/${id}/regenerate-summary`);
    return data.data;
  },

  async getStats(): Promise<MeetingStats> {
    const { data } = await apiClient.get<ApiResponse<MeetingStats>>('/meetings/stats');
    return data.data;
  },

  getAudioUrl(id: string): string {
    return `${API_BASE_URL}/api/meetings/${id}/audio`;
  },
};
