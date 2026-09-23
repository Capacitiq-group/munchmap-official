import { useState } from "react";
import { Restaurant } from "@/types";
import { useGetMyUser } from "@/api/MyUserApi";
import {
  useGetPlans,
  useGetMySubscription,
  useSubscribeToPlan,
  useCancelSubscription,
  useValidateDiscountCode,
} from "@/api/SubscriptionApi";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { Badge } from "./ui/badge";
import { Input } from "./ui/input";
import { Check, Tag, PartyPopper } from "lucide-react";
import { formatZAR } from "@/config/currency";
import { cn } from "@/lib/utils";

type Props = {
  restaurant?: Restaurant;
};

const BillingTab = ({ restaurant }: Props) => {
  const { currentUser } = useGetMyUser();
  const { plans, isLoading: plansLoading } = useGetPlans();
  const { subscription, refetch } = useGetMySubscription(!!restaurant);
  const { subscribeToPlan, isLoading: isSubscribing } = useSubscribeToPlan();
  const { cancelSubscription, isLoading: isCancelling } = useCancelSubscription();
  const { validateDiscountCode, discountResult, isLoading: isValidating } =
    useValidateDiscountCode();

  const [discountCode, setDiscountCode] = useState("");
  const [appliedTo, setAppliedTo] = useState<string | null>(null);

  const currentPlanId = subscription?.planId || restaurant?.subscription?.planId || "starter";
  const isPromoPeriod = subscription?.isPromoPeriod;

  const handleApplyCode = async (planId: string) => {
    if (!discountCode.trim()) return;
    await validateDiscountCode({ code: discountCode.trim(), planId });
    setAppliedTo(planId);
  };

  const handleSubscribe = async (planId: string) => {
    if (!restaurant || !currentUser?.email) return;
    const data = await subscribeToPlan({
      planId,
      email: currentUser.email,
      discountCode: appliedTo === planId && discountResult?.valid ? discountCode.trim() : undefined,
    });
    if (data.url) {
      window.location.href = data.url;
    } else {
      refetch();
    }
  };

  const handleCancel = async () => {
    await cancelSubscription();
    refetch();
  };

  if (plansLoading) {
    return <div className="text-center py-8 text-muted-foreground">Loading plans...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-2 rounded-md border border-munchmap-carrot/40 bg-munchmap-cream/40 p-3 text-sm">
        <PartyPopper className="h-4 w-4 text-munchmap-carrot mt-0.5 shrink-0" />
        <span>
          Launch offer: sign up for Growth or Pro in October 2026 and get{" "}
          <strong>50% off your first month</strong> with code{" "}
          <code className="bg-white px-1 rounded">LAUNCH2026</code>.
        </span>
      </div>

      {isPromoPeriod && subscription?.promoAppliesUntil && (
        <div className="text-sm text-muted-foreground">
          Your promo pricing applies until{" "}
          {new Date(subscription.promoAppliesUntil).toLocaleDateString("en-ZA")}. After that
          we'll be in touch to confirm full-price billing.
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          const discountAppliedHere =
            appliedTo === plan.id && discountResult?.valid && plan.priceCents > 0;

          return (
            <Card
              key={plan.id}
              className={cn(
                "flex flex-col",
                isCurrent && "border-munchmap-carrot border-2"
              )}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{plan.name}</CardTitle>
                  {isCurrent && <Badge className="bg-munchmap-carrot">Current</Badge>}
                </div>
                <div className="text-2xl font-bold">
                  {plan.priceCents === 0 ? (
                    "Free"
                  ) : discountAppliedHere ? (
                    <span className="flex items-baseline gap-2">
                      <span className="line-through text-muted-foreground text-base">
                        {formatZAR(plan.priceCents)}
                      </span>
                      <span>{formatZAR(discountResult!.discountedPriceCents!)}</span>
                    </span>
                  ) : (
                    formatZAR(plan.priceCents)
                  )}
                  {plan.priceCents > 0 && (
                    <span className="text-sm font-normal text-muted-foreground">
                      {" "}
                      / month{discountAppliedHere ? " (first month)" : ""}
                    </span>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex flex-col flex-1 gap-4">
                <ul className="space-y-2 flex-1">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-munchmap-forest mt-0.5 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {!isCurrent && plan.priceCents > 0 && (
                  <div className="flex gap-2">
                    <Input
                      placeholder="Discount code"
                      value={appliedTo === plan.id ? discountCode : ""}
                      onChange={(e) => {
                        setDiscountCode(e.target.value);
                        setAppliedTo(plan.id);
                      }}
                      className="text-sm"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleApplyCode(plan.id)}
                      disabled={isValidating || !discountCode.trim()}
                    >
                      <Tag className="h-4 w-4" />
                    </Button>
                  </div>
                )}
                {appliedTo === plan.id && discountResult && (
                  <p
                    className={cn(
                      "text-xs",
                      discountResult.valid ? "text-munchmap-forest" : "text-destructive"
                    )}
                  >
                    {discountResult.valid ? discountResult.description : discountResult.message}
                  </p>
                )}

                {isCurrent ? (
                  plan.id !== "starter" && (
                    <Button
                      variant="outline"
                      onClick={handleCancel}
                      disabled={isCancelling}
                      className="w-full"
                    >
                      Cancel plan
                    </Button>
                  )
                ) : (
                  <Button
                    onClick={() => handleSubscribe(plan.id)}
                    disabled={isSubscribing}
                    className="w-full bg-munchmap-carrot"
                  >
                    {plan.priceCents === 0 ? "Switch to Starter" : "Upgrade"}
                  </Button>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default BillingTab;
