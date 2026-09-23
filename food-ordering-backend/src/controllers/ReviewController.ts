import { Request, Response } from "express";
import mongoose from "mongoose";
import Review from "../models/review";
import Order from "../models/order";
import Restaurant from "../models/restaurant";

const FULFILLED_STATUSES = ["delivered", "collected", "completed"];

/** Recompute the denormalized rating aggregate from scratch — never incremented in place. */
const recomputeRestaurantRating = async (restaurantId: mongoose.Types.ObjectId | string) => {
  const [agg] = await Review.aggregate([
    { $match: { restaurant: new mongoose.Types.ObjectId(restaurantId), isHidden: false } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);

  await Restaurant.findByIdAndUpdate(restaurantId, {
    averageRating: agg ? Math.round(agg.avg * 10) / 10 : 0,
    reviewCount: agg ? agg.count : 0,
  });
};

/** Customer leaves a review for their own completed order. */
const createReview = async (req: Request, res: Response) => {
  try {
    const { orderId, rating, comment } = req.body as {
      orderId: string;
      rating: number;
      comment?: string;
    };

    if (!orderId || !rating || rating < 1 || rating > 5) {
      return res.status(400).json({ message: "orderId and a rating from 1-5 are required" });
    }

    const order = await Order.findById(orderId);
    if (!order || order.user?.toString() !== req.userId) {
      return res.status(404).json({ message: "order not found" });
    }
    if (!FULFILLED_STATUSES.includes(order.status)) {
      return res.status(400).json({ message: "You can only review a completed order" });
    }

    const review = await Review.create({
      order: order._id,
      restaurant: order.restaurant,
      user: req.userId,
      rating,
      comment,
    });

    await recomputeRestaurantRating(order.restaurant as any);

    res.status(201).json(review);
  } catch (error: any) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "You've already reviewed this order" });
    }
    console.error("Error creating review:", error);
    res.status(500).json({ message: "Unable to create review" });
  }
};

/** Public: reviews for a restaurant's page. */
const getRestaurantReviews = async (req: Request, res: Response) => {
  try {
    const reviews = await Review.find({
      restaurant: req.params.restaurantId,
      isHidden: false,
    })
      .populate("user", "name")
      .sort({ createdAt: -1 })
      .limit(100);

    res.json(reviews);
  } catch (error) {
    console.error("Error fetching reviews:", error);
    res.status(500).json({ message: "Unable to fetch reviews" });
  }
};

/** Whether the logged-in customer can/has already reviewed a given order. */
const getReviewForOrder = async (req: Request, res: Response) => {
  try {
    const review = await Review.findOne({ order: req.params.orderId });
    res.json(review || null);
  } catch (error) {
    res.status(500).json({ message: "Unable to fetch review" });
  }
};

/** Restaurant owner replies to a review on their own restaurant. */
const replyToReview = async (req: Request, res: Response) => {
  try {
    const { text } = req.body as { text: string };
    if (!text) {
      return res.status(400).json({ message: "text is required" });
    }

    const review = await Review.findById(req.params.reviewId).populate("restaurant");
    if (!review) {
      return res.status(404).json({ message: "review not found" });
    }

    const restaurant = review.restaurant as any;
    if (restaurant.user?.toString() !== req.userId) {
      return res.status(403).json({ message: "Not authorized to reply to this review" });
    }

    review.restaurantReply = { text, repliedAt: new Date() };
    await review.save();

    res.json(review);
  } catch (error) {
    console.error("Error replying to review:", error);
    res.status(500).json({ message: "Unable to reply to review" });
  }
};

// ---- Admin moderation ----

const listReviewsAdmin = async (req: Request, res: Response) => {
  try {
    const { restaurantId, hidden } = req.query as { restaurantId?: string; hidden?: string };
    const query: any = {};
    if (restaurantId) query.restaurant = restaurantId;
    if (hidden !== undefined) query.isHidden = hidden === "true";

    const reviews = await Review.find(query)
      .populate("restaurant", "restaurantName")
      .populate("user", "name email")
      .sort({ createdAt: -1 })
      .limit(200);

    res.json(reviews);
  } catch (error) {
    console.error("Error listing reviews for admin:", error);
    res.status(500).json({ message: "Unable to list reviews" });
  }
};

const setReviewVisibility = async (req: Request, res: Response) => {
  try {
    const { isHidden, reason } = req.body as { isHidden: boolean; reason?: string };

    const review = await Review.findById(req.params.reviewId);
    if (!review) {
      return res.status(404).json({ message: "review not found" });
    }

    review.isHidden = isHidden;
    review.hiddenReason = isHidden ? reason : undefined;
    await review.save();

    await recomputeRestaurantRating(review.restaurant as any);

    res.json(review);
  } catch (error) {
    console.error("Error updating review visibility:", error);
    res.status(500).json({ message: "Unable to update review" });
  }
};

export default {
  createReview,
  getRestaurantReviews,
  getReviewForOrder,
  replyToReview,
  listReviewsAdmin,
  setReviewVisibility,
};
