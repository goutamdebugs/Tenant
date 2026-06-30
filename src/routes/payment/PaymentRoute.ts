import { Router, Request, Response } from "express";
import express from "express";
import { PaymentController } from "../../controllers/payment/PaymentController";
import { authMiddleware } from "../../middlewares/authMiddleware";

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
    // 📜 Get Payment History Route
    // ==========================================
    this.router.get(
      "/history/:tenantId",
      authMiddleware, 
      async (req: any, res: Response) => {
        try {
          
          const tenantId = parseInt(req.params.tenantId);
          
          
          const result = await this.controller.getHistory(tenantId);
          
          const statusCode = result.StatusCode || (result.Success ? 200 : 400);
          res.status(statusCode).json(result);
        } catch (error: any) {
          res.status(500).json({ success: false, error: error.message });
        }
      }
    );

    // ==========================================
    // 📦 Get Active Subscription Route
    // ==========================================
    this.router.get(
      "/subscription/:tenantId",
      authMiddleware,
      async (req: any, res: Response) => {
        try {
          const tenantId = parseInt(req.params.tenantId);
          
          const result = await this.controller.getSubscription(tenantId);
          
          const statusCode = result.StatusCode || (result.Success ? 200 : 400);
          res.status(statusCode).json(result);
        } catch (error: any) {
          res.status(500).json({ success: false, error: error.message });
        }
      }
    );
    // ==========================================
    // 🛒 Checkout Route
    // ==========================================
    this.router.post(
      "/checkout",
      authMiddleware, 
      async (req: any, res: Response) => { 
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
    // 🪝 Webhook Route
    // ==========================================
    this.router.post(
      "/webhook",
    // Express middleware to parse raw body for Stripe webhook signature verification
      express.raw({ type: 'application/json' }), 
      async (req: Request, res: Response) => {
        try {
          // fixed: Webhook signature verification and raw body handling
          const signature = req.headers["stripe-signature"] as string;
          
          await this.controller.handleStripeWebhook(signature, req.body);
          
          // fixed: Explicitly send a response to Stripe to acknowledge receipt of the webhook
          res.status(200).send("Webhook received successfully");
        } catch (error: any) {
          console.error("Webhook Error:", error.message);
          //  fixed: Send a 400 response to Stripe if signature verification fails
          res.status(400).send(`Webhook Error: ${error.message}`); 
        }
      }
    );
  }
}