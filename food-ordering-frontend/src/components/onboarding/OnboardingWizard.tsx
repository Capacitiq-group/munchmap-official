import { useMemo, useState } from "react";
import { Restaurant } from "@/types";
import { useGetMyUser } from "@/api/MyUserApi";
import { useGetMyVerificationStatus, useStartVerification, useUploadVerificationDocument } from "@/api/VerificationApi";
import { useStartOnboardingPlan, useGetPlans, useValidateDiscountCode } from "@/api/SubscriptionApi";
import PayoutsForm from "@/components/PayoutsForm";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Circle,
  ShieldCheck,
  FileText,
  Landmark,
  CreditCard,
  Clock,
  XCircle,
  Store,
  Tag,
} from "lucide-react";
import { formatZAR } from "@/config/currency";
import { cn } from "@/lib/utils";

type WizardStep = "trader-type" | "documents" | "payout" | "plan" | "pending" | "rejected";

const STEP_ORDER: WizardStep[] = ["trader-type", "documents", "payout", "plan"];
const STEP_LABELS: Record<WizardStep, string> = {
  "trader-type": "Identity verification",
  documents: "Food safety documents",
  payout: "Payout details",
  plan: "Choose a plan",
  pending: "Pending review",
  rejected: "Action needed",
};

type Props = {
  restaurant: Restaurant;
};

const OnboardingWizard = ({ restaurant }: Props) => {
  const { verification, refetch } = useGetMyVerificationStatus(true);

  const hasCoa = verification?.documents?.some((d) => d.type === "certificate_of_acceptability");
  const hasPhoto = verification?.documents?.some((d) => d.type === "premises_photo");
  const hasPayout = !!restaurant.bankDetails?.subaccountCode;

  const currentStep: WizardStep = useMemo(() => {
    const overall = verification?.overallStatus || "not_started";
    if (overall === "rejected") return "rejected";
    if (overall === "pending_review") return "pending";
    if (!verification?.diditSessionId) return "trader-type";
    if (!hasCoa || !hasPhoto) return "documents";
    if (!hasPayout) return "payout";
    return "plan";
  }, [verification, hasCoa, hasPhoto, hasPayout]);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="text-center space-y-2">
        <Store className="h-8 w-8 text-munchmap-carrot mx-auto" />
        <h1 className="text-2xl font-bold">Get {restaurant.restaurantName} verified</h1>
        <p className="text-sm text-muted-foreground">
          A few steps before you can start taking orders. You can keep building your menu
          in the meantime — you just won't appear in search until this is done.
        </p>
      </div>

      {currentStep !== "pending" && currentStep !== "rejected" && (
        <div className="flex items-center justify-center gap-2">
          {STEP_ORDER.map((step, i) => {
            const stepIndex = STEP_ORDER.indexOf(currentStep);
            const done = i < stepIndex;
            const active = step === currentStep;
            return (
              <div key={step} className="flex items-center gap-2">
                <div
                  className={cn(
                    "h-7 w-7 rounded-full flex items-center justify-center text-xs font-medium",
                    done && "bg-munchmap-forest text-white",
                    active && !done && "bg-munchmap-carrot text-white",
                    !done && !active && "bg-muted text-muted-foreground"
                  )}
                >
                  {done ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                </div>
                {i < STEP_ORDER.length - 1 && <div className="w-6 h-px bg-border" />}
              </div>
            );
          })}
        </div>
      )}

      {currentStep === "trader-type" && (
        <TraderTypeStep onStarted={refetch} />
      )}
      {currentStep === "documents" && (
        <DocumentsStep verification={verification} hasCoa={!!hasCoa} hasPhoto={!!hasPhoto} onUploaded={refetch} />
      )}
      {currentStep === "payout" && (
        <div className="space-y-4">
          <StepHeader icon={Landmark} title={STEP_LABELS.payout} />
          <PayoutsForm restaurant={restaurant} />
        </div>
      )}
      {currentStep === "plan" && <PlanStep />}
      {currentStep === "pending" && <PendingStep verification={verification} />}
      {currentStep === "rejected" && <RejectedStep verification={verification} onRestart={refetch} />}
    </div>
  );
};

