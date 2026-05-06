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

  async createCustomer(email: string, name?: string): Promise<string> {
    const customer = await this.stripe.customers.create({ email, name });
    return customer.id;
  }

  // Create an unconfirmed PaymentIntent (frontend confirms with card)
  async createPaymentIntent(
    amount: number,
    currency: string,
    customerId: string,
    description: string
  ) {
    return await this.stripe.paymentIntents.create({
      amount,
      currency,
      customer: customerId,
      description,
      metadata: {
        platform_fee_percent: this.platformFeePercent.toString(),
      },
    });
  }

  // Charge customer directly (used when user says "yes" to pay)
  async chargeCustomer(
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
      confirm: true,
      off_session: true,
      metadata: {
        platform_fee_percent: this.platformFeePercent.toString(),
      },
    });
  }

  async retrievePaymentIntent(id: string) {
    return await this.stripe.paymentIntents.retrieve(id);
  }

  // Setup payment method for user (returns client secret for Stripe Elements)
  async setupPaymentMethod(customerId: string) {
    const setupIntent = await this.stripe.setupIntents.create({
      customer: customerId,
      payment_method_types: ['card'],
    });
    return setupIntent.client_secret;
  }

  verifyWebhookSignature(payload: any, signature: string) {
    return this.stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!
    );
  }
}