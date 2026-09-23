import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    // One review per order — also enforced by the unique index below, so
    // a duplicate POST just fails cleanly rather than creating a second review.
    order: { type: mongoose.Schema.Types.ObjectId, ref: "Order", required: true, unique: true },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },

    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, maxlength: 2000 },

    restaurantReply: {
      text: String,
      repliedAt: Date,
    },

    // Admin moderation — a hidden review is excluded from the public list
    // and from the restaurant's averageRating/reviewCount, but never
    // deleted outright (keeps a record of what was reported/removed and why).
    isHidden: { type: Boolean, default: false },
    hiddenReason: String,
  },
  { timestamps: true }
);

const Review = mongoose.model("Review", reviewSchema);
export default Review;
