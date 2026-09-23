import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import * as api from "@/api/admin";
import { AdminRestaurant } from "@/types";
import { Badge, Button, Card, statusTone } from "@/components/ui";
import { ArrowLeft, CheckCircle2, XCircle, FileText, Image as ImageIcon, Landmark, CreditCard, ShieldCheck } from "lucide-react";

const DOC_LABELS: Record<string, string> = {
  certificate_of_acceptability: "Certificate of Acceptability",
  premises_photo: "Premises photo",
};

const RestaurantDetailPage = () => {
  const { restaurantId } = useParams<{ restaurantId: string }>();
  const [restaurant, setRestaurant] = useState<AdminRestaurant | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionError, setActionError] = useState<string[] | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectForm, setShowRejectForm] = useState(false);

  const load = async () => {
    if (!restaurantId) return;
    setIsLoading(true);
    try {
      const data = await api.getRestaurant(restaurantId);
      setRestaurant(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restaurantId]);

  const handleDocReview = async (
    documentId: string,
    status: "approved" | "rejected"
  ) => {
    if (!restaurantId) return;
    let reason: string | undefined;
    if (status === "rejected") {
      reason = window.prompt("Reason for rejecting this document:") || undefined;
      if (!reason) return;
    }
    await api.reviewDocument(restaurantId, documentId, status, reason);
    load();
  };

  const handleApprove = async () => {
    if (!restaurantId) return;
    setActionError(null);
    const result = await api.approveRestaurant(restaurantId);
    if (!result.ok) {
      setActionError(result.problems.length ? result.problems : [result.message]);
      return;
    }
    load();
  };

  const handleReject = async () => {
    if (!restaurantId || !rejectReason.trim()) return;
    await api.rejectRestaurant(restaurantId, rejectReason.trim());
    setShowRejectForm(false);
    setRejectReason("");
    load();
  };

  if (isLoading || !restaurant) {
    return <p className="text-muted-foreground text-sm">Loading...</p>;
  }

  const v = restaurant.verification;
  const isImage = (url: string) => /\.(png|jpe?g|webp|gif)$/i.test(url);

  return (
    <div className="space-y-6 max-w-3xl">
      <Link
        to="/"
        className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1 w-fit"
      >
        <ArrowLeft className="h-4 w-4" /> Back to queue
      </Link>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{restaurant.restaurantName}</h1>
          <p className="text-sm text-muted-foreground">
            {restaurant.city} &middot; owner: {restaurant.user?.email}
          </p>
        </div>
        <Badge tone={statusTone(v.overallStatus)} className="text-sm">
          {v.overallStatus.replace("_", " ")}
        </Badge>
      </div>

      {v.overallStatus === "rejected" && v.rejectionReason && (
        <Card className="p-4 border-munchmap-tomato/40 bg-munchmap-tomato/5">
          <p className="text-sm font-medium">Rejected</p>
          <p className="text-sm text-muted-foreground">{v.rejectionReason}</p>
        </Card>
      )}

      {/* Identity verification */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-munchmap-carrot" />
          <h2 className="font-semibold">
            Identity verification &middot;{" "}
            {v.traderType === "registered_business" ? "KYB (registered business)" : "KYC (sole trader)"}
          </h2>
        </div>
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Didit status:</span>
          <Badge tone={statusTone(v.diditStatus || "")}>{v.diditStatus || "Not Started"}</Badge>
        </div>
        {v.diditDecision ? (
          <details className="text-xs">
            <summary className="cursor-pointer text-muted-foreground">
              View raw Didit decision payload
            </summary>
            <pre className="mt-2 bg-muted/50 p-3 rounded overflow-auto max-h-64">
              {JSON.stringify(v.diditDecision, null, 2)}
            </pre>
          </details>
        ) : (
          <p className="text-xs text-muted-foreground">No decision payload yet.</p>
        )}
      </Card>

      {/* Documents */}
      <Card className="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-munchmap-carrot" />
          <h2 className="font-semibold">Food safety documents</h2>
        </div>
        {!v.documents?.length ? (
          <p className="text-sm text-muted-foreground">No documents uploaded yet.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {v.documents.map((doc) => (
              <div key={doc._id} className="border rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{DOC_LABELS[doc.type] || doc.type}</p>
                  <Badge tone={statusTone(doc.status)}>{doc.status}</Badge>
                </div>
                <a href={doc.url} target="_blank" rel="noreferrer" className="block">
                  {isImage(doc.url) ? (
                    <img src={doc.url} alt={doc.type} className="rounded-md w-full h-32 object-cover" />
                  ) : (
                    <div className="flex items-center gap-2 text-sm text-munchmap-carrot">
                      <ImageIcon className="h-4 w-4" /> View document
                    </div>
                  )}
                </a>
                {doc.status === "rejected" && doc.rejectionReason && (
                  <p className="text-xs text-munchmap-tomato">{doc.rejectionReason}</p>
                )}
                {doc.status === "pending" && (
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1 text-xs py-1"
                      onClick={() => handleDocReview(doc._id, "approved")}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 text-xs py-1 text-munchmap-tomato"
                      onClick={() => handleDocReview(doc._id, "rejected")}
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Payout + payment */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Landmark className="h-5 w-5 text-munchmap-carrot" />
            <h2 className="font-semibold text-sm">Payout details</h2>
          </div>
          {restaurant.bankDetails?.subaccountCode ? (
            <div className="text-sm space-y-1">
              <p>{restaurant.bankDetails.bankName}</p>
              <p className="text-muted-foreground">{restaurant.bankDetails.accountName}</p>
              <p className="text-xs text-muted-foreground font-mono">
                {restaurant.bankDetails.subaccountCode}
              </p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Not set up yet.</p>
          )}
        </Card>
        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-munchmap-carrot" />
            <h2 className="font-semibold text-sm">Payment hold</h2>
          </div>
          <div className="text-sm space-y-1">
            <p>
              Plan: <span className="font-medium">{v.pendingPlanId || "—"}</span>
            </p>
            <p className="flex items-center gap-2">
              Status:{" "}
              <Badge tone={statusTone(v.paystackPreauthStatus || "")}>
                {v.paystackPreauthStatus || "none"}
              </Badge>
            </p>
          </div>
        </Card>
      </div>

      {/* Balance & payout history — only meaningful once live */}
      {restaurant.bankDetails?.subaccountCode && <BalanceSection restaurantId={restaurant._id} />}

      {/* Final decision */}
      {v.overallStatus === "pending_review" && (
        <Card className="p-4 space-y-3">
          <h2 className="font-semibold">Final decision</h2>
          {actionError && (
            <ul className="text-sm text-munchmap-tomato list-disc pl-5 space-y-0.5">
              {actionError.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-col sm:flex-row gap-2">
            <Button onClick={handleApprove} className="flex-1">
              <CheckCircle2 className="h-4 w-4" /> Approve
              {v.pendingPlanId && v.pendingPlanId !== "starter" ? " & capture payment" : ""}
            </Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={() => setShowRejectForm((s) => !s)}
            >
              <XCircle className="h-4 w-4" /> Reject
            </Button>
          </div>
          {showRejectForm && (
            <div className="space-y-2 pt-2 border-t">
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Reason the restaurant will see, so they know what to fix..."
                className="w-full rounded-md border px-3 py-2 text-sm"
                rows={3}
              />
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={!rejectReason.trim()}
                className="w-full"
              >
                Confirm rejection (releases payment hold)
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

export default RestaurantDetailPage;

const BalanceSection = ({ restaurantId }: { restaurantId: string }) => {
  const [balance, setBalance] = useState<api.RestaurantBalance | null>(null);
  const [payouts, setPayouts] = useState<api.PayoutRecord[]>([]);

  useEffect(() => {
    api.getRestaurantBalance(restaurantId).then(setBalance);
    api.getRestaurantPayouts(restaurantId).then(setPayouts);
  }, [restaurantId]);

  if (!balance) return null;

  const fmt = (cents: number) => `R${(cents / 100).toFixed(2)}`;

  return (
    <Card className="p-4 space-y-3">
      <h2 className="font-semibold text-sm">Balance & payouts</h2>
      <div className="grid gap-3 sm:grid-cols-3 text-sm">
        <div>
          <p className="text-muted-foreground text-xs">Total earned</p>
          <p className="font-medium">{fmt(balance.totalEarned)}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Settled</p>
          <p className="font-medium">{fmt(balance.settledAmount)}</p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Pending</p>
          <p className="font-medium">{fmt(balance.pendingAmount)}</p>
        </div>
      </div>
      {payouts.length > 0 && (
        <div className="pt-2 border-t space-y-1.5">
          {payouts.slice(0, 5).map((p) => (
            <div key={p.id} className="flex justify-between text-xs">
              <span>{new Date(p.settlement_date).toLocaleDateString()}</span>
              <span>{fmt(p.total_amount)}</span>
              <Badge tone={statusTone(p.status)}>{p.status}</Badge>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
};
