export enum Role {
  MEMBER = 'member',
  EXPERT = 'expert'
}

export enum WorkStatus {
  Active = 'Active',
  Busy = 'Busy',
  Away = 'Away'
}

export interface User {
  _id?: string;
  email: string;
  password: string;
  role: Role;
  nickname?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Work {
  _id?: string;
  userEmail: string;
  workStatus: WorkStatus;
  updatedAt: Date;
}

export interface PriceRate {
  _id?: string;
  userEmail: string;
  pricingModes: PricingMode[];
}

export interface PricingMode {
  mode: 'free' | 'hourly' | 'project';
  hourlyRate?: number;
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

export interface PriceRatesDto {
  pricingModes: PricingMode[];
}

export interface AnalyzeDto {
  query: string;
}

export interface AnalyzeResponse {
  result: string;
}
