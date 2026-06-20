export const analyzeSchema = {
  type: 'object',
  required: ['query'],
  properties: {
    query: { type: 'string', minLength: 1 },
    compression_enabled: { type: 'boolean', default: true }
  }
};

export const analyzeResponseSchema = {
  type: 'object',
  properties: {
    symbol: { type: 'string' },
    recommendation: { type: 'string' },
    price: { type: ['number', 'null'] },
    change_pct: { type: ['number', 'null'] },
    volume: { type: ['string', 'null'] },
    technicals: { type: 'object' },
    fundamentals: { type: 'object' },
    news: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          source: { type: 'string' },
          published: { type: 'string' },
          url: { type: 'string' }
        }
      }
    },
    sentiment: { type: 'object' }
  }
};
