import { NotificationPreferences, SavedAddress, User } from "@/types";
import { useMutation, useQuery, useQueryClient } from "react-query";
import { toast } from "sonner";
import { axiosInstance } from "@/lib/api-client";

export const useGetMyUser = () => {
  const getMyUserRequest = async (): Promise<User> => {
    const res = await axiosInstance.get("/api/my/user");
    return res.data;
  };

  const { data: currentUser, isLoading, error } = useQuery(
    "fetchCurrentUser",
    getMyUserRequest,
    { enabled: !!localStorage.getItem("session_id") }
  );

  if (error) {
    toast.error("Failed to fetch user");
  }

  return { currentUser, isLoading };
};

type UpdateMyUserRequest = {
  name: string;
  addressLine1: string;
  city: string;
  country: string;
  phoneNumber?: string;
};

export const useUpdateMyUser = () => {
  const queryClient = useQueryClient();

  const updateMyUserRequest = async (formData: UpdateMyUserRequest) => {
    const res = await axiosInstance.put("/api/my/user", formData);
    return res.data;
  };

  const { mutateAsync: updateUser, isLoading, isSuccess, error, reset } = useMutation(
    updateMyUserRequest,
    { onSuccess: () => queryClient.invalidateQueries("fetchCurrentUser") }
  );

  if (isSuccess) toast.success("User profile updated!");
  if (error) {
    toast.error((error as Error).toString());
    reset();
  }

  return { updateUser, isLoading };
};

export const useUpdateNotificationPreferences = () => {
  const queryClient = useQueryClient();

  const updateRequest = async (prefs: NotificationPreferences) => {
    const res = await axiosInstance.patch("/api/my/user/notification-preferences", prefs);
    return res.data;
  };

  const { mutateAsync: updatePreferences, isLoading, error, reset } = useMutation(
    updateRequest,
    {
      onSuccess: () => {
        toast.success("Notification preferences saved");
        queryClient.invalidateQueries("fetchCurrentUser");
      },
    }
  );

  if (error) {
    toast.error("Unable to save preferences");
    reset();
  }

  return { updatePreferences, isLoading };
};

type ChangePasswordRequest = { currentPassword: string; newPassword: string };

export const useChangePassword = () => {
  const changePasswordRequest = async (req: ChangePasswordRequest) => {
    const res = await axiosInstance.patch("/api/my/user/password", req);
    return res.data;
  };

  const { mutateAsync: changePassword, isLoading, error, reset } = useMutation(
    changePasswordRequest,
    { onSuccess: () => toast.success("Password updated") }
  );

  if (error) {
    toast.error((error as any).response?.data?.message || "Unable to change password");
    reset();
  }

  return { changePassword, isLoading };
};

// ---- Saved addresses ----

type AddressInput = {
  label?: string;
  addressLine1: string;
  city: string;
  country: string;
  isDefault?: boolean;
};

export const useAddAddress = () => {
  const queryClient = useQueryClient();

  const addAddressRequest = async (address: AddressInput): Promise<SavedAddress[]> => {
    const res = await axiosInstance.post("/api/my/user/addresses", address);
    return res.data;
  };

  const { mutateAsync: addAddress, isLoading, error, reset } = useMutation(addAddressRequest, {
    onSuccess: () => {
      toast.success("Address saved");
      queryClient.invalidateQueries("fetchCurrentUser");
    },
  });

  if (error) {
    toast.error("Unable to save address");
    reset();
  }

  return { addAddress, isLoading };
};

export const useUpdateAddress = () => {
  const queryClient = useQueryClient();

  const updateAddressRequest = async ({
    addressId,
    ...address
  }: AddressInput & { addressId: string }): Promise<SavedAddress[]> => {
    const res = await axiosInstance.patch(`/api/my/user/addresses/${addressId}`, address);
    return res.data;
  };

  const { mutateAsync: updateAddress, isLoading, error, reset } = useMutation(
    updateAddressRequest,
    {
      onSuccess: () => {
        toast.success("Address updated");
        queryClient.invalidateQueries("fetchCurrentUser");
      },
    }
  );

  if (error) {
    toast.error("Unable to update address");
    reset();
  }

  return { updateAddress, isLoading };
};

export const useDeleteAddress = () => {
  const queryClient = useQueryClient();

  const deleteAddressRequest = async (addressId: string): Promise<SavedAddress[]> => {
    const res = await axiosInstance.delete(`/api/my/user/addresses/${addressId}`);
    return res.data;
  };

  const { mutateAsync: deleteAddress, isLoading, error, reset } = useMutation(
    deleteAddressRequest,
    {
      onSuccess: () => {
        toast.success("Address removed");
        queryClient.invalidateQueries("fetchCurrentUser");
      },
    }
  );

  if (error) {
    toast.error("Unable to remove address");
    reset();
  }

  return { deleteAddress, isLoading };
};
