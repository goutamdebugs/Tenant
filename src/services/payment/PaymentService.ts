import Stripe from "stripe";
import { PaymentRepo } from "../../repository/payment/PaymentRepo";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";
require('dotenv').config();

// 🔐 Secret key loaded from environment variable (never hardcoded)
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2023-10-16" as any, 
});

export class PaymentService {
  private repo = new PaymentRepo();


  public async getActiveSubscription(tenantId: number): Promise<any> {
  const subscription = await this.repo.findActiveSubscription(tenantId);
  
  if (!subscription) return null;

  return {
    id: subscription.id,
    tenantId: subscription.tenantId,
    editionId: subscription.editionId,
    editionName: subscription.edition?.name || 'Unknown', 
    billingCycle: subscription.billingCycle,
    status: subscription.status,
    startDate: subscription.startDate,
    endDate: subscription.endDate,
    createdAt: subscription.createdAt,
    updatedAt: subscription.updatedAt
  };
}

  /**
   * Get payment history for a tenant
   */
  public async getPaymentHistory(tenantId: number): Promise<any> {
    return await this.repo.getPaymentHistoryByTenant(tenantId);
  }

  /**
   * Get active subscription for a tenant
   */
  // public async getActiveSubscription(tenantId: number): Promise<any> {
  //   return await this.repo.findActiveSubscription(tenantId);
  // }

  /**
   * Create a Stripe Checkout Session for one-time payment
   */
  public async createCheckoutSession(
    userId: number,
    tenantId: number,
    editionId: number,
    billingCycle: "weekly" | "monthly" | "yearly",
    successUrl: string,
    cancelUrl: string
  ): Promise<string> {
    // 1. Fetch tenant & edition
    const tenant = await this.repo.findTenantById(tenantId);
    const edition = await this.repo.findEditionById(editionId);

    if (!tenant) throw new UserFriendlyException("Tenant not found", 404);
    if (!edition) throw new UserFriendlyException("Edition not found", 404);

    // 2. Check if an active subscription already exists for this edition
    const existing = await this.repo.findActiveSubscription(tenantId, editionId);
    if (existing) {
      throw new UserFriendlyException(
        "You already have an active subscription for this edition.",
        400
      );
    }

    // 3. Determine price based on billing cycle
    let amount = 0;
    if (billingCycle === "weekly") amount = edition.weeklyPrice;
    else if (billingCycle === "monthly") amount = edition.monthlyPrice;
    else if (billingCycle === "yearly") amount = edition.yearlyPrice;

    if (amount <= 0) throw new UserFriendlyException("Invalid price configuration", 400);

    // 4. Create Stripe Customer if not exists
    let stripeCustomerId = tenant.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        name: tenant.displayName || tenant.name,
        metadata: { tenantId: tenantId.toString() },
      });
      stripeCustomerId = customer.id;
      await this.repo.updateTenantStripeCustomerId(tenantId, stripeCustomerId);
    }

    // 5. Create Stripe Checkout Session
    const session = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      payment_method_types: ["card"],
      line_items: [
        {
          price_data: {
            currency: "usd",
            product_data: {
              name: `${edition.name} Edition - ${billingCycle.toUpperCase()}`,
            },
            unit_amount: Math.round(amount * 100), // cents
          },
          quantity: 1,
        },
      ],
      mode: "payment",
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId: userId.toString(),
        tenantId: tenantId.toString(),
        editionId: editionId.toString(),
        billingCycle,
      },
    });

    // 6. Create pending payment history record
    await this.repo.createPaymentHistory({
      tenantId,
      editionId,
      amount,
      currency: "usd",
      paymentStatus: "pending",
      stripeCheckoutSessionId: session.id,
    });

    // 7. Return the Stripe Checkout URL
    return session.url!;
  }

  /**
   * Handle Stripe webhook events
   */
  public async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET as string   // 🔐 Webhook secret from env
      );
    } catch (err: any) {
      throw new UserFriendlyException(`Webhook signature verification failed: ${err.message}`, 400);
    }

    // Only handle checkout.session.completed
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const metadata = session.metadata;
      if (!metadata) return;

      const tenantId = parseInt(metadata.tenantId!);
      const editionId = parseInt(metadata.editionId!);
      const billingCycle = metadata.billingCycle as "weekly" | "monthly" | "yearly";
      const userId = parseInt(metadata.userId!);

      // Update PaymentHistory to success
      const paymentHistory = await this.repo.findPaymentBySessionId(session.id);
      if (paymentHistory) {
        await this.repo.updatePaymentHistory(paymentHistory.id, {
          paymentStatus: "success",
          stripePaymentIntentId: session.payment_intent as string,
        });
      }

      // Calculate subscription start and end dates
      const startDate = new Date();
      const endDate = new Date();
      if (billingCycle === "weekly") endDate.setDate(startDate.getDate() + 7);
      else if (billingCycle === "monthly") endDate.setMonth(startDate.getMonth() + 1);
      else if (billingCycle === "yearly") endDate.setFullYear(startDate.getFullYear() + 1);

      // Expire any existing active subscriptions for this tenant
      const activeSubs = await this.repo.findAllActiveSubscriptionsByTenant(tenantId);
      for (const sub of activeSubs) {
        await this.repo.updateTenantEditionStatus(sub.id, "expired");
      }

      // Create new active subscription
      await this.repo.createTenantEdition({
        tenantId,
        editionId,
        billingCycle,
        status: "active",
        startDate,
        endDate,
        createdBy: userId,
      });

      console.log(` Webhook: Subscription activated for Tenant ${tenantId}`);
    }
  }
}