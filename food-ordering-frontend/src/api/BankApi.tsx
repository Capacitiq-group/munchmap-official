import { BankDetails } from "@/types";
import { useMutation, useQuery } from "react-query";
import { toast } from "sonner";
import { axiosInstance } from "@/lib/api-client";

export type Bank = { name: string; code: string; slug: string };

export const useListBanks = () => {
  const listBanksRequest = async (): Promise<Bank[]> => {
    const res = await axiosInstance.get("/api/banks");
    return res.data;
  };

  const { data: banks, isLoading } = useQuery("fetchBanks", listBanksRequest);

  return { banks: banks ?? [], isLoading };
};

type ResolveAccountRequest = { accountNumber: string; bankCode: string };

export const useResolveAccount = () => {
  const resolveAccountRequest = async (
    req: ResolveAccountRequest
  ): Promise<{ account_number: string; account_name: string }> => {
    const res = await axiosInstance.post("/api/banks/resolve", req);
    return res.data;
  };

  const {
    mutateAsync: resolveAccount,
    isLoading,
    data: resolvedAccount,
    reset: resetResolvedAccount,
  } = useMutation(resolveAccountRequest);

  return { resolveAccount, resolvedAccount, isLoading, resetResolvedAccount };
};

type UpdateBankDetailsRequest = {
  bankName: string;
  bankCode: string;
  accountNumber: string;
};

export const useUpdateBankDetails = () => {
  const updateBankDetailsRequest = async (
    req: UpdateBankDetailsRequest
  ): Promise<BankDetails> => {
    const res = await axiosInstance.put("/api/banks/my-restaurant", req);
    return res.data;
  };

  const {
    mutateAsync: updateBankDetails,
    isLoading,
    isSuccess,
    error,
    reset,
  } = useMutation(updateBankDetailsRequest);

  if (isSuccess) {
    toast.success("Payout details saved");
    reset();
  }
  if (error) {
    toast.error("Unable to save payout details — double check the account number");
    reset();
  }

  return { updateBankDetails, isLoading };
};
