import express from "express";
import PaymentWebhookController from "../controllers/PaymentWebhookController";
import DiditWebhookController from "../controllers/DiditWebhookController";

const router = express.Router();

router.post("/paystack", PaymentWebhookController.receiveWebhook);
router.post("/didit", DiditWebhookController.receiveWebhook);

export default router;
