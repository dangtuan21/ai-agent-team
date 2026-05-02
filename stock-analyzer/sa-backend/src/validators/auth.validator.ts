export const registerSchema = {
  type: 'object',
  required: ['email', 'password', 'confirmPassword', 'role'],
  properties: {
    email: { type: 'string', format: 'email' },
    password: { type: 'string', minLength: 6 },
    confirmPassword: { type: 'string', minLength: 6 },
    role: { type: 'string', enum: ['member', 'expert'] },
    nickname: { type: 'string' }
  }
};

export const loginSchema = {
  type: 'object',
  required: ['email', 'password'],
  properties: {
    email: { type: 'string', format: 'email' },
    password: { type: 'string' }
  }
};

export const updateNicknameSchema = {
  type: 'object',
  required: ['nickname'],
  properties: {
    nickname: { type: 'string', minLength: 2 }
  }
};

export const userResponseSchema = {
  type: 'object',
  properties: {
    _id: { type: 'string' },
    email: { type: 'string' },
    role: { type: 'string' },
    nickname: { type: 'string' },
    createdAt: { type: 'string' },
    updatedAt: { type: 'string' }
  }
};
