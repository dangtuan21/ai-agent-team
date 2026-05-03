import { FastifyInstance } from 'fastify';
import { ConversationModel } from '../models/conversation.model';

export async function conversationRoutes(fastify: FastifyInstance) {
  // Get user's conversations
  fastify.get('/conversations', async (request, reply) => {
    const userId = (request as any).user._id;
    const conversations = await ConversationModel.find({
      $or: [{ userId }, { expertId: userId }]
    })
      .populate('userId', 'email nickname')
      .populate('expertId', 'email nickname')
      .sort({ updatedAt: -1 });
    
    return conversations;
  });

  // Get conversation by ID
  fastify.get('/conversations/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const conversation = await ConversationModel.findById(id)
      .populate('userId', 'email nickname')
      .populate('expertId', 'email nickname');
    
    return conversation;
  });
}
