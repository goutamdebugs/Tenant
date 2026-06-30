import { BaseRepo } from "../BaseRepo";
import PaymentHistory from "../../db/models/PaymentHistory";

export class PaymentHistoryRepo extends BaseRepo<PaymentHistory> {
  constructor() {
    super(PaymentHistory);
  }

  public async findBySessionId(stripeCheckoutSessionId: string): Promise<PaymentHistory | null> {
    return await PaymentHistory.findOne({ where: { stripeCheckoutSessionId } });
  }
}