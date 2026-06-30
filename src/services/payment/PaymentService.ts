import Stripe from "stripe";
import TenantEdition from "../../db/models/TenantEdition";
import Tenant from "../../db/models/Tenant";
import Edition from "../../db/models/Edition";
import PaymentHistory from "../../db/models/PaymentHistory";
import { PaymentHistoryRepo } from "../../repository/payment/PaymentHistoryRepo";
import { UserFriendlyException } from "../../dtos/common/UserFriendlyException";
import { Op } from "sequelize/lib/operators";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string, {
  apiVersion: "2023-10-16" as any, 
});

export class PaymentService {
  private paymentHistoryRepo = new PaymentHistoryRepo();


  public async getPaymentHistory(tenantId: number): Promise<any> {
    const history = await PaymentHistory.findAll({
      where: { tenantId },
      order: [['createdAt', 'DESC']]
    });
    return history;
  }


  public async getActiveSubscription(tenantId: number): Promise<any> {
    const subscription = await TenantEdition.findOne({
      where: { tenantId, status: "active" }
    });
    return subscription;
  }

  public async createCheckoutSession(
    userId: number,
    tenantId: number,
    editionId: number,
    billingCycle: "weekly" | "monthly" | "yearly",
    successUrl: string,
    cancelUrl: string
  ): Promise<string> {

    // 1. Fetch Tenant & Edition details
    const tenant = await Tenant.findByPk(tenantId);
    const edition = await Edition.findByPk(editionId);

    if (!tenant) throw new UserFriendlyException("Tenant not found", 404);
    if (!edition) throw new UserFriendlyException("Edition not found", 404);

    const existingSubscription = await TenantEdition.findOne({
  where: {
    tenantId,
    editionId,
    status: "active",
    endDate: {
      [Op.gt]: new Date(),
    },
  },
});

if (existingSubscription) {
  throw new UserFriendlyException(
    "You already have an active subscription for this edition.",
    400
  );
}

    // 2. Determine price based on billing cycle
    let amount = 0;
    if (billingCycle === "weekly") amount = edition.weeklyPrice;
    else if (billingCycle === "monthly") amount = edition.monthlyPrice;
    else if (billingCycle === "yearly") amount = edition.yearlyPrice;

    if (amount <= 0) throw new UserFriendlyException("Invalid price configuration", 400);

    // 3. Create Stripe Customer if not exists
    let stripeCustomerId = tenant.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        name: tenant.displayName || tenant.name,
        metadata: { tenantId: tenantId.toString() },
      });
      stripeCustomerId = customer.id;
      tenant.stripeCustomerId = stripeCustomerId;
      await tenant.save();
    }

    // 4. Create Stripe Checkout Session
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
            unit_amount: Math.round(amount * 100), // Stripe takes amounts in cents
          },
          quantity: 1,
        },
      ],
      mode: "payment", // "subscription" use korle direct stripe recurring handle kore, simple one-time processing er jonno "payment" safe
      success_url: successUrl,
      cancel_url: cancelUrl,
      metadata: {
        userId: userId.toString(),
        tenantId: tenantId.toString(),
        editionId: editionId.toString(),
        billingCycle,
      },
    });

    // 5. Initialize PaymentHistory record as pending
    await PaymentHistory.create({
      tenantId,
      editionId,
      amount,
      currency: "usd",
      paymentStatus: "pending",
      stripeCheckoutSessionId: session.id,
    });

    // 6. Return the raw Stripe Checkout Session URL
    return session.url!;
  }

  public async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    let event: Stripe.Event;

    try {
      event = stripe.webhooks.constructEvent(
        rawBody,
        signature,
        process.env.STRIPE_WEBHOOK_SECRET as string
      );
    } catch (err: any) {
      throw new UserFriendlyException(`Webhook Signature verification failed: ${err.message}`, 400);
    }

    // Handle checkout.session.completed event
    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const metadata = session.metadata;

      if (!metadata) return;

      const tenantId = parseInt(metadata.tenantId!);
      const editionId = parseInt(metadata.editionId!);
      const billingCycle = metadata.billingCycle as "weekly" | "monthly" | "yearly";
      const userId = parseInt(metadata.userId!);

      // Find tracking payment history record
      const paymentHistory = await this.paymentHistoryRepo.findBySessionId(session.id);
      if (paymentHistory) {
        paymentHistory.paymentStatus = "success";
        paymentHistory.stripePaymentIntentId = session.payment_intent as string;
        await paymentHistory.save();
      }

      // Calculate Subscription end dates dynamically
      const startDate = new Date();
      const endDate = new Date();
      if (billingCycle === "weekly") endDate.setDate(startDate.getDate() + 7);
      else if (billingCycle === "monthly") endDate.setMonth(startDate.getMonth() + 1);
      else if (billingCycle === "yearly") endDate.setFullYear(startDate.getFullYear() + 1);

      // Create or Update Active Tenant Subscription State
      const existingSubscription = await TenantEdition.findOne({
        where: { tenantId, status: "active" },
      });

      if (existingSubscription) {
        // Soft expire or disable the old subscription record if switching plans
        existingSubscription.status = "expired";
        await existingSubscription.save();
      }

      await TenantEdition.create({
        tenantId,
        editionId,
        billingCycle,
        status: "active",
        startDate,
        endDate,
        createdBy: userId,
      });

      console.log(` Webhook verified: Subscription activated & history stored for Tenant: ${tenantId}`);
    }
  }
}