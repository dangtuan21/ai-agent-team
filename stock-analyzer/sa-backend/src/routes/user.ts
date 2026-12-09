import { FastifyInstance } from 'fastify';
import { UserSettingsService } from '../services/user-settings.service';
import { ExpertService } from '../services/expert.service';
import { UserModel } from '../schemas/user.schema';
import { Role } from '../types';

export async function userRoutes(fastify: FastifyInstance) {
  const userSettingsService = new UserSettingsService();
  const expertService = new ExpertService();

  fastify.get('/api/users', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const { role, workStatus } = request.query as any;

      const userQuery: any = {};
      if (role) {
        userQuery.role = role;
      } else {
        userQuery.role = { $ne: Role.EXPERT };
      }

      let users = await UserModel.find(userQuery).select('-password -password_hash');

      const emails = users.map((u: any) => u.email);
      const settingsMap = new Map();
      if (emails.length > 0) {
        const settings = await userSettingsService.getAllSettings();
        settings.forEach((s: any) => {
          settingsMap.set(s.email, {
            pricingModes: s.pricingModes,
            nickname: s.nickname,
            tags: s.tags || []
          });
        });
      }

      const allWorks = await expertService.getAllWorkStatus();
      const workMap = new Map(allWorks.map(w => [w.user.email, w.workStatus]));

      users = users.map((u: any) => {
        const userObj = u.toObject();
        const settings = settingsMap.get(u.email);
        if (settings) {
          userObj.pricingModes = settings.pricingModes;
          userObj.tags = settings.tags || [];
          if (settings.nickname) {
            userObj.nickname = settings.nickname;
          }
        }
        // Experts who never saved settings have no pricing yet; send empty defaults
        userObj.pricingModes = userObj.pricingModes || {};
        userObj.tags = userObj.tags || [];
        userObj.workStatus = workMap.get(u.email) || 'Away';
        return userObj;
      });

      if (workStatus) {
        users = users.filter((u: any) => u.workStatus === workStatus);
      }

      return reply.send(users);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  fastify.get('/api/user/settings', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const settings = await userSettingsService.getSettings(payload.email).catch(() => null);
      let workStatus = 'Away';
      if (payload.role === Role.EXPERT) {
        const work = await expertService.getWorkStatus(payload.email).catch(() => ({ workStatus: 'Away' }));
        workStatus = work.workStatus;
      }
      return reply.send({ ...(settings || {}), workStatus });
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });
}
