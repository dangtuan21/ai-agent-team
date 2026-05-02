import fp from 'fastify-plugin';
import mongoose from 'mongoose';
import { FastifyPluginAsync } from 'fastify';

const dbPlugin: FastifyPluginAsync = async (fastify, options) => {
  const mongoUrl = process.env.MONGODB_URL || 'mongodb://localhost:27017/stock-analyzer';
  
  if (!mongoUrl || mongoUrl === '') {
    fastify.log.warn('MONGODB_URL not set, skipping MongoDB connection');
    return;
  }
  
  try {
    await mongoose.connect(mongoUrl);
    fastify.log.info('Connected to MongoDB');
  } catch (error: any) {
    fastify.log.error('Failed to connect to MongoDB:', error.message);
    throw error;
  }

  fastify.addHook('onClose', async () => {
    await mongoose.connection.close();
  });
};

export default fp(dbPlugin);
