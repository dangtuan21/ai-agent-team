import { FastifyInstance } from 'fastify';
import { StripeService } from '../services/stripe.service';
import { UserModel } from '../schemas/user.schema';

export async function paymentRoutes(fastify: FastifyInstance) {
  const stripeService = new StripeService();
  if (!StripeService.isConfigured()) {
    fastify.log.warn('STRIPE_SECRET_KEY not set - payment endpoints will return errors until it is added');
  }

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

      const stripeCustomerId = await stripeService.ensureCustomer((user as any).stripeCustomerId, user.email, (user as any).nickname);
      if ((user as any).stripeCustomerId !== stripeCustomerId) {
        (user as any).stripeCustomerId = stripeCustomerId;
        await user.save();
      }

      const clientSecret = await stripeService.setupPaymentMethod(stripeCustomerId);

      return reply.send({ clientSecret, stripeCustomerId });
    } catch (error: any) {
      console.error('Payment setup error:', error);
      return reply.status(400).send({ error: error.message });
    }
  });

  // Get user's payment status
  fastify.get('/api/payment/methods', {
    onRequest: [fastify.authenticate]
  }, async (request, reply) => {
    try {
      const payload = request.user as any;
      const user = await UserModel.findById(payload.userId);

      if (!user) {
        return reply.status(404).send({ error: 'User not found' });
      }

      return reply.send({
        hasPaymentMethod: !!(user as any).stripeCustomerId
      });
    } catch (error: any) {
      console.error('Get payment methods error:', error);
      return reply.status(400).send({ error: error.message });
    }
  });

  // Webhook endpoint for Stripe events
  fastify.post('/api/payment/webhook', async (request, reply) => {
    const sig = request.headers['stripe-signature'] as string;

    try {
      const rawBody = (request as any).rawBody || JSON.stringify(request.body);
      const event = stripeService.verifyWebhookSignature(rawBody, sig);

      switch (event.type) {
        case 'payment_intent.succeeded':
          console.log('PaymentIntent succeeded:', event.data.object.id);
          break;
        case 'payment_intent.payment_failed':
          console.log('PaymentIntent failed:', event.data.object.id);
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
}