import Stripe from 'stripe';

export class StripeService {
  private stripe: Stripe.Stripe;
  private platformFeePercent: number;

  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: '2025-03-31.basil' as any,
    });
    this.platformFeePercent = parseInt(process.env.PLATFORM_FEE_PERCENT || '20');
  }

  // Create a customer for a user
  async createCustomer(email: string, name?: string): Promise<string> {
    const customer = await this.stripe.customers.create({
      email,
      name,
    });
    return customer.id;
  }

  // Create a payment intent (pre-authorization)
  async createPaymentIntent(
    amount: number, // in cents
    currency: string,
    customerId: string,
    description: string
  ) {
    return await this.stripe.paymentIntents.create({
      amount,
      currency,
      customer: customerId,
      description,
      capture_method: 'manual', // We'll capture later
      metadata: {
        platform_fee_percent: this.platformFeePercent.toString(),
      },
    });
  }

  // Capture a payment intent (user said "yes")
  async capturePaymentIntent(paymentIntentId: string) {
    return await this.stripe.paymentIntents.capture(paymentIntentId);
  }

  // Cancel a payment intent (user said "no")
  async cancelPaymentIntent(paymentIntentId: string) {
    return await this.stripe.paymentIntents.cancel(paymentIntentId);
  }

  // Simple charge (if we want direct charge instead of pre-auth)
  async createCharge(
    amount: number,
    currency: string,
    customerId: string,
    description: string
  ) {
    return await this.stripe.charges.create({
      amount,
      currency,
      customer: customerId,
      description,
    });
  }

  // Setup payment method for user
  async setupPaymentMethod(customerId: string) {
    const setupIntent = await this.stripe.setupIntents.create({
      customer: customerId,
      payment_method_types: ['card'],
    });
    return setupIntent.client_secret;
  }

  // Verify webhook signature
  verifyWebhookSignature(payload: any, signature: string) {
    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  }
}