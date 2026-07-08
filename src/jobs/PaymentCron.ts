import cron from "node-cron";
import { PaymentService } from "../services/payment/PaymentService";

export class PaymentCron {

    private paymentService = new PaymentService();

    public start() {

        console.log("Payment Cron Started");

        cron.schedule("*/1 * * * *", async () => {

            console.log("Checking Pending Payments...");

            await this.paymentService.checkPendingPayments();

        });

    }

}