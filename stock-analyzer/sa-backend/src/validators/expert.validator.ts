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
      type: 'object',
      properties: {
        freeMode: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' }
          }
        },
        hourlyRateMode: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            value: { type: 'number' }
          }
        }
      }
    }
  }
};

export const expertSettingsSchema = {
  type: 'object',
  required: ['nickname', 'workStatus', 'pricingModes'],
  properties: {
    nickname: { type: 'string', minLength: 2 },
    workStatus: { type: 'string', enum: ['Active', 'Busy', 'Away'] },
    pricingModes: {
      type: 'object',
      properties: {
        freeMode: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' }
          }
        },
        hourlyRateMode: {
          type: 'object',
          properties: {
            enabled: { type: 'boolean' },
            value: { type: 'number' }
          }
        }
      }
    }
  }
};
