import { RestaurantVerification, TraderType } from "@/types";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { toast } from "sonner";
import { axiosInstance } from "@/lib/api-client";

export const useGetMyVerificationStatus = (enabled: boolean) => {
  const getStatusRequest = async (): Promise<RestaurantVerification> => {
    const res = await axiosInstance.get("/api/verification/status");
    return res.data;
  };

  const { data: verification, isLoading, refetch } = useQuery(
    "fetchVerificationStatus",
    getStatusRequest,
    { enabled: !!localStorage.getItem("session_id") && enabled, refetchInterval: 10000 }
  );

  return { verification, isLoading, refetch };
};

export const useStartVerification = () => {
  const startRequest = async (traderType: TraderType) => {
    const res = await axiosInstance.post("/api/verification/start", { traderType });
    return res.data as { url: string };
  };

  const { mutateAsync: startVerification, isLoading, error, reset } = useMutation(startRequest);

  if (error) {
    toast.error("Unable to start verification");
    reset();
  }

  return { startVerification, isLoading };
};

export const useUploadVerificationDocument = () => {
  const queryClient = useQueryClient();

  const uploadRequest = async (params: {
    type: "certificate_of_acceptability" | "premises_photo";
    file: File;
  }) => {
    const formData = new FormData();
    formData.append("type", params.type);
    formData.append("file", params.file);
    const res = await axiosInstance.post("/api/verification/documents", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data;
  };

  const {
    mutateAsync: uploadDocument,
    isLoading,
    error,
    reset,
  } = useMutation(uploadRequest, {
    onSuccess: () => queryClient.invalidateQueries("fetchVerificationStatus"),
  });

  if (error) {
    toast.error("Unable to upload document");
    reset();
  }

  return { uploadDocument, isLoading };
};
