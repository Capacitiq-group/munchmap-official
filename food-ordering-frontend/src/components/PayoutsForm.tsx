import { useEffect, useState } from "react";
import { Restaurant } from "@/types";
import { useListBanks, useResolveAccount, useUpdateBankDetails } from "@/api/BankApi";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "./ui/card";
import { CheckCircle, Landmark } from "lucide-react";
import LoadingButton from "./LoadingButton";

type Props = {
  restaurant?: Restaurant;
};

const PayoutsForm = ({ restaurant }: Props) => {
  const { banks, isLoading: banksLoading } = useListBanks();
  const { resolveAccount, resolvedAccount, isLoading: isResolving, resetResolvedAccount } =
    useResolveAccount();
  const { updateBankDetails, isLoading: isSaving } = useUpdateBankDetails();

  const [bankCode, setBankCode] = useState(restaurant?.bankDetails?.bankCode || "");
  const [accountNumber, setAccountNumber] = useState(
    restaurant?.bankDetails?.accountNumber || ""
  );

  useEffect(() => {
    resetResolvedAccount();
  }, [bankCode, accountNumber, resetResolvedAccount]);

  const selectedBank = banks.find((b) => b.code === bankCode);

  const handleVerify = () => {
    if (!bankCode || accountNumber.length < 6) return;
    resolveAccount({ accountNumber, bankCode });
  };

  const handleSave = async () => {
    if (!selectedBank || !resolvedAccount) return;
    await updateBankDetails({
      bankName: selectedBank.name,
      bankCode,
      accountNumber,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Landmark className="h-5 w-5" />
          Payout details
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Orders pay out to this account automatically via Paystack. Munchmap's
          commission is deducted before settlement — you never see a separate
          invoice for it.
        </p>

        {restaurant?.bankDetails?.subaccountCode && (
          <div className="flex items-center gap-2 text-sm text-munchmap-forest bg-munchmap-cream/40 p-3 rounded-md">
            <CheckCircle className="h-4 w-4 shrink-0" />
            <span>
              Payouts active — {restaurant.bankDetails.bankName} ·{" "}
              {restaurant.bankDetails.accountName}
            </span>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Bank</Label>
            <Select value={bankCode} onValueChange={setBankCode} disabled={banksLoading}>
              <SelectTrigger>
                <SelectValue placeholder={banksLoading ? "Loading banks..." : "Select bank"} />
              </SelectTrigger>
              <SelectContent>
                {banks.map((bank) => (
                  <SelectItem key={bank.code} value={bank.code}>
                    {bank.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Account number</Label>
            <Input
              inputMode="numeric"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ""))}
              placeholder="e.g. 1234567890"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <Button
            type="button"
            variant="outline"
            onClick={handleVerify}
            disabled={!bankCode || accountNumber.length < 6 || isResolving}
            className="w-full sm:w-auto"
          >
            {isResolving ? "Verifying..." : "Verify account"}
          </Button>
          {resolvedAccount && (
            <span className="text-sm font-medium text-munchmap-forest">
              {resolvedAccount.account_name}
            </span>
          )}
        </div>

        {isSaving ? (
          <LoadingButton />
        ) : (
          <Button
            type="button"
            onClick={handleSave}
            disabled={!resolvedAccount}
            className="w-full sm:w-auto bg-munchmap-carrot"
          >
            Save payout details
          </Button>
        )}
      </CardContent>
    </Card>
  );
};

export default PayoutsForm;
