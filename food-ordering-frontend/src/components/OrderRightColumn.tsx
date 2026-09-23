import { Order } from "@/types";
import { Badge } from "./ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { Separator } from "./ui/separator";
import { ShoppingBag, DollarSign, Hash, Truck, Package, Star } from "lucide-react";
import { formatZARIntl } from "@/config/currency";
import { useGetReviewForOrder } from "@/api/ReviewApi";
import ReviewForm from "./ReviewForm";
import QrCodeCard from "./QrCodeCard";

const FULFILLED_STATUSES = ["delivered", "collected", "completed"];

type Props = {
  order: Order;
};

const OrderRightColumn = ({ order }: Props) => {
  // Fall back to a computed subtotal for older orders created before the
  // fee-breakdown fields existed on the Order model.
  const subtotal =
    typeof order.subtotalAmount === "number"
      ? order.subtotalAmount
      : order.cartItems.reduce((sum, item) => {
          const menuItem = order.restaurant.menuItems?.find(
            (m) => m._id === item.menuItemId
          );
          const price = menuItem?.price ?? 0;
          return sum + price * parseInt(String(item.quantity), 10);
        }, 0);

  const deliveryFee = order.deliveryFee ?? 0;
  const lowOrderFee = order.lowOrderFee ?? 0;
  const deliveryFacilitationFee = order.deliveryFacilitationFee ?? 0;
  const total =
    typeof order.totalAmount === "number"
      ? order.totalAmount
      : subtotal + deliveryFee + lowOrderFee + deliveryFacilitationFee;

  const formatCurrency = (amount: number) => formatZARIntl(amount);

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("en-ZA", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="space-y-6">
      {/* Order Information */}
      <Card className="">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Hash className="h-5 w-5" />
            Order Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="space-y-1">
              <div className="text-muted-foreground">Order Reference</div>
              <div className="font-mono font-medium">
                {order.orderReference || `#${order._id.slice(-6).toUpperCase()}`}
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-muted-foreground">Order Date</div>
              <div className="font-medium">
                {formatDateTime(order.createdAt)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Badge variant="outline" className="text-xs">
              {order.fulfillmentType === "collection" ? (
                <span className="flex items-center gap-1">
                  <Package className="h-3 w-3" /> Collection
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <Truck className="h-3 w-3" /> Delivery
                </span>
              )}
            </Badge>
          </div>

          {order.fulfillmentType === "collection" && order.collectionReference && (
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-muted-foreground">Collection code</div>
                <div className="font-mono font-medium text-base">
                  {order.collectionReference}
                </div>
              </div>
              {!["collected", "completed", "cancelled", "disputed"].includes(order.status) && (
                <div className="flex justify-center py-2">
                  <QrCodeCard
                    value={`${window.location.origin}/collect/${order._id}?code=${order.collectionReference}`}
                    displayLabel="Show this QR at the counter"
                    size={160}
                  />
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Show this code or QR to the restaurant when you collect your order.
              </p>
            </div>
          )}

          {order.fulfillmentType === "delivery" && order.delivery && (
            <div className="space-y-1 text-sm">
              <div className="text-muted-foreground">Delivery</div>
              <div className="font-medium capitalize">
                {order.delivery.status.replace(/_/g, " ")}
                {order.delivery.provider === "uber_direct" && " · Uber Direct"}
              </div>
              {order.delivery.trackingUrl && (
                <a
                  href={order.delivery.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-munchmap-carrot underline text-sm"
                >
                  Track delivery
                </a>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Order Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <ShoppingBag className="h-5 w-5" />
            Order Items
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {order.cartItems.map((item, idx) => (
              <div
                key={item.menuItemId || item.name + idx}
                className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <Badge variant="secondary" className="text-xs">
                    {item.quantity}
                  </Badge>
                  <span className="font-medium">{item.name}</span>
                </div>
                <div className="text-sm text-muted-foreground">
                  Qty: {item.quantity}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Order Summary */}
      <Card className="bg-primary/5 border-primary/20">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <DollarSign className="h-5 w-5" />
            Order Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-medium">{formatCurrency(subtotal)}</span>
            </div>
            {order.fulfillmentType === "delivery" && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Delivery Fee</span>
                <span className="font-medium">{formatCurrency(deliveryFee)}</span>
              </div>
            )}
            {lowOrderFee > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Low order fee</span>
                <span className="font-medium">{formatCurrency(lowOrderFee)}</span>
              </div>
            )}
            {deliveryFacilitationFee > 0 && (
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">
                  Delivery facilitation fee
                </span>
                <span className="font-medium">
                  {formatCurrency(deliveryFacilitationFee)}
                </span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between items-center text-lg font-semibold">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {FULFILLED_STATUSES.includes(order.status) && <ReviewSection order={order} />}
    </div>
  );
};

const ReviewSection = ({ order }: { order: Order }) => {
  const { review, isLoading } = useGetReviewForOrder(order._id);

  if (isLoading) return null;

  if (review) {
    return (
      <Card>
        <CardContent className="pt-6 space-y-2">
          <div className="flex items-center gap-2">
            <div className="flex">
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`h-4 w-4 ${
                    review.rating >= star
                      ? "fill-munchmap-sunshine text-munchmap-sunshine"
                      : "text-muted-foreground"
                  }`}
                />
              ))}
            </div>
            <span className="text-sm text-muted-foreground">Your review</span>
          </div>
          {review.comment && <p className="text-sm">{review.comment}</p>}
        </CardContent>
      </Card>
    );
  }

  return <ReviewForm orderId={order._id} />;
};

export default OrderRightColumn;
