import { useState } from "react";
import { Star } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import { useCreateReview } from "@/api/ReviewApi";
import { cn } from "@/lib/utils";

type Props = {
  orderId: string;
};

const ReviewForm = ({ orderId }: Props) => {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const { createReview, isLoading } = useCreateReview();
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) return;
    await createReview({ orderId, rating, comment: comment.trim() || undefined });
    setSubmitted(true);
  };

  if (submitted) {
    return (
      <div className="rounded-lg border bg-munchmap-cream/40 p-4 text-sm text-center">
        Thanks for your review!
      </div>
    );
  }

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <p className="font-medium text-sm">How was your order?</p>
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => setRating(star)}
            onMouseEnter={() => setHoverRating(star)}
            onMouseLeave={() => setHoverRating(0)}
            aria-label={`Rate ${star} stars`}
          >
            <Star
              className={cn(
                "h-7 w-7 transition-colors",
                (hoverRating || rating) >= star
                  ? "fill-munchmap-sunshine text-munchmap-sunshine"
                  : "text-muted-foreground"
              )}
            />
          </button>
        ))}
      </div>
      <Textarea
        placeholder="Anything you'd like to add? (optional)"
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        rows={3}
      />
      <Button
        onClick={handleSubmit}
        disabled={rating === 0 || isLoading}
        className="w-full sm:w-auto bg-munchmap-carrot"
      >
        Submit review
      </Button>
    </div>
  );
};

export default ReviewForm;
