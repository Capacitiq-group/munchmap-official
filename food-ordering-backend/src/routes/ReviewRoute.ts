import express from "express";
import verifyToken from "../middleware/auth";
import ReviewController from "../controllers/ReviewController";
import { validateReviewRequest, validateReviewReplyRequest } from "../middleware/validation";

const router = express.Router();

router.get("/restaurant/:restaurantId", ReviewController.getRestaurantReviews);
router.get("/order/:orderId", verifyToken, ReviewController.getReviewForOrder);
router.post("/", verifyToken, validateReviewRequest, ReviewController.createReview);
router.post("/:reviewId/reply", verifyToken, validateReviewReplyRequest, ReviewController.replyToReview);

export default router;
