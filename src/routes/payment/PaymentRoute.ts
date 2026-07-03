import { Router, Request, Response } from "express";
import express from "express";
import { PaymentController } from "../../controllers/payment/PaymentController";
import { authMiddleware, AuthRequest } from "../../middlewares/authMiddleware";
import { auditMiddleware } from "../../middlewares/auditMiddleware";
export class PaymentRoute {
  public router: Router;
  private controller: PaymentController;

  constructor() {
    this.router = Router();
    this.controller = new PaymentController();
    this.setupRoutes();
  }

  private setupRoutes(): void {
    // ==========================================
    // 📜 Get Payment History (authenticated)
    // ==========================================
    this.router.get(
      "/history",
      authMiddleware,
      auditMiddleware,
      async (req: AuthRequest, res: Response) => {
        try {
          const result = await this.controller.getHistory(req);
          const statusCode = result.StatusCode || (result.Success ? 200 : 400);
          res.status(statusCode).json(result);
        } catch (error: any) {
          res.status(500).json({ success: false, error: error.message });
        }
      }
    );

    // ==========================================
    // 📦 Get Active Subscription (authenticated)
    // ==========================================
    this.router.get(
      "/subscription",
      authMiddleware,
      auditMiddleware,
          async (req: AuthRequest, res: Response) => {
        try {
          const result = await this.controller.getSubscription(req);
          const statusCode = result.StatusCode || (result.Success ? 200 : 400);
          res.status(statusCode).json(result);
        } catch (error: any) {
          res.status(500).json({ success: false, error: error.message });
        }
      }
    );

    // ==========================================
    // 🛒 Create Checkout (authenticated)
    // ==========================================
    this.router.post(
      "/checkout",
      authMiddleware,
      auditMiddleware,
      express.json(),
      async (req: AuthRequest, res: Response) => {
        try {
          const result = await this.controller.createCheckout(req, req.body);
          const statusCode = result.StatusCode || (result.Success ? 200 : 400);
          res.status(statusCode).json(result);
        } catch (error: any) {
          res.status(500).json({ success: false, error: error.message });
        }
      }
    );

    // ==========================================
    // 🪝 Webhook (no auth, raw body required)
    // ==========================================
    this.router.post(
      "/webhook",
      express.raw({ type: "application/json" }),
      async (req: Request, res: Response) => {
        try {
          const signature = req.headers["stripe-signature"] as string;
          await this.controller.handleStripeWebhook(signature, req.body);
          res.status(200).send("Webhook received successfully");
        } catch (error: any) {
          console.error("Webhook Error:", error.message);
          res.status(400).send(`Webhook Error: ${error.message}`);
        }
      }
    );
  }
}