import { FastifyInstance } from 'fastify';
import { AIService } from '../services/ai.service';
import { analyzeSchema, analyzeResponseSchema } from '../validators/ai.validator';

export async function aiRoutes(fastify: FastifyInstance) {
  const aiService = new AIService();

  fastify.post('/api/ai/analyze', {
    schema: {
      body: analyzeSchema
    }
  }, async (request, reply) => {
    try {
      const result = await aiService.analyze(request.body as any);
      return reply.send(result);
    } catch (error: any) {
      return reply.status(500).send({ detail: error.message });
    }
  });

  // Proxy sa-ai endpoints
  fastify.get('/api/price-history', async (request, reply) => {
    try {
      const { symbol, period } = request.query as { symbol: string; period: string };
      const aiUrl = process.env.SA_AI_URL || 'http://localhost:5040';
      const res = await fetch(`${aiUrl}/api/price-history?symbol=${encodeURIComponent(symbol)}&period=${encodeURIComponent(period)}`);
      if (!res.ok) {
        return reply.status(res.status).send({ detail: res.statusText });
      }
      const data = await res.json();
      return reply.send(data);
    } catch (error: any) {
      return reply.status(500).send({ detail: error.message });
    }
  });

  fastify.get('/api/history', async (request, reply) => {
    try {
      const aiUrl = process.env.SA_AI_URL || 'http://localhost:5040';
      const res = await fetch(`${aiUrl}/api/history`);
      if (!res.ok) {
        return reply.status(res.status).send({ detail: res.statusText });
      }
      const data = await res.json();
      return reply.send(data);
    } catch (error: any) {
      return reply.status(500).send({ detail: error.message });
    }
  });

  fastify.get('/api/watchlist', async (request, reply) => {
    try {
      const aiUrl = process.env.SA_AI_URL || 'http://localhost:5040';
      const res = await fetch(`${aiUrl}/api/watchlist`);
      if (!res.ok) {
        return reply.status(res.status).send({ detail: res.statusText });
      }
      const data = await res.json();
      return reply.send(data);
    } catch (error: any) {
      return reply.status(500).send({ detail: error.message });
    }
  });
}
