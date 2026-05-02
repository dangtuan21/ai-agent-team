import { FastifyInstance } from 'fastify';
import { AIService } from '../services/ai.service';
import { analyzeSchema, analyzeResponseSchema } from '../validators/ai.validator';

export async function aiRoutes(fastify: FastifyInstance) {
  const aiService = new AIService();

  fastify.post('/api/ai/analyze', {
    schema: {
      body: analyzeSchema,
      response: { 200: analyzeResponseSchema }
    }
  }, async (request, reply) => {
    try {
      const result = await aiService.analyze(request.body as any);
      return reply.send(result);
    } catch (error: any) {
      return reply.status(500).send({ detail: error.message });
    }
  });
}
