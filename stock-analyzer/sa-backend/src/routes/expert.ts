import { FastifyInstance } from 'fastify';
import { UserSettingsService } from '../services/user-settings.service';
import { expertSettingsSchema } from '../validators/expert.validator';
import { Role } from '../types';

export async function expertRoutes(fastify: FastifyInstance) {
  const userSettingsService = new UserSettingsService();

  fastify.get('/api/expert/settings', {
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

  fastify.get('/api/expert/all', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const allSettings = await userSettingsService.getAllSettings();
      
      // Transform to match frontend expected format
      const experts = allSettings.map(settings => ({
        userEmail: settings.userEmail,
        nickname: settings.nickname,
        workStatus: settings.workStatus,
        updatedAt: settings.updatedAt.toISOString(),
        pricingModes: settings.pricingModes
      }));
      
      return reply.send(experts);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  fastify.put('/api/expert/settings', {
    onRequest: [fastify.authenticate],
    schema: {
      body: expertSettingsSchema
    }
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      if (payload.role !== Role.EXPERT) {
        return reply.status(403).send({ detail: 'Expert access required' });
      }
      const { nickname, workStatus, pricingModes } = request.body as any;
      const settings = await userSettingsService.updateSettings(payload.email, { nickname, workStatus, pricingModes });
      return reply.send(settings);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });
}
