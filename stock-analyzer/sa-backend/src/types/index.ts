export enum Role {
  MEMBER = 'member',
  EXPERT = 'expert'
}

export enum WorkStatus {
  Active = 'Active',
  Busy = 'Busy',
  Away = 'Away'
}

export const PREDEFINED_TAGS = [
  'Day-Trading',
  'Swing-Trading',
  'Psychology',
  'Options-Trading',
  'BlueChips',
  'Large-Cap',
  'Small-Cap',
  'Penny-Stocks'
] as const;

export interface User {
  _id?: string;
  email: string;
  password: string;
  role: Role;
  nickname?: string;
  tags?: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Work {
  _id?: string;
  email: string;
  workStatus: WorkStatus;
  updatedAt: Date;
}

export interface RegisterDto {
  email: string;
  password: string;
  confirmPassword: string;
  role: Role;
  nickname?: string;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface UpdateNicknameDto {
  nickname: string;
}

export interface WorkStatusDto {
  workStatus: WorkStatus;
}

export interface AnalyzeDto {
  query: string;
  compression_enabled?: boolean;
}

export interface CompressionMetrics {
  total_original_tokens: number;
  total_compressed_tokens: number;
  total_savings_percent: number;
  by_agent?: Record<string, number>;
}

export interface AnalyzeResponse {
  symbol: string;
  recommendation: string;
  price: number | null;
  change_pct: number | null;
  volume: string | null;
  technicals: Record<string, any>;
  fundamentals: Record<string, any>;
  news: Array<{
    title: string;
    source: string;
    published: string;
    url: string;
  }>;
  sentiment: Record<string, any>;
  compression?: CompressionMetrics;
}
