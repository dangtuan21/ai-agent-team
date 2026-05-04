import { FastifyInstance } from 'fastify';
import { UserSettingsService } from '../services/user-settings.service';
import { ExpertService } from '../services/expert.service';
import { expertSettingsSchema } from '../validators/expert.validator';
import { Role } from '../types';

export async function userSettingRoutes(fastify: FastifyInstance) {
  const userSettingsService = new UserSettingsService();
  const expertService = new ExpertService();

  fastify.get('/api/usersetting/all', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const allSettings = await userSettingsService.getAllSettings();
      const allWorks = await expertService.getAllWorkStatus();
      const workMap = new Map(allWorks.map(w => [w.user.email, w.workStatus]));

      const users = allSettings.map(settings => ({
        userEmail: settings.userEmail,
        nickname: settings.nickname,
        workStatus: workMap.get(settings.userEmail) || 'Away',
        updatedAt: settings.updatedAt.toISOString(),
        pricingModes: settings.pricingModes
      }));

      return reply.send(users);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  fastify.put('/api/usersetting/settings', {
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
      const { nickname, pricingModes } = request.body as any;
      const settings = await userSettingsService.updateSettings(payload.email, { nickname, pricingModes });
      return reply.send(settings);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });
}
