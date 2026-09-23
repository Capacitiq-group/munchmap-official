import { useEffect, useState } from "react";
import * as api from "@/api/admin";
import { AdminReview } from "@/api/admin";
import { Badge, Button, Card } from "@/components/ui";
import { Star, EyeOff, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

const ReviewsModerationPage = () => {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showHiddenOnly, setShowHiddenOnly] = useState(false);

  const load = async () => {
    setIsLoading(true);
    try {
      const data = await api.listReviews(
        showHiddenOnly ? { hidden: true } : undefined
      );
      setReviews(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showHiddenOnly]);

  const handleToggleHidden = async (review: AdminReview) => {
    let reason: string | undefined;
    if (!review.isHidden) {
      reason = window.prompt("Reason for hiding this review:") || undefined;
      if (!reason) return;
    }
    await api.setReviewVisibility(review._id, !review.isHidden, reason);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Reviews moderation</h1>
        <button
          onClick={() => setShowHiddenOnly((s) => !s)}
          className={cn(
            "text-sm rounded-full px-3 py-1.5 border",
            showHiddenOnly ? "bg-munchmap-carrot text-white border-munchmap-carrot" : "bg-white"
          )}
        >
          Hidden only
        </button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading...</p>
      ) : reviews.length === 0 ? (
        <p className="text-sm text-muted-foreground">No reviews found.</p>
      ) : (
        <div className="grid gap-3">
          {reviews.map((review) => (
            <Card key={review._id} className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">{review.restaurant?.restaurantName}</p>
                  <p className="text-xs text-muted-foreground">
                    {review.user?.name} ({review.user?.email})
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {review.isHidden && <Badge tone="destructive">Hidden</Badge>}
                  <div className="flex">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={cn(
                          "h-4 w-4",
                          review.rating >= star
                            ? "fill-munchmap-sunshine text-munchmap-sunshine"
                            : "text-muted-foreground"
                        )}
                      />
                    ))}
                  </div>
                </div>
              </div>
              {review.comment && <p className="text-sm">{review.comment}</p>}
              {review.isHidden && review.hiddenReason && (
                <p className="text-xs text-munchmap-tomato">Reason: {review.hiddenReason}</p>
              )}
              <Button
                variant="outline"
                onClick={() => handleToggleHidden(review)}
                className="gap-1.5 text-xs py-1"
              >
                {review.isHidden ? (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Unhide
                  </>
                ) : (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Hide
                  </>
                )}
              </Button>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default ReviewsModerationPage;
