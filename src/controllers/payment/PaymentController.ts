import { Body, Controller, Post, Route, Tags, Header, Get, Request } from "tsoa";
import { PaymentService } from "../../services/payment/PaymentService";
import { ResponseDto } from "../../dtos/common/ResponseDto";
import { AuthRequest } from "../../middlewares/authMiddleware";

interface CheckoutRequest {
  editionId: number;
  billingCycle: "weekly" | "monthly" | "yearly";
  successUrl: string;
  cancelUrl: string;
}

@Route("payment")
@Tags("Payment")
export class PaymentController extends Controller {
  private paymentService = new PaymentService();

  // ==========================================
  // 📜 Get Payment History (authenticated user's tenant)
  // ==========================================
  @Get("history")
  public async getHistory(
    @Request() req: AuthRequest
  ): Promise<ResponseDto<any>> {
    return await ResponseDto.ReturnResult(async () => {
      const tenantId = req.user!.tenantId;
      return await this.paymentService.getPaymentHistory(tenantId);
    });
  }

  // ==========================================
  // 📦 Get Active Subscription (authenticated user's tenant)
  // ==========================================
  @Get("subscription")
  public async getSubscription(
    @Request() req: AuthRequest
  ): Promise<ResponseDto<any>> {
    return await ResponseDto.ReturnResult(async () => {
      const tenantId = req.user!.tenantId;
      return await this.paymentService.getActiveSubscription(tenantId);
    });
  }

  // ==========================================
  // 🛒 Create Checkout Session
  // ==========================================
  @Post("checkout")
  public async createCheckout(
    @Request() req: AuthRequest,
    @Body() body: CheckoutRequest
  ): Promise<ResponseDto<{ checkoutUrl: string } | null>> {
    return await ResponseDto.ReturnResult(async () => {
      const userId = req.user!.userId;
      const tenantId = req.user!.tenantId;

      const checkoutUrl = await this.paymentService.createCheckoutSession(
        userId,
        tenantId,
        body.editionId,
        body.billingCycle,
        body.successUrl,
        body.cancelUrl
      );
      return { checkoutUrl };
    });
  }

  // ==========================================
  // 🪝 Stripe Webhook (no auth)
  // ==========================================
  @Post("webhook")
  public async handleStripeWebhook(
    @Header("stripe-signature") signature: string,
    @Body() rawBody: any
  ): Promise<void> {
    await this.paymentService.handleWebhook(rawBody, signature);
    this.setStatus(200);
  }
}