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

export enum ChatterType {
  User = 'user',
  AI = 'ai',
  Expert = 'expert'
}

export type Message = {
  id: string
  chatterType: ChatterType
  text: string
  loading?: boolean
}

export type Technicals = {
  rsi?: number
  rsi_signal?: string
  macd?: number
  macd_signal?: number
  macd_histogram?: number
  macd_momentum?: string
  sma_20?: number
  sma_50?: number
  ema_12?: number
  ema_26?: number
  trend?: string
}

export type Fundamentals = {
  pe?: number
  forward_pe?: number
  eps?: number
  high_52w?: number
  low_52w?: number
  market_cap?: string
}

export type NewsArticle = {
  title: string
  source: string
  published?: string
  url?: string
}

export type Candle = {
  time: string
  open: number
  high: number
  low: number
  close: number
}

export type Analysis = {
  symbol: string
  recommendation: string
  price?: number
  change_pct?: number
  volume?: string
  technicals?: Technicals
  fundamentals?: Fundamentals
  news?: NewsArticle[]
  sentiment?: { score?: number; signal?: string }
}

export type ChatSession = {
  id: string
  timestamp: number
  messages: Message[]
  userEmail?: string
}
