import fp from 'fastify-plugin';
import jwt from '@fastify/jwt';
import { FastifyPluginAsync } from 'fastify';

const authPlugin: FastifyPluginAsync = async (fastify, options) => {
  fastify.register(jwt, {
    secret: process.env.JWT_SECRET || 'your-secret-key'
  });

  fastify.decorate('authenticate', async (request: any, reply: any) => {
    try {
      await request.jwtVerify();
    } catch (err) {
      reply.send(err);
    }
  });
};

export default fp(authPlugin);

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: any;
  }
}
