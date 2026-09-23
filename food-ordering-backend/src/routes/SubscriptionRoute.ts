import express from "express";
import verifyToken from "../middleware/auth";
import SubscriptionController from "../controllers/SubscriptionController";
import { validateSubscribeRequest, validateDiscountCodeQuery } from "../middleware/validation";

const router = express.Router();

router.get("/plans", SubscriptionController.getPlans);
router.get("/discount", validateDiscountCodeQuery, SubscriptionController.validateDiscountCode);
router.get("/me", verifyToken, SubscriptionController.getMySubscription);
router.post(
  "/onboarding/start-plan",
  verifyToken,
  validateSubscribeRequest,
  SubscriptionController.startOnboardingPlan
);
router.post("/subscribe", verifyToken, validateSubscribeRequest, SubscriptionController.subscribeToPlan);
router.post("/cancel", verifyToken, SubscriptionController.cancelSubscription);

export default router;
