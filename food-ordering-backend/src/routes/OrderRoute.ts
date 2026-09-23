import express from "express";
import verifyToken from "../middleware/auth";
import OrderController from "../controllers/OrderController";
import RefundController from "../controllers/RefundController";
import CollectionController from "../controllers/CollectionController";
import { checkoutLimiter, collectionLimiter } from "../middleware/rateLimiters";
import { validateCheckoutRequest, validateRefundRequest, validateCollectionConfirmRequest } from "../middleware/validation";

const router = express.Router();

router.get("/", verifyToken, OrderController.getMyOrders);
router.post(
  "/checkout/create-checkout-session",
  verifyToken,
  checkoutLimiter,
  validateCheckoutRequest,
  OrderController.createCheckoutSession
);
router.post("/:orderId/refund", verifyToken, validateRefundRequest, RefundController.createRefund);

// Public collection-code redemption — the QR shown on a customer's order
// status page resolves to these. See CollectionController for why this is
// deliberately unauthenticated (code-as-ticket, not user-as-identity).
// Rate-limited since a valid orderId + guessed code is the only thing
// standing between "anyone" and marking someone else's order collected.
router.get("/collect/:orderId/verify", collectionLimiter, CollectionController.verifyCollectionCode);
router.post(
  "/collect/:orderId",
  collectionLimiter,
  validateCollectionConfirmRequest,
  CollectionController.confirmCollection
);

// Payment webhooks now arrive at /api/webhooks/paystack (see PaymentWebhookRoute) —
// Paystack handles both order payments and subscription billing on one stream.

export default router;
