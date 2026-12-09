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

      // Prevent duplicate requests: if user already has a waiting conversation with this expert, reuse it
      const existing = await ConversationModel.findOne({
        userId: new mongoose.Types.ObjectId(userId),
        expertId: new mongoose.Types.ObjectId(expertId),
        status: 'waiting'
      }).populate('userId', 'email nickname');

      if (existing) {
        socket.join(`conv_${existing._id}`);
        socket.join(`user_${userId}`);
        io.to(`expert_${expertId}`).emit('expert:new_request', {
          conversationId: existing._id,
          userId,
          user: existing.userId,
          createdAt: existing.createdAt
        });
        return;
      }

      const conversation = await ConversationModel.create({
        userId: new mongoose.Types.ObjectId(userId),
        expertId: new mongoose.Types.ObjectId(expertId),
        status: 'waiting',
        messages: [],
        ...(pricingMode ? { pricingMode } : {})
      });

      // For paid sessions, check if user has payment method
      if (pricingMode?.hourlyRateMode) {
        const UserModel = (await import('./schemas/user.schema')).UserModel;
        const user = await UserModel.findById(userId);

        if (!user || !(user as any).stripeCustomerId) {
          console.log(`[socket] User ${userId} needs payment setup`);
          socket.emit('payment:setup_required', {
            conversationId: conversation._id,
            amount: pricingMode.hourlyRateMode
          });
        }
      }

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

      // Fetch all waiting conversations, newest first
      const allWaiting = await ConversationModel.find({
        expertId: new mongoose.Types.ObjectId(expertId),
        status: 'waiting'
      }).populate('userId', 'email nickname').sort({ createdAt: -1 });

      // Deduplicate by userId: keep the most recent, close older duplicates
      const seen = new Set<string>();
      const deduped: typeof allWaiting = [];
      const staleIds: string[] = [];

      for (const conv of allWaiting) {
        const uid = (conv.userId as any)?._id?.toString() ?? conv.userId?.toString();
        if (seen.has(uid)) {
          staleIds.push((conv._id as any).toString());
        } else {
          seen.add(uid);
          deduped.push(conv);
        }
      }

      if (staleIds.length > 0) {
        await ConversationModel.updateMany({ _id: { $in: staleIds } }, { status: 'closed' });
        console.log(`[socket] closed ${staleIds.length} duplicate waiting conversation(s) for expert ${expertId}`);
      }

      socket.emit('expert:waiting_list', deduped);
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

      // Notify user that expert joined - emit directly to each socket
      const eventData = {
        conversationId,
        expertId,
        expert: expertData,
      };

      const roomSockets = await io.in(`conv_${conversationId}`).fetchSockets();
      roomSockets.forEach(s => {
        s.emit('conversation:started', eventData);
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
      console.log(`[socket] conversation:review received:`, { conversationId, rating, paymentDecision, socketId: socket.id });
      const conversation = await ConversationModel.findById(conversationId);
      if (!conversation) {
        console.log(`[socket] conversation not found: ${conversationId}`);
        return;
      }

      // Update review and payment decision
      conversation.review = { rating };
      conversation.payment = {
        ...conversation.payment,
        paymentDecision,
        submittedAt: new Date()
      };

      // Handle Stripe payment: create PaymentIntent, frontend confirms it
      if (paymentDecision === 'yes' && conversation.pricingMode?.hourlyRateMode) {
        console.log(`[socket] Creating PaymentIntent for: ${conversationId}, rate: $${conversation.pricingMode.hourlyRateMode}/hr`);

        try {
          const UserModel = (await import('./schemas/user.schema')).UserModel;
          const user = await UserModel.findById(conversation.userId);

          const stripeService = new StripeService();
          const amountCents = Math.round(conversation.pricingMode.hourlyRateMode * 100);

          if (!user) throw new Error('User not found');

          // Get a Stripe customer valid for the current key (replaces stale/other-mode ids)
          const customerId = await stripeService.ensureCustomer((user as any).stripeCustomerId, user.email, (user as any).nickname);
          if ((user as any).stripeCustomerId !== customerId) {
            (user as any).stripeCustomerId = customerId;
            await user.save();
          }

          // Create PaymentIntent (NOT confirmed - frontend will confirm with card)
          const paymentIntent = await stripeService.createPaymentIntent(
            amountCents,
            'usd',
            customerId,
            `Expert session ${conversationId}`
          );

          console.log(`[socket] PaymentIntent created: ${paymentIntent.id}`);

          conversation.payment = {
            ...conversation.payment,
            stripePaymentIntentId: paymentIntent.id,
            amount: conversation.pricingMode.hourlyRateMode,
            status: 'awaiting_payment'
          };
          await conversation.save();

          // Send client secret to frontend so user can enter card
          socket.emit('payment:required', {
            conversationId,
            clientSecret: paymentIntent.client_secret,
            amount: conversation.pricingMode.hourlyRateMode
          });

        } catch (error: any) {
          console.error(`[socket] PaymentIntent creation failed:`, error.message);
          // Let the user know instead of silently doing nothing
          socket.emit('payment:error', {
            conversationId,
            message: 'Payment could not be started. Please try again later.'
          });
          conversation.payment = {
            ...conversation.payment,
            status: 'failed',
            error: error?.message || 'Payment failed'
          };
        }
      }

      await conversation.save();
    });

    // Frontend confirms payment was made via Stripe
    socket.on('payment:confirmed', async ({ conversationId }: { conversationId: string }) => {
      console.log(`[socket] payment:confirmed for ${conversationId}`);
      const conversation = await ConversationModel.findById(conversationId);
      if (!conversation) return;

      const piId = conversation.payment?.stripePaymentIntentId;
      if (!piId) return;

      try {
        const stripeService = new StripeService();
        const pi = await stripeService.retrievePaymentIntent(piId);

        if (pi.status === 'succeeded') {
          console.log(`[socket] Payment verified: ${pi.id}`);
          conversation.payment = {
            ...conversation.payment,
            status: 'paid',
            paidAt: new Date()
          };
          await conversation.save();

          io.to(`expert_${conversation.expertId}`).emit('expert:payment_received', {
            conversationId,
            amount: conversation.pricingMode?.hourlyRateMode
          });
        } else {
          console.log(`[socket] Payment not yet succeeded, status: ${pi.status}`);
        }
      } catch (err: any) {
        console.error(`[socket] Failed to verify payment:`, err.message);
      }
    });

    socket.on('disconnect', () => {
      // Handle disconnect
    });
  });

  return io;
}
