// src/repository/payment/PaymentRepo.ts
import { Op } from "sequelize";
import Tenant from "../../db/models/Tenant";
import Edition from "../../db/models/Edition";
import PaymentHistory from "../../db/models/PaymentHistory";
import TenantEdition from "../../db/models/TenantEdition";
import { ITenantEditionAttribute } from "../../db/models/TenantEdition";

export class PaymentRepo {
  // ---------- Tenant ----------
  async findTenantById(id: number): Promise<Tenant | null> {
    return await Tenant.findByPk(id);
  }

  async updateTenantStripeCustomerId(tenantId: number, stripeCustomerId: string): Promise<void> {
    await Tenant.update({ stripeCustomerId }, { where: { id: tenantId } });
  }

  // ---------- Edition ----------
  async findEditionById(id: number): Promise<Edition | null> {
    return await Edition.findByPk(id);
  }

  // ---------- PaymentHistory ----------
  async createPaymentHistory(data: {
    tenantId: number;
    editionId: number;
    amount: number;
    currency: string;
    paymentStatus: "pending" | "success" | "failed";
    stripeCheckoutSessionId: string;
  }): Promise<PaymentHistory> {
    return await PaymentHistory.create(data);
  }

  async findPaymentBySessionId(sessionId: string): Promise<PaymentHistory | null> {
    return await PaymentHistory.findOne({
      where: { stripeCheckoutSessionId: sessionId },
    });
  }

  async updatePaymentHistory(id: number, data: {
    paymentStatus?: "pending" | "success" | "failed";
    stripePaymentIntentId?: string;
  }): Promise<void> {
    await PaymentHistory.update(data, { where: { id } });
  }

  async getPaymentHistoryByTenant(tenantId: number): Promise<PaymentHistory[]> {
    return await PaymentHistory.findAll({
      where: { tenantId },
      order: [["createdAt", "DESC"]],
    });
  }

  // ---------- TenantEdition (Subscription) ----------
  
  
  async findActiveSubscription(tenantId: number, editionId?: number): Promise<TenantEdition | null> {
    const where: any = {
      tenantId,
      status: "active",
      endDate: { [Op.gt]: new Date() },
    };
    if (editionId) where.editionId = editionId;
    
    return await TenantEdition.findOne({
      where,
      include: [
        {
          model: Edition,
          attributes: ['id', 'name', 'monthlyPrice', 'yearlyPrice'] // 👈 দরকারি fields
        }
      ]
    });
  }

  
  async findAllActiveSubscriptionsByTenant(tenantId: number): Promise<TenantEdition[]> {
    return await TenantEdition.findAll({
      where: {
        tenantId,
        status: "active",
        endDate: { [Op.gt]: new Date() },
      },
      include: [
        {
          model: Edition, 
          attributes: ['id', 'name', 'monthlyPrice', 'yearlyPrice']
        }
      ]
    });
  }

  async createTenantEdition(data: {
    tenantId: number;
    editionId: number;
    billingCycle: "weekly" | "monthly" | "yearly";
    status: "pending" | "active" | "cancelled" | "expired";
    startDate: Date;
    endDate: Date;
    createdBy: number;
  }): Promise<TenantEdition> {
    return await TenantEdition.create(data);
  }

  async updateTenantEditionStatus(
    id: number, 
    status: "pending" | "active" | "cancelled" | "expired"
  ): Promise<void> {
    await TenantEdition.update({ status }, { where: { id } });
  }

    public async markAbandonedPaymentsAsFailed(): Promise<number> {
    const [updatedCount] = await PaymentHistory.update(
        {
            paymentStatus: "failed"  
        },
        {
            where: {
                paymentStatus: "pending", 
                createdAt: {
                    [Op.lt]: new Date(Date.now() - 10 * 60 * 1000)
                }
            }
        }
    );
    return updatedCount;
}

}