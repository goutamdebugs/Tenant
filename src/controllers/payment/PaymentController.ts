import { Body, Controller, Post, Route, Tags, Header, Get, Path, Request } from "tsoa";
import { PaymentService } from "../../services/payment/PaymentService";
import { ResponseDto } from "../../dtos/common/ResponseDto";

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
  // Get Payment History Endpoint
  // ==========================================
  @Get("history/{tenantId}")
  public async getHistory(
    @Path() tenantId: number
  ): Promise<ResponseDto<any>> {
    return await ResponseDto.ReturnResult(async () => {
      return await this.paymentService.getPaymentHistory(tenantId);
    });
  }

  // ==========================================
  // Get Active Subscription Endpoint
  // ==========================================
  @Get("subscription/{tenantId}")
  public async getSubscription(
    @Path() tenantId: number
  ): Promise<ResponseDto<any>> {
    return await ResponseDto.ReturnResult(async () => {
      return await this.paymentService.getActiveSubscription(tenantId);
    });
  }

@Post("checkout")
  public async createCheckout(
    @Request() req: any, 
    @Body() body: CheckoutRequest
  ): Promise<ResponseDto<{ checkoutUrl: string } | null>> {
    return await ResponseDto.ReturnResult(async () => {
      
      
      const userId = req.user.userId;
      const tenantId = req.user.tenantId;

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

  @Post("webhook")
  public async handleStripeWebhook(
    @Header("stripe-signature") signature: string,
    @Body() rawBody: any // Express.raw parsed buffer direct inject hobe runtime dynamic context middleware theke
  ): Promise<void> {
    await this.paymentService.handleWebhook(rawBody, signature);
    this.setStatus(200);
  }
}