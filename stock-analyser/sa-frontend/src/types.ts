export type Message = {
  id: string
  role: "user" | "ai"
  text: string
  loading?: boolean
}

export type Analysis = {
  symbol: string
  recommendation: string
}
