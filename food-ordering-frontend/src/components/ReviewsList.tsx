import { useState } from "react";
import { Star, MessageSquare } from "lucide-react";
import { Review } from "@/types";
import { useGetRestaurantReviews, useReplyToReview } from "@/api/ReviewApi";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { cn } from "@/lib/utils";

const StarRow = ({ rating }: { rating: number }) => (
  <div className="flex gap-0.5">
    {[1, 2, 3, 4, 5].map((star) => (
      <Star
        key={star}
        className={cn(
          "h-4 w-4",
          rating >= star
            ? "fill-munchmap-sunshine text-munchmap-sunshine"
            : "text-muted-foreground"
        )}
      />
    ))}
  </div>
);

type Props = {
  restaurantId: string;
  /** Pass true when rendering inside the restaurant owner's own dashboard, to enable replies. */
  canReply?: boolean;
};

const ReviewsList = ({ restaurantId, canReply = false }: Props) => {
  const { reviews, isLoading } = useGetRestaurantReviews(restaurantId);

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading reviews...</p>;
  }

  if (reviews.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No reviews yet — be the first to order and leave one!
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {reviews.map((review) => (
        <ReviewCard key={review._id} review={review} canReply={canReply} />
      ))}
    </div>
  );
};

const ReviewCard = ({ review, canReply }: { review: Review; canReply: boolean }) => {
  const [showReplyForm, setShowReplyForm] = useState(false);
  const [replyText, setReplyText] = useState("");
  const { replyToReview, isLoading } = useReplyToReview();

  const userName = typeof review.user === "object" ? review.user.name : "A customer";

  const handleReply = async () => {
    if (!replyText.trim()) return;
    await replyToReview({ reviewId: review._id, text: replyText.trim() });
    setShowReplyForm(false);
  };

  return (
    <div className="border rounded-lg p-4 space-y-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StarRow rating={review.rating} />
          <span className="text-sm font-medium">{userName}</span>
        </div>
        <span className="text-xs text-muted-foreground">
          {new Date(review.createdAt).toLocaleDateString("en-ZA")}
        </span>
      </div>
      {review.comment && <p className="text-sm">{review.comment}</p>}

      {review.restaurantReply ? (
        <div className="ml-4 mt-2 border-l-2 border-munchmap-carrot/40 pl-3 py-1 bg-munchmap-cream/30 rounded-r-md">
          <p className="text-xs font-medium text-munchmap-carrot">Restaurant reply</p>
          <p className="text-sm">{review.restaurantReply.text}</p>
        </div>
      ) : (
        canReply && (
          <div className="pt-1">
            {showReplyForm ? (
              <div className="space-y-2">
                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write a reply..."
                  rows={2}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={handleReply} disabled={isLoading}>
                    Post reply
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setShowReplyForm(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <button
                onClick={() => setShowReplyForm(true)}
                className="text-xs text-muted-foreground flex items-center gap-1 hover:text-munchmap-carrot"
              >
                <MessageSquare className="h-3.5 w-3.5" /> Reply
              </button>
            )}
          </div>
        )
      )}
    </div>
  );
};

export default ReviewsList;