const StepHeader = ({ icon: Icon, title }: { icon: any; title: string }) => (
  <div className="flex items-center gap-2">
    <Icon className="h-5 w-5 text-munchmap-carrot" />
    <h2 className="font-semibold text-lg">{title}</h2>
  </div>
);

const TraderTypeStep = ({ onStarted }: { onStarted: () => void }) => {
  const [traderType, setTraderType] = useState<"sole_trader" | "registered_business">("sole_trader");
  const { startVerification, isLoading } = useStartVerification();

  const handleStart = async () => {
    const data = await startVerification(traderType);
    onStarted();
    window.location.href = data.url;
  };

  return (
    <Card>
      <CardHeader>
        <StepHeader icon={ShieldCheck} title={STEP_LABELS["trader-type"]} />
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Sole traders complete an ID check (KYC). Registered businesses complete a
          business verification (KYB) — company registry lookup plus a check on the
          people behind it.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(["sole_trader", "registered_business"] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setTraderType(type)}
              className={cn(
                "text-left rounded-lg border p-4 transition-colors",
                traderType === type
                  ? "border-munchmap-carrot bg-munchmap-cream/40"
                  : "border-input hover:bg-muted"
              )}
            >
              <p className="font-medium">
                {type === "sole_trader" ? "Sole trader" : "Registered business"}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {type === "sole_trader"
                  ? "Trading under your own name — ID verification"
                  : "CIPC-registered company — business verification"}
              </p>
            </button>
          ))}
        </div>
        <Button
          onClick={handleStart}
          disabled={isLoading}
          className="w-full bg-munchmap-carrot"
        >
          Start verification
        </Button>
      </CardContent>
    </Card>
  );
};

const DocumentsStep = ({
  verification,
  hasCoa,
  hasPhoto,
  onUploaded,
}: {
  verification: any;
  hasCoa: boolean;
  hasPhoto: boolean;
  onUploaded: () => void;
}) => {
  const { uploadDocument, isLoading } = useUploadVerificationDocument();

  const handleUpload = async (
    type: "certificate_of_acceptability" | "premises_photo",
    file: File | undefined
  ) => {
    if (!file) return;
    await uploadDocument({ type, file });
    onUploaded();
  };

  return (
    <Card>
      <CardHeader>
        <StepHeader icon={FileText} title={STEP_LABELS.documents} />
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="text-sm text-muted-foreground bg-muted/40 rounded-md p-3">
          Identity check status:{" "}
          <span className="font-medium">{verification?.diditStatus || "Not Started"}</span>
        </div>

        <DocUploadRow
          label="Certificate of Acceptability"
          hint="Issued by your local municipality's environmental health department"
          done={hasCoa}
          onFile={(f) => handleUpload("certificate_of_acceptability", f)}
          disabled={isLoading}
        />
        <DocUploadRow
          label="Photo of your kitchen / premises"
          hint="A clear photo of where food is prepared"
          done={hasPhoto}
          onFile={(f) => handleUpload("premises_photo", f)}
          disabled={isLoading}
        />
      </CardContent>
    </Card>
  );
};

const DocUploadRow = ({
  label,
  hint,
  done,
  onFile,
  disabled,
}: {
  label: string;
  hint: string;
  done: boolean;
  onFile: (file: File | undefined) => void;
  disabled: boolean;
}) => (
  <div className="flex items-start gap-3 border rounded-lg p-3">
    {done ? (
      <CheckCircle2 className="h-5 w-5 text-munchmap-forest mt-0.5 shrink-0" />
    ) : (
      <Circle className="h-5 w-5 text-muted-foreground mt-0.5 shrink-0" />
    )}
    <div className="flex-1 space-y-2">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      {!done && (
        <Input
          type="file"
          accept="image/*,.pdf"
          disabled={disabled}
          onChange={(e) => onFile(e.target.files?.[0])}
          className="text-xs"
        />
      )}
      {done && <Badge variant="outline">Uploaded — pending review</Badge>}
    </div>
  </div>
);

