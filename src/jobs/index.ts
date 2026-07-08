import { PaymentCron } from "./PaymentCron";

export function startCronJobs() {
    new PaymentCron().start();
}