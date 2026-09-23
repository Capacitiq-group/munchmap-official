import { useGetMyBalance, useGetMyPayouts } from "@/api/PayoutApi";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Badge } from "./ui/badge";
import { formatZARIntl } from "@/config/currency";
import { Wallet, Clock, CheckCircle2 } from "lucide-react";

const BalanceSummary = () => {
  const { balance, isLoading: balanceLoading } = useGetMyBalance(true);
  const { payouts, isLoading: payoutsLoading } = useGetMyPayouts(true);

  if (balanceLoading) {
    return <p className="text-sm text-muted-foreground">Loading balance...</p>;
  }

  if (!balance?.hasPayoutAccount) {
    return null; // PayoutsForm above already prompts them to set this up
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <Clock className="h-4 w-4" /> Pending settlement
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatZARIntl(balance.pendingAmount)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Recorded, not yet paid into your bank account
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Settled to date
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatZARIntl(balance.settledAmount)}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Confirmed by Paystack as paid to your account
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Wallet className="h-5 w-5" /> Payout history
          </CardTitle>
        </CardHeader>
        <CardContent>
          {payoutsLoading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : payouts.length === 0 ? (
            <p className="text-sm text-muted-foreground">No payouts recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {payouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm border-b pb-2 last:border-0">
                  <span>{new Date(p.settlement_date).toLocaleDateString("en-ZA")}</span>
                  <span className="font-medium">{formatZARIntl(p.total_amount)}</span>
                  <Badge variant={p.status === "success" ? "default" : "outline"}>
                    {p.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default BalanceSummary;
