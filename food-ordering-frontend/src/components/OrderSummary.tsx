import { CartItem } from "@/pages/DetailPage";
import { FulfillmentType, Restaurant } from "@/types";
import { CardContent, CardHeader, CardTitle } from "./ui/card";
import { Separator } from "./ui/separator";
import { Trash, CreditCard, AlertCircle, Copy, Check, Truck, Package } from "lucide-react";
import { Button } from "./ui/button";
import { useState } from "react";
import { formatZAR } from "@/config/currency";
import { cn } from "@/lib/utils";

type Props = {
  restaurant: Restaurant;
  cartItems: CartItem[];
  removeFromCart: (cartItem: CartItem) => void;
  updateCartItemQuantity?: (cartItem: CartItem, newQuantity: number) => void;
  fulfillmentType: FulfillmentType;
  onFulfillmentTypeChange: (type: FulfillmentType) => void;
};

const OrderSummary = ({
  restaurant,
  cartItems,
  removeFromCart,
  updateCartItemQuantity,
  fulfillmentType,
  onFulfillmentTypeChange,
}: Props) => {
  const [isCopied, setIsCopied] = useState(false);

  const subtotalCents = cartItems.reduce(
    (total, cartItem) => total + cartItem.price * cartItem.quantity,
    0
  );
  const deliveryFeeCents =
    fulfillmentType === "delivery" ? restaurant.deliveryPrice : 0;
  const estimatedTotalCents =
    cartItems.length > 0 ? subtotalCents + deliveryFeeCents : 0;

  const copyCredentials = async () => {
    const credentials = `Card: 4084 0840 8408 4081
Expiry: any future date
CVV: 408
PIN: 0000
OTP: 123456`;

    try {
      await navigator.clipboard.writeText(credentials);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000); // Reset after 2 seconds
    } catch (err) {
      console.error("Failed to copy credentials:", err);
    }
  };

  return (
    <>
      <CardHeader>
        <CardTitle className="text-2xl font-bold tracking-tight flex justify-between">
          <span>Your Order</span>
          <span>{formatZAR(estimatedTotalCents)}</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        {/* Fulfillment type selector */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onFulfillmentTypeChange("delivery")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
              fulfillmentType === "delivery"
                ? "border-munchmap-carrot bg-munchmap-carrot text-white"
                : "border-input bg-background hover:bg-muted"
            )}
          >
            <Truck className="h-4 w-4" />
            Delivery
          </button>
          <button
            type="button"
            onClick={() => onFulfillmentTypeChange("collection")}
            className={cn(
              "flex items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm font-medium transition-colors",
              fulfillmentType === "collection"
                ? "border-munchmap-carrot bg-munchmap-carrot text-white"
                : "border-input bg-background hover:bg-muted"
            )}
          >
            <Package className="h-4 w-4" />
            Collection
          </button>
        </div>

        {cartItems.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            Your cart is empty. Add items from the menu to get started.
          </p>
        ) : (
          cartItems.map((item) => (
          <div className="flex justify-between items-center" key={item._id}>
            <span className="flex items-center gap-2">
              {/* Quantity Counter */}
              <div className="flex items-center px-1 py-0.5 bg-gray-50 rounded-md">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-lg bg-gray-100"
                  disabled={item.quantity <= 1}
                  onClick={() =>
                    updateCartItemQuantity &&
                    updateCartItemQuantity(item, item.quantity - 1)
                  }
                  aria-label="Decrease quantity"
                >
                  -
                </Button>
                <span className="mx-2 w-4 text-center select-none font-medium">
                  {item.quantity}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-lg bg-gray-100"
                  onClick={() =>
                    updateCartItemQuantity &&
                    updateCartItemQuantity(item, item.quantity + 1)
                  }
                  aria-label="Increase quantity"
                >
                  +
                </Button>
              </div>
              <span className="ml-2">{item.name}</span>
            </span>
            <span className="flex items-center gap-1">
              <Trash
                className="cursor-pointer"
                color="red"
                size={20}
                onClick={() => removeFromCart(item)}
              />
              {formatZAR(item.price * item.quantity)}
            </span>
          </div>
          ))
        )}
        <Separator />
        <div className="flex justify-between text-sm">
          <span>Subtotal</span>
          <span>{formatZAR(subtotalCents)}</span>
        </div>
        {fulfillmentType === "delivery" ? (
          <div className="flex justify-between text-sm">
            <span>Delivery (via Uber Direct or similar)</span>
            <span>{formatZAR(deliveryFeeCents)}</span>
          </div>
        ) : (
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Collection</span>
            <span>No delivery fee</span>
          </div>
        )}
        <Separator />
        <div className="flex justify-between font-semibold">
          <span>Estimated Total</span>
          <span>{formatZAR(estimatedTotalCents)}</span>
        </div>
        <p className="text-xs text-muted-foreground -mt-3">
          A small low-order fee may apply on small baskets
          {fulfillmentType === "delivery" &&
            ", plus a delivery facilitation fee,"}{" "}
          shown on the final payment screen.
        </p>
        <Separator />

        {/* Test Credentials Notice */}
        {cartItems.length > 0 && (
          <div className="border border-yellow-200 bg-yellow-50 rounded-lg p-3">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
              <div className="space-y-2">
                <p className="font-semibold text-sm text-yellow-800">
                  🧪 Test mode — use this Paystack test card at checkout:
                </p>
                <div className="relative text-xs space-y-1 bg-white/50 p-2 rounded border border-yellow-200">
                  {/* Copy Button */}
                  <button
                    onClick={copyCredentials}
                    className="absolute top-1 right-1 p-1 hover:bg-gray-100 rounded transition-colors"
                    title={isCopied ? "Copied!" : "Copy all credentials"}
                  >
                    {isCopied ? (
                      <Check className="h-3 w-3 text-green-600" />
                    ) : (
                      <Copy className="h-3 w-3 text-gray-600 hover:text-gray-800" />
                    )}
                  </button>

                  <div className="flex items-center gap-2">
                    <CreditCard className="h-3 w-3 text-yellow-600" />
                    <span className="font-medium">Card:</span>
                    <code className="bg-gray-100 px-1 rounded text-xs">
                      4084 0840 8408 4081
                    </code>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-3 w-3 text-yellow-600" />
                    <span className="font-medium">Expiry:</span>
                    <code className="bg-gray-100 px-1 rounded text-xs">
                      any future date
                    </code>
                    <span className="font-medium">CVV:</span>
                    <code className="bg-gray-100 px-1 rounded text-xs">
                      408
                    </code>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-3 w-3 text-yellow-600" />
                    <span className="font-medium">PIN:</span>
                    <code className="bg-gray-100 px-1 rounded text-xs">
                      0000
                    </code>
                    <span className="font-medium">OTP:</span>
                    <code className="bg-gray-100 px-1 rounded text-xs">
                      123456
                    </code>
                  </div>
                </div>
                <p className="text-xs text-yellow-700 mt-1">
                  You'll be redirected to Paystack's secure checkout page —
                  come back here afterwards to see order status, insights, and
                  other interactive features!
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </>
  );
};

export default OrderSummary;
