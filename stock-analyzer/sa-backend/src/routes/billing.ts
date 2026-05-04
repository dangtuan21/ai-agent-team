import { FastifyInstance } from 'fastify';
import { ConversationModel } from '../models/conversation.model';
import { Role } from '../types';

export async function billingRoutes(fastify: FastifyInstance) {
  fastify.get('/api/expert/billing', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      if (payload.role !== Role.EXPERT) {
        return reply.status(403).send({ detail: 'Expert access required' });
      }

      const conversations = await ConversationModel.find({
        expertId: payload.userId,
        status: 'closed',
        'payment.paymentDecision': 'yes'
      })
        .populate('userId', 'email nickname')
        .sort({ 'payment.submittedAt': -1 })
        .lean();

      const rows = conversations.map((c: any) => ({
        _id: c._id,
        user: c.userId ? {
          _id: (c.userId as any)._id,
          email: (c.userId as any).email,
          nickname: (c.userId as any).nickname,
        } : null,
        createdAt: c.createdAt,
        rate: c.pricingMode?.hourlyRateMode || 0,
        rating: c.review?.rating,
        payment: c.payment,
      }));

      const totalSessions = rows.length;
      const avgRating = totalSessions > 0
        ? rows.reduce((sum, r) => sum + (r.rating || 0), 0) / totalSessions
        : 0;

      return { totalSessions, avgRating, rows };
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  // User billing — paid sessions for the authenticated user
  fastify.get('/api/user/billing', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;

      const conversations = await ConversationModel.find({
        userId: payload.userId,
        status: 'closed',
        'payment.paymentDecision': 'yes'
      })
        .populate('expertId', 'email nickname')
        .sort({ 'payment.submittedAt': -1 })
        .lean();

      const rows = conversations.map((c: any) => ({
        _id: c._id,
        expert: c.expertId ? {
          _id: (c.expertId as any)._id,
          email: (c.expertId as any).email,
          nickname: (c.expertId as any).nickname,
        } : null,
        createdAt: c.createdAt,
        rate: c.pricingMode?.hourlyRateMode || 0,
        rating: c.review?.rating,
        payment: c.payment,
      }));

      const totalSessions = rows.length;

      return { totalSessions, rows };
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });
}