const PlanStep = () => {
  const { currentUser } = useGetMyUser();
  const { plans } = useGetPlans();
  const { startOnboardingPlan, isLoading } = useStartOnboardingPlan();
  const { validateDiscountCode, discountResult } = useValidateDiscountCode();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [discountCode, setDiscountCode] = useState("");

  const handleSelect = async (planId: string) => {
    if (!currentUser?.email) return;
    const data = await startOnboardingPlan({
      planId,
      email: currentUser.email,
      discountCode: discountResult?.valid ? discountCode.trim() : undefined,
    });
    if (data.url) {
      window.location.href = data.url;
    }
    // starter plan (data.url === null) just proceeds — polling picks up the new state
  };

  return (
    <Card>
      <CardHeader>
        <StepHeader icon={CreditCard} title={STEP_LABELS.plan} />
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Paid plans place a hold on your card — you're only actually charged once
          verification is fully approved. If we can't approve you, the hold is released
          and you're never charged.
        </p>

        <div className="flex gap-2">
          <Input
            placeholder="Discount code"
            value={discountCode}
            onChange={(e) => setDiscountCode(e.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => selectedPlan && validateDiscountCode({ code: discountCode, planId: selectedPlan })}
            disabled={!discountCode.trim() || !selectedPlan}
          >
            <Tag className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          {plans.map((plan) => (
            <button
              key={plan.id}
              type="button"
              onClick={() => setSelectedPlan(plan.id)}
              className={cn(
                "text-left rounded-lg border p-3 transition-colors",
                selectedPlan === plan.id
                  ? "border-munchmap-carrot bg-munchmap-cream/40"
                  : "border-input hover:bg-muted"
              )}
            >
              <p className="font-medium">{plan.name}</p>
              <p className="text-sm">
                {plan.priceCents === 0 ? "Free" : `${formatZAR(plan.priceCents)}/mo`}
              </p>
            </button>
          ))}
        </div>

        <Button
          onClick={() => selectedPlan && handleSelect(selectedPlan)}
          disabled={!selectedPlan || isLoading}
          className="w-full bg-munchmap-carrot"
        >
          Continue
        </Button>
      </CardContent>
    </Card>
  );
};

const PendingStep = ({ verification }: { verification: any }) => (
  <Card>
    <CardHeader>
      <StepHeader icon={Clock} title={STEP_LABELS.pending} />
    </CardHeader>
    <CardContent className="space-y-3 text-sm">
      <p className="text-muted-foreground">
        Everything's submitted. Our team is reviewing your identity verification and
        documents — this usually doesn't take long. You'll be notified the moment
        you're approved, or if we need anything else.
      </p>
      <div className="space-y-2 pt-2">
        <StatusRow label="Identity verification" value={verification?.diditStatus || "In Review"} />
        {verification?.documents?.map((d: any) => (
          <StatusRow
            key={d._id}
            label={d.type === "certificate_of_acceptability" ? "Certificate of Acceptability" : "Premises photo"}
            value={d.status}
          />
        ))}
        <StatusRow label="Payment hold" value={verification?.paystackPreauthStatus || "pending"} />
      </div>
    </CardContent>
  </Card>
);

const StatusRow = ({ label, value }: { label: string; value: string }) => (
  <div className="flex justify-between border-b pb-1.5 last:border-0">
    <span className="text-muted-foreground">{label}</span>
    <span className="font-medium capitalize">{value}</span>
  </div>
);

const RejectedStep = ({ verification, onRestart }: { verification: any; onRestart: () => void }) => (
  <Card className="border-destructive/40">
    <CardHeader>
      <div className="flex items-center gap-2">
        <XCircle className="h-5 w-5 text-destructive" />
        <h2 className="font-semibold text-lg">{STEP_LABELS.rejected}</h2>
      </div>
    </CardHeader>
    <CardContent className="space-y-4 text-sm">
      <p className="text-muted-foreground">
        {verification?.rejectionReason ||
          "Something didn't check out — please review and resubmit."}
      </p>
      <p className="text-muted-foreground">
        No payment was taken. You can fix the issue and go through verification again.
      </p>
      <Button onClick={onRestart} className="w-full bg-munchmap-carrot">
        Try again
      </Button>
    </CardContent>
  </Card>
);

export default OnboardingWizard;
