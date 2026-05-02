export const analyzeSchema = {
  type: 'object',
  required: ['query'],
  properties: {
    query: { type: 'string', minLength: 1 }
  }
};

export const analyzeResponseSchema = {
  type: 'object',
  properties: {
    result: { type: 'string' }
  }
};
