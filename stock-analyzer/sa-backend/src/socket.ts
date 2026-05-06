import { Server } from 'socket.io';
import type { Server as HttpServer } from 'http';
import mongoose from 'mongoose';
import { ConversationModel } from './models/conversation.model';
import jwt from 'jsonwebtoken';
import { UserModel } from './schemas/user.schema';
import { WorkModel } from './schemas/work.schema';
import { WorkStatus } from './types';
import { StripeService } from './services/stripe.service';

export function setupSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.FRONTEND_URL || '*',
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    console.log(`[socket] connected: ${socket.id}`);
    // Authenticate socket connection
    socket.on('authenticate', async ({ token }: { token: string }) => {
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as any;
        socket.data.userId = decoded.userId;
        socket.data.email = decoded.email;
        socket.data.role = decoded.role;
        console.log(`[socket] authenticated: ${decoded.email} (${decoded.userId}) role=${decoded.role}`);
        
        // If userId is not in token, look it up by email
        if (!socket.data.userId && socket.data.email) {
          const user = await UserModel.findOne({ email: socket.data.email });
          if (user) {
            socket.data.userId = (user as any)._id.toString();
          }
        }
        
        socket.emit('authenticated', { success: true });
      } catch (error: any) {
        socket.emit('authenticated', { success: false });
        socket.disconnect();
      }
    });

    // User requests expert chat
    socket.on('user:request_expert', async ({ expertId, pricingMode }: { expertId: string; pricingMode?: Record<string, any> }) => {
      const userId = socket.data.userId;
      console.log(`[socket] user:request_expert from userId=${userId} to expertId=${expertId}`);
      if (!userId) return;

      const conversation = await ConversationModel.create({
        userId: new mongoose.Types.ObjectId(userId),
        expertId: new mongoose.Types.ObjectId(expertId),
        status: 'waiting',
        messages: [],
        ...(pricingMode ? { pricingMode } : {})
      });

      socket.join(`conv_${conversation._id}`);
      socket.join(`user_${userId}`);
      
      // Populate user details for the notification
      const populatedConversation = await ConversationModel.findById(conversation._id)
        .populate('userId', 'email nickname');
      
      // Notify only the specific expert
      io.to(`expert_${expertId}`).emit('expert:new_request', {
        conversationId: conversation._id,
        userId,
        user: populatedConversation?.userId,
        createdAt: conversation.createdAt
      });
    });

    // Expert connects to receive requests
    socket.on('expert:connect', async () => {
      const expertId = socket.data.userId;
      console.log(`[socket] expert:connect from userId=${expertId} role=${socket.data.role}`);
      if (!expertId || socket.data.role !== 'expert') return;

      socket.join(`experts`);
      socket.join(`expert_${expertId}`);

      // Send waiting conversations for this expert
      const waitingConversations = await ConversationModel.find({
        expertId: new mongoose.Types.ObjectId(expertId),
        status: 'waiting'
      }).populate('userId', 'email nickname');

      socket.emit('expert:waiting_list', waitingConversations);
    });

    // Expert accepts request
    socket.on('expert:join', async ({ conversationId }: { conversationId: string }) => {
      const expertId = socket.data.userId;
      if (!expertId) return;

      const conversation = await ConversationModel.findById(conversationId);
      if (!conversation || conversation.status !== 'waiting') return;

      conversation.status = 'active';
      await conversation.save();

      socket.join(`conv_${conversationId}`);

      // Update expert workStatus to Busy (non-blocking)
      WorkModel.findOneAndUpdate(
        { email: socket.data.email },
        { workStatus: WorkStatus.Busy }
      ).catch(() => {});
      
      // Populate expert info for the user
      const expert = await UserModel.findById(expertId);
      const expertData = expert
        ? { id: expertId, email: (expert as any).email, nickname: (expert as any).nickname }
        : { id: expertId };

      // Notify user that expert joined
      io.to(`conv_${conversationId}`).emit('conversation:started', {
        conversationId,
        expertId,
        expert: expertData,
      });

      // Remove from expert's waiting list
      io.to(`experts`).emit('expert:request_accepted', { conversationId });
    });

    // Send message
    socket.on('message:send', async ({ conversationId, text }: { conversationId: string; text: string }) => {
      const senderId = socket.data.userId;
      if (!senderId) return;

      const conversation = await ConversationModel.findById(conversationId);
      if (!conversation || conversation.status !== 'active') return;

      const message = {
        senderId: new mongoose.Types.ObjectId(senderId),
        text,
        timestamp: new Date()
      };

      conversation.messages.push(message);
      await conversation.save();

      io.to(`conv_${conversationId}`).emit('message:receive', {
        conversationId,
        ...message,
        senderId: senderId.toString()
      });
    });

    // Typing indicator
    socket.on('typing', ({ conversationId, isTyping }: { conversationId: string; isTyping: boolean }) => {
      const senderId = socket.data.userId;
      socket.to(`conv_${conversationId}`).emit('typing', {
        conversationId,
        senderId,
        isTyping
      });
    });

    // End conversation
    socket.on('conversation:end', async ({ conversationId }: { conversationId: string }) => {
      const conversation = await ConversationModel.findById(conversationId)
        .populate('expertId', 'email nickname');
      if (conversation) {
        conversation.status = 'closed';

        // Add system message so the user sees it
        conversation.messages.push({
          senderId: conversation.expertId as any,
          text: 'Expert has ended the conversation.',
          timestamp: new Date()
        });

        await conversation.save();

        // Update expert workStatus back to Active (non-blocking)
        UserModel.findById(conversation.expertId).then(expert => {
          if (expert) {
            WorkModel.findOneAndUpdate(
              { email: expert.email },
              { workStatus: WorkStatus.Active }
            ).catch(() => {});
          }
        }).catch(() => {});

        const expert = conversation.expertId as any;
        io.to(`conv_${conversationId}`).emit('conversation:ended', {
          conversationId,
          pricingMode: conversation.pricingMode,
          createdAt: conversation.createdAt,
          expert: expert ? {
            id: expert._id?.toString(),
            name: expert.nickname || expert.email,
            email: expert.email,
          } : null,
        });
      }
    });

    // User submits session review
    socket.on('conversation:review', async ({ conversationId, rating, paymentDecision }: {
      conversationId: string; rating: number; paymentDecision: 'yes' | 'no';
    }) => {
      const conversation = await ConversationModel.findById(conversationId);
      if (!conversation) return;

      // Update review and payment decision
      conversation.review = { rating };
      conversation.payment = {
        ...conversation.payment,
        paymentDecision,
        submittedAt: new Date()
      };

      // Handle Stripe payment if user says "yes" and has hourly rate
      if (paymentDecision === 'yes' && conversation.pricingMode?.hourlyRateMode) {
        try {
          const stripeService = new StripeService();
          const paymentIntentId = conversation.payment?.stripePaymentIntentId;

          if (paymentIntentId) {
            // Capture the pre-authorized payment
            await stripeService.capturePaymentIntent(paymentIntentId);

            conversation.payment = {
              ...conversation.payment,
              status: 'captured',
              capturedAt: new Date()
            };

            // Notify expert about payment
            const expertSocket = Array.from(io.sockets.sockets.values()).find(
              (s: any) => s.data.userId === conversation.expertId.toString()
            );
            if (expertSocket) {
              expertSocket.emit('expert:payment_received', {
                conversationId,
                amount: conversation.pricingMode.hourlyRateMode,
                capturedAt: new Date()
              });
            }
          }
        } catch (error: any) {
          console.error('Stripe payment capture error:', error);
          // Still save the review, but payment failed
          conversation.payment = {
            ...conversation.payment,
            status: 'failed',
            error: error?.message || 'Payment failed'
          };
        }
      } else if (paymentDecision === 'no' && conversation.payment?.stripePaymentIntentId) {
        try {
          const stripeService = new StripeService();
          // Cancel the pre-authorized payment
          await stripeService.cancelPaymentIntent(conversation.payment.stripePaymentIntentId);

          conversation.payment = {
            ...conversation.payment,
            status: 'canceled',
            canceledAt: new Date()
          };
        } catch (error: any) {
          console.error('Stripe payment cancel error:', error);
        }
      }

      await conversation.save();
    });

    socket.on('disconnect', () => {
      // Handle disconnect
    });
  });

  return io;
}
