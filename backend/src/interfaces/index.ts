export interface ActionItem {
  task: string;
  owner: string;
  deadline: string;
}

export interface AiSummaryResult {
  summary: string;
  keyPoints: string[];
  decisions: string[];
  actionItems: ActionItem[];
  followUps: string[];
}

export interface AuthTokenPayload {
  userId: string;
  email: string;
}

export interface PaginationQuery {
  page?: number;
  limit?: number;
  search?: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
