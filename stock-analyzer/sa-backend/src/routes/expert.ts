import { FastifyInstance } from 'fastify';
import { ExpertService } from '../services/expert.service';
import { workStatusSchema, priceRatesSchema } from '../validators/expert.validator';
import { Role } from '../types';

export async function expertRoutes(fastify: FastifyInstance) {
  const expertService = new ExpertService();

  fastify.get('/api/expert/workstatus', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const work = await expertService.getWorkStatus(payload.email);
      return reply.send(work);
    } catch (error: any) {
      return reply.status(404).send({ detail: error.message });
    }
  });

  fastify.put('/api/expert/workstatus', {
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
      const work = await expertService.updateWorkStatus(payload.email, request.body as any);
      return reply.send(work);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  fastify.get('/api/expert/all-workstatus', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const result = await expertService.getAllWorkStatus();
      return reply.send(result);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  fastify.get('/api/expert/pricerates', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const priceRate = await expertService.getPriceRates(payload.email);
      return reply.send(priceRate);
    } catch (error: any) {
      return reply.status(404).send({ detail: error.message });
    }
  });

  fastify.put('/api/expert/pricerates', {
    onRequest: [fastify.authenticate],
    schema: {
      body: priceRatesSchema
    }
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      if (payload.role !== Role.EXPERT) {
        return reply.status(403).send({ detail: 'Expert access required' });
      }
      const priceRate = await expertService.updatePriceRates(payload.email, request.body as any);
      return reply.send(priceRate);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });

  fastify.get('/api/expert/all', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const experts = await expertService.getAllExperts();
      return reply.send(experts);
    } catch (error: any) {
      return reply.status(400).send({ detail: error.message });
    }
  });
}
