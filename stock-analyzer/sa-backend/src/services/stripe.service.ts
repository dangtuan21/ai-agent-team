import Stripe from 'stripe';

export class StripeService {
  private _stripe: Stripe.Stripe | null;
  private platformFeePercent: number;

  constructor() {
    const key = process.env.STRIPE_SECRET_KEY;
    // Stripe is optional: without a key the server still starts, and only payment calls fail.
    this._stripe = key
      ? new Stripe(key, { apiVersion: '2025-03-31.basil' as any })
      : null;
    this.platformFeePercent = parseInt(process.env.PLATFORM_FEE_PERCENT || '20');
  }

  static isConfigured(): boolean {
    return !!process.env.STRIPE_SECRET_KEY;
  }

  private get stripe(): Stripe.Stripe {
    if (!this._stripe) {
      throw new Error('Stripe is not configured: set STRIPE_SECRET_KEY in sa-backend/.env');
    }
    return this._stripe;
  }

  /**
   * Return a customer id that exists for the current API key. A saved id can be stale, e.g. created
   * with a live key and now used with a test key (or deleted); in that case create a new customer.
   */
  async ensureCustomer(existingId: string | undefined, email: string, name?: string): Promise<string> {
    if (existingId) {
      try {
        const customer = await this.stripe.customers.retrieve(existingId);
        if (!(customer as any).deleted) return existingId;
      } catch (error: any) {
        if (error?.code !== 'resource_missing') throw error;
      }
    }
    return this.createCustomer(email, name);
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