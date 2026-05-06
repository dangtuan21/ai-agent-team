import { FastifyInstance } from 'fastify';
import { StripeService } from '../services/stripe.service';
import { UserModel } from '../schemas/user.schema';
import { ConversationModel } from '../models/conversation.model';

export async function paymentRoutes(fastify: FastifyInstance) {
  const stripeService = new StripeService();

  // Setup payment method for user (returns client secret for Stripe Elements)
  fastify.post('/api/payment/setup', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const user = await UserModel.findById(payload.userId);

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      // Check if user already has Stripe customer ID
      let stripeCustomerId = (user as any).stripeCustomerId;

      if (!stripeCustomerId) {
        // Create Stripe customer
        stripeCustomerId = await stripeService.createCustomer(
          user.email,
          user.nickname
        );

        // Save to user
        (user as any).stripeCustomerId = stripeCustomerId;
        await user.save();
      }

      // Create setup intent for adding payment method
      const clientSecret = await stripeService.setupPaymentMethod(stripeCustomerId);

      return reply.send({
        clientSecret,
        stripeCustomerId
      });
    } catch (error: any) {
      console.error('Payment setup error:', error);
      return reply.status(400).send({ error: error.message });
    }
  });

  // Create payment for a conversation (pre-authorize)
  fastify.post('/api/payment/create', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const { conversationId, amount, currency = 'usd' } = request.body as any;

      const user = await UserModel.findById(payload.userId);
      const conversation = await ConversationModel.findById(conversationId);

      if (!user || !conversation) {
        return reply.status(404).send({ error: 'User or conversation not found' });
      }

      const stripeCustomerId = (user as any).stripeCustomerId;
      if (!stripeCustomerId) {
        return reply.status(400).send({ error: 'User needs to setup payment first' });
      }

      // Create payment intent (pre-authorize)
      const paymentIntent = await stripeService.createPaymentIntent(
        amount * 100, // Convert dollars to cents
        currency,
        stripeCustomerId,
        `Expert session with ${conversation.expertId}`
      );

      // Save payment intent ID to conversation
      conversation.payment = {
        ...conversation.payment,
        stripePaymentIntentId: paymentIntent.id,
        amount,
        currency,
        status: 'pre_authorized'
      };
      await conversation.save();

      return reply.send({
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id
      });
    } catch (error: any) {
      console.error('Payment create error:', error);
      return reply.status(400).send({ error: error.message });
    }
  });

  // Capture payment (user said "yes")
  fastify.post('/api/payment/capture', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const { conversationId } = request.body as any;

      const conversation = await ConversationModel.findById(conversationId);

      if (!conversation) {
        return reply.status(404).send({ error: 'Conversation not found' });
      }

      const paymentIntentId = conversation.payment?.stripePaymentIntentId;
      if (!paymentIntentId) {
        return reply.status(400).send({ error: 'No payment intent found' });
      }

      // Capture the payment
      const capturedPayment = await stripeService.capturePaymentIntent(paymentIntentId);

      // Update conversation payment status
      conversation.payment = {
        ...conversation.payment,
        status: 'captured',
        capturedAt: new Date(),
        transactionId: capturedPayment.id
      };
      await conversation.save();

      // Calculate platform fee and expert amount
      const amount = conversation.payment?.amount || 0;
      const platformFeePercent = parseInt(process.env.PLATFORM_FEE_PERCENT || '20');
      const platformFee = (amount * platformFeePercent) / 100;
      const expertAmount = amount - platformFee;

      // TODO: Send email notification to expert
      // TODO: Add to expert's earnings balance

      return reply.send({
        success: true,
        captured: true,
        amount,
        platformFee,
        expertAmount,
        transactionId: capturedPayment.id
      });
    } catch (error: any) {
      console.error('Payment capture error:', error);
      return reply.status(400).send({ error: error.message });
    }
  });

  // Cancel payment (user said "no")
  fastify.post('/api/payment/cancel', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const { conversationId } = request.body as any;

      const conversation = await ConversationModel.findById(conversationId);

      if (!conversation) {
        return reply.status(404).send({ error: 'Conversation not found' });
      }

      const paymentIntentId = conversation.payment?.stripePaymentIntentId;
      if (!paymentIntentId) {
        return reply.status(400).send({ error: 'No payment intent found' });
      }

      // Cancel the payment intent (release pre-authorization)
      await stripeService.cancelPaymentIntent(paymentIntentId);

      // Update conversation payment status
      conversation.payment = {
        ...conversation.payment,
        status: 'canceled',
        canceledAt: new Date()
      };
      await conversation.save();

      return reply.send({
        success: true,
        canceled: true
      });
    } catch (error: any) {
      console.error('Payment cancel error:', error);
      return reply.status(400).send({ error: error.message });
    }
  });

  // Webhook endpoint for Stripe events
  fastify.post('/api/payment/webhook', async (request, reply) => {
    const sig = request.headers['stripe-signature'] as string;

    try {
      // For webhooks, we need the raw body
      const rawBody = (request as any).rawBody || JSON.stringify(request.body);
      const event = stripeService.verifyWebhookSignature(
        rawBody,
        sig
      );

      // Handle the event
      switch (event.type) {
        case 'payment_intent.succeeded':
          console.log('PaymentIntent was successful!');
          break;
        case 'payment_intent.canceled':
          console.log('PaymentIntent was canceled!');
          break;
        case 'payment_intent.payment_failed':
          console.log('PaymentIntent failed!');
          break;
        default:
          console.log(`Unhandled event type ${event.type}`);
      }

      reply.send({ received: true });
    } catch (error: any) {
      console.error('Webhook error:', error);
      reply.status(400).send({ error: error.message });
    }
  });

  // Get user's payment methods
  fastify.get('/api/payment/methods', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const user = await UserModel.findById(payload.userId);

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      const stripeCustomerId = (user as any).stripeCustomerId;
      if (!stripeCustomerId) {
        return reply.send({ methods: [] });
      }

      // In a real implementation, you would fetch payment methods from Stripe
      // For now, just return if they have a customer ID
      return reply.send({
        hasPaymentMethod: !!stripeCustomerId
      });
    } catch (error: any) {
      console.error('Get payment methods error:', error);
      return reply.status(400).send({ error: error.message });
    }
  });
}