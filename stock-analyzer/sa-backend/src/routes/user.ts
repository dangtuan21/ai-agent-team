import { FastifyInstance } from 'fastify';
import { UserSettingsService } from '../services/user-settings.service';
import { Role } from '../types';

export async function userRoutes(fastify: FastifyInstance) {
  const userSettingsService = new UserSettingsService();

  fastify.get('/api/user/settings', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      if (payload.role !== Role.EXPERT) {
        return reply.status(403).send({ detail: 'Expert access required' });
      }
      const settings = await userSettingsService.getSettings(payload.email);
      return reply.send(settings);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });
}
