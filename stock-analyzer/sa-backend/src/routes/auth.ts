import { FastifyInstance } from 'fastify';
import { AuthService } from '../services/auth.service';
import { registerSchema, loginSchema, updateNicknameSchema, userResponseSchema } from '../validators/auth.validator';
import { Role } from '../types';

export async function authRoutes(fastify: FastifyInstance) {
  const authService = new AuthService();

  fastify.post('/api/auth/register', {
    schema: {
      body: registerSchema,
      response: { 201: userResponseSchema }
    }
  }, async (request, reply) => {
    try {
      const user = await authService.register(request.body as any);
      return reply.status(201).send(user);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  fastify.post('/api/auth/login', {
    schema: {
      body: loginSchema
    }
  }, async (request, reply) => {
    try {
      const result = await authService.login(request.body as any);
      const token = fastify.jwt.sign({ 
        userId: (result.user as any)._id?.toString(),
        email: result.user.email, 
        role: result.user.role,
        nickname: result.user.nickname 
      });
      return reply.send({ user: result.user, token });
    } catch (error: any) {
      return reply.status(401).send({ detail: error.message });
    }
  });

  fastify.get('/api/auth/me', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const user = await authService.getMe(payload.email);
      return reply.send(user);
    } catch (error: any) {
      return reply.status(404).send({ detail: error.message });
    }
  });

  fastify.put('/api/auth/nickname', {
    onRequest: [fastify.authenticate],
    schema: {
      body: updateNicknameSchema,
      response: { 200: userResponseSchema }
    }
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const { nickname } = request.body as any;
      const user = await authService.updateNickname(payload.email, nickname);
      return reply.send(user);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  fastify.post('/api/auth/logout', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      await authService.logout(payload.email, payload.role as Role);
      return reply.send({ message: 'Logged out successfully' });
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });
}
