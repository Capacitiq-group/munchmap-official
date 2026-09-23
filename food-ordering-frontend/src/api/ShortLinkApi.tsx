import { useQuery } from "react-query";
import { axiosInstance } from "@/lib/api-client";

type ShortLinkResponse = {
  code: string;
  url: string;
  destinationUrl: string;
  clicks: number;
};

export const useGetMyShortLink = (enabled: boolean) => {
  const getShortLinkRequest = async (): Promise<ShortLinkResponse> => {
    const res = await axiosInstance.get("/api/my/restaurant/short-link");
    return res.data;
  };

  const { data: shortLink, isLoading } = useQuery(
    "fetchMyShortLink",
    getShortLinkRequest,
    { enabled: enabled && !!localStorage.getItem("session_id") }
  );

  return { shortLink, isLoading };
};
