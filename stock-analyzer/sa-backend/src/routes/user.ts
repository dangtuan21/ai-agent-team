import { FastifyInstance } from 'fastify';
import { UserSettingsService } from '../services/user-settings.service';
import { UserModel } from '../schemas/user.schema';
import { UserSettingsModel } from '../schemas/user-settings.schema';
import { Role } from '../types';

export async function userRoutes(fastify: FastifyInstance) {
  const userSettingsService = new UserSettingsService();

  fastify.get('/api/users', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      // Get role and workStatus from query params
      const { role, workStatus } = request.query as any;
      
      // Build query based on role parameter
      const userQuery: any = {};
      if (role) {
        userQuery.role = role;
      } else {
        // Default: get all non-expert users
        userQuery.role = { $ne: Role.EXPERT };
      }
      
      let users = await UserModel.find(userQuery).select('-password -password_hash');
      
      // Get UserSettings for all users to include pricingModes
      const userEmails = users.map((u: any) => u.email);
      const settingsMap = new Map();
      if (userEmails.length > 0) {
        const settings = await UserSettingsModel.find({ userEmail: { $in: userEmails } });
        settings.forEach((s: any) => {
          settingsMap.set(s.userEmail, {
            pricingModes: s.pricingModes,
            workStatus: s.workStatus,
            nickname: s.nickname
          });
        });
      }
      
      // Merge user data with settings
      users = users.map((u: any) => {
        const userObj = u.toObject();
        const settings = settingsMap.get(u.email);
        if (settings) {
          userObj.pricingModes = settings.pricingModes;
          userObj.workStatus = settings.workStatus;
          if (settings.nickname) {
            userObj.nickname = settings.nickname;
          }
        }
        return userObj;
      });
      
      // Filter by workStatus if provided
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
