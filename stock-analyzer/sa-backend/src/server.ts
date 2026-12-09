import 'dotenv/config'; // must be first: loads .env before other modules read process.env
import Fastify from 'fastify';
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import dotenv from 'dotenv';
import { createServer } from 'http';
import dbPlugin from './plugins/db';
import authPlugin from './plugins/auth';
import { authRoutes } from './routes/auth';
import { userRoutes } from './routes/user';
import { userSettingRoutes } from './routes/userSetting';
import { workRoutes } from './routes/work';
import { aiRoutes } from './routes/ai';
import { conversationRoutes } from './routes/conversation';
import { billingRoutes } from './routes/billing';
import { paymentRoutes } from './routes/payment';
import { setupSocket } from './socket';

dotenv.config();

const fastify = Fastify({
  logger: true
});

// Register plugins
fastify.register(cors);
fastify.register(dbPlugin);
fastify.register(authPlugin);

// Register Swagger
fastify.register(swagger, {
  openapi: {
    info: {
      title: 'Stock Analyzer Backend API',
      description: 'Authentication, Expert Management, and AI Proxy',
      version: '1.0.0'
    },
    servers: [
      { url: 'http://localhost:5040', description: 'Development server' }
    ]
  }
});

fastify.register(swaggerUi, {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'full',
    deepLinking: false
  },
  uiHooks: {
    onRequest: function (request, reply, next) { next() },
    preHandler: function (request, reply, next) { next() }
  },
  staticCSP: true,
  transformStaticCSP: (header) => header,
  transformSpecification: (swaggerObject, request, reply) => { return swaggerObject },
  transformSpecificationClone: true
});

// Register routes
fastify.register(authRoutes);
fastify.register(userRoutes);
fastify.register(userSettingRoutes);
fastify.register(workRoutes);
fastify.register(aiRoutes);
fastify.register(conversationRoutes);
fastify.register(billingRoutes);
fastify.register(paymentRoutes);

// Health check
fastify.get('/health', async () => {
  return { status: 'ok' };
});

// Start server
const start = async () => {
  try {
    // Attach Socket.io to the underlying Node.js HTTP server before listening
    setupSocket(fastify.server);
    
    await fastify.listen({ port: 3040, host: '0.0.0.0' });
    
    console.log('Server running on http://localhost:3040');
    console.log('Socket.io server attached');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
