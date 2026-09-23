import express from "express";
import DeliveryController from "../controllers/DeliveryController";
import { validateDeliveryQuoteRequest } from "../middleware/validation";

const router = express.Router();

router.post("/quote", validateDeliveryQuoteRequest, DeliveryController.getDeliveryQuote);

// Raw-body parsing for this path is configured in index.ts, mirroring the
// Stripe webhook route, so signature verification sees the exact bytes.
router.post("/webhook/:provider", DeliveryController.receiveProviderWebhook);

export default router;
