import express from "express";
import verifyToken from "../middleware/auth";
import verifyAdmin from "../middleware/adminAuth";
import AdminController from "../controllers/AdminController";
import PayoutController from "../controllers/PayoutController";
import ReviewController from "../controllers/ReviewController";
import {
  validateAdminDocumentReviewRequest,
  validateAdminRejectRequest,
  validateAdminRestaurantIdParam,
  validateAdminReviewVisibilityRequest,
  validateAdminListRestaurantsQuery,
  validateAdminListReviewsQuery,
} from "../middleware/validation";

const router = express.Router();

router.use(verifyToken, verifyAdmin);

router.get("/restaurants", validateAdminListRestaurantsQuery, AdminController.listRestaurants);
router.get("/restaurants/:restaurantId", validateAdminRestaurantIdParam, AdminController.getRestaurantDetail);
router.patch(
  "/restaurants/:restaurantId/documents/:documentId",
  validateAdminDocumentReviewRequest,
  AdminController.reviewDocument
);
router.post(
  "/restaurants/:restaurantId/approve",
  validateAdminRestaurantIdParam,
  AdminController.approveRestaurant
);
router.post("/restaurants/:restaurantId/reject", validateAdminRejectRequest, AdminController.rejectRestaurant);
router.get(
  "/restaurants/:restaurantId/balance",
  validateAdminRestaurantIdParam,
  PayoutController.getRestaurantBalanceAdmin
);
router.get(
  "/restaurants/:restaurantId/payouts",
  validateAdminRestaurantIdParam,
  PayoutController.getRestaurantPayoutsAdmin
);
router.get("/reviews", validateAdminListReviewsQuery, ReviewController.listReviewsAdmin);
router.patch(
  "/reviews/:reviewId/visibility",
  validateAdminReviewVisibilityRequest,
  ReviewController.setReviewVisibility
);

export default router;
