import { FastifyInstance } from 'fastify';
import { ExpertService } from '../services/expert.service';
import { workStatusSchema } from '../validators/expert.validator';
import { Role, WorkStatus } from '../types';

export async function workRoutes(fastify: FastifyInstance) {
  const expertService = new ExpertService();

  fastify.put('/api/work/status', {
    onRequest: [fastify.authenticate],
    schema: {
      body: workStatusSchema
    }
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      if (payload.role !== Role.EXPERT) {
        return reply.status(403).send({ detail: 'Expert access required' });
      }
      const { workStatus } = request.body as { workStatus: WorkStatus };
      const work = await expertService.updateWorkStatus(payload.email, { workStatus });
      return reply.send(work);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });
}
