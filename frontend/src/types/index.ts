export interface User {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export type MeetingStatus = 'UPLOADING' | 'TRANSCRIBING' | 'SUMMARIZING' | 'COMPLETED' | 'FAILED';

export interface ActionItem {
  task: string;
  owner: string;
  deadline: string;
}

export interface Meeting {
  id: string;
  title: string;
  originalAudio: string;
  mimeType: string | null;
  fileSize: number | null;
  transcript: string | null;
  summary: string | null;
  keyPoints: string[] | null;
  decisions: string[] | null;
  actionItems: ActionItem[] | null;
  followUps: string[] | null;
  duration: number | null;
  status: MeetingStatus;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
  userId: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface MeetingStats {
  total: number;
  completed: number;
  processing: number;
  failed: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  errors?: unknown;
}
