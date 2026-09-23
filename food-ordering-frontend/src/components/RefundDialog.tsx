import { useState } from "react";
import { Order } from "@/types";
import { useCreateRefund } from "@/api/OrderApi";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Textarea } from "./ui/textarea";
import { Label } from "./ui/label";
import { formatZARIntl } from "@/config/currency";
import { Undo2 } from "lucide-react";

type Props = {
  order: Order;
};

const RefundDialog = ({ order }: Props) => {
  const [open, setOpen] = useState(false);
  const [amountRands, setAmountRands] = useState("");
  const [reason, setReason] = useState("");
  const { createRefund, isLoading } = useCreateRefund();

  const refundableCents = (order.totalAmount || 0) - (order.totalRefundedAmount || 0);
  if (refundableCents <= 0) return null;

  const handleSubmit = async () => {
    if (!reason.trim()) return;
    const amountCents = amountRands ? Math.round(parseFloat(amountRands) * 100) : undefined;
    await createRefund({ orderId: order._id, amount: amountCents, reason: reason.trim() });
    setOpen(false);
    setAmountRands("");
    setReason("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5 text-munchmap-tomato">
          <Undo2 className="h-3.5 w-3.5" /> Refund
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Refund order {order.orderReference}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Refundable: {formatZARIntl(refundableCents)}. Leave the amount blank for a full
            refund of the remaining balance.
          </p>
          <div className="space-y-1.5">
            <Label>Amount (R) — optional</Label>
            <Input
              type="number"
              step="0.01"
              min="0.01"
              max={(refundableCents / 100).toFixed(2)}
              value={amountRands}
              onChange={(e) => setAmountRands(e.target.value)}
              placeholder={`Full refund: R${(refundableCents / 100).toFixed(2)}`}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Item was out of stock"
              rows={3}
            />
          </div>
          <Button
            onClick={handleSubmit}
            disabled={!reason.trim() || isLoading}
            variant="destructive"
            className="w-full"
          >
            Confirm refund
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RefundDialog;
