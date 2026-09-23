import { useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useVerifyCollectionCode, useConfirmCollection } from "@/api/CollectionApi";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Package } from "lucide-react";

const CollectOrderPage = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const [searchParams] = useSearchParams();
  const code = searchParams.get("code") || "";
  const { preview, isLoading, error } = useVerifyCollectionCode(orderId, code);
  const { confirmCollection, isLoading: isConfirming } = useConfirmCollection();
  const [confirmed, setConfirmed] = useState(false);

  const handleConfirm = async () => {
    if (!orderId) return;
    await confirmCollection({ orderId, code });
    setConfirmed(true);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-munchmap-cream/30 px-4 py-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-munchmap-carrot" />
            Order collection
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {isLoading && <p className="text-sm text-muted-foreground">Checking code...</p>}

          {error && !isLoading && (
            <div className="flex items-center gap-2 text-munchmap-tomato text-sm">
              <XCircle className="h-5 w-5" />
              This code doesn't match a collection order. Double-check the QR or ask the
              customer for their code.
            </div>
          )}

          {preview && !confirmed && (
            <>
              <div className="space-y-1 text-sm">
                <p>
                  <span className="text-muted-foreground">Order:</span>{" "}
                  <span className="font-mono font-medium">{preview.orderReference}</span>
                </p>
                <p>
                  <span className="text-muted-foreground">Customer:</span>{" "}
                  {preview.customerName}
                </p>
                <ul className="list-disc pl-5 pt-1">
                  {preview.cartItems.map((item, i) => (
                    <li key={i}>
                      {item.quantity}× {item.name}
                    </li>
                  ))}
                </ul>
              </div>

              {preview.alreadyCollected ? (
                <p className="text-sm text-munchmap-forest flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" /> This order was already collected.
                </p>
              ) : (
                <Button
                  onClick={handleConfirm}
                  disabled={isConfirming}
                  className="w-full bg-munchmap-carrot"
                >
                  Confirm collection
                </Button>
              )}
            </>
          )}

          {confirmed && (
            <p className="text-sm text-munchmap-forest flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" /> Order marked as collected.
            </p>
          )}

          {!code && !isLoading && (
            <p className="text-sm text-muted-foreground">
              No code found — scan the customer's QR code again, or ask them for the
              collection code shown on their order.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CollectOrderPage;
