export const workStatusSchema = {
  type: 'object',
  required: ['workStatus'],
  properties: {
    workStatus: { type: 'string', enum: ['Active', 'Busy', 'Away'] }
  }
};

export const priceRatesSchema = {
  type: 'object',
  required: ['pricingModes'],
  properties: {
    pricingModes: {
      type: 'array',
      items: {
        type: 'object',
        required: ['mode'],
        properties: {
          mode: { type: 'string', enum: ['free', 'hourly', 'project'] },
          hourlyRate: { type: 'number' }
        }
      }
    }
  }
};
