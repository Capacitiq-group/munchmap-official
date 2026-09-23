import { useState } from "react";
import {
  useCreateMyRestaurant,
  useGetMyRestaurant,
  useGetMyRestaurantOrders,
  useUpdateMyRestaurant,
} from "@/api/MyRestaurantApi";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ManageRestaurantForm from "@/forms/manage-restaurant-form/ManageRestaurantForm";
import EnhancedOrdersTab from "@/components/EnhancedOrdersTab";
import PayoutsForm from "@/components/PayoutsForm";
import BalanceSummary from "@/components/BalanceSummary";
import BillingTab from "@/components/BillingTab";
import ReviewsList from "@/components/ReviewsList";
import MarketingTab from "@/components/MarketingTab";
import RestaurantSettingsTab from "@/components/RestaurantSettingsTab";
import BusyModeToggle from "@/components/BusyModeToggle";
import OnboardingWizard from "@/components/onboarding/OnboardingWizard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, RefreshCw } from "lucide-react";
import { useQueryClient } from "react-query";

const ManageRestaurantPage = () => {
  const { createRestaurant, isLoading: isCreateLoading } =
    useCreateMyRestaurant();
  const { restaurant } = useGetMyRestaurant();
  const { updateRestaurant, isLoading: isUpdateLoading } =
    useUpdateMyRestaurant();
  const [activeTab, setActiveTab] = useState("orders");

  const {
    orders,
    isLoading: ordersLoading,
    isFetching: ordersFetching,
    refetch,
  } = useGetMyRestaurantOrders(!!restaurant);
  const queryClient = useQueryClient();

  const isEditing = !!restaurant;

  const visibleStatuses = [
    "accepted",
    "preparing",
    "readyForCollection",
    "readyForDelivery",
    "collected",
    "outForDelivery",
    "delivered",
    "completed",
  ];
  const visibleOrders = orders?.filter((order) =>
    visibleStatuses.includes(order.status)
  );
  const placedOrders = orders?.filter((order) => order.status === "pending");

  const handleRefreshOrders = () => {
    queryClient.invalidateQueries("fetchMyRestaurantOrders");
    refetch();
  };

  // No restaurant yet — create the initial listing shell before
  // verification can begin (verification needs a restaurant id to attach to).
  if (!restaurant) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Create your restaurant</h1>
        <ManageRestaurantForm onSave={createRestaurant} isLoading={isCreateLoading} />
      </div>
    );
  }

  const overallStatus = restaurant.verification?.overallStatus || "not_started";

  // Not yet submitted (or rejected) — the wizard is the only thing shown.
  // No listing-building, no orders, until verification + payout + plan are
  // all submitted for review.
  if (overallStatus !== "pending_review" && overallStatus !== "approved") {
    return <OnboardingWizard restaurant={restaurant} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-bold">Manage Restaurant</h1>
          {overallStatus === "pending_review" && (
            <Badge variant="outline" className="gap-1">
              <Clock className="h-3 w-3" /> Pending review
            </Badge>
          )}
          {overallStatus === "approved" && restaurant.verification?.isLive && (
            <Badge className="bg-munchmap-forest">Live</Badge>
          )}
        </div>
        <Button
          onClick={handleRefreshOrders}
          disabled={ordersLoading || ordersFetching}
          variant="outline"
          size="sm"
          className="self-start sm:self-auto"
        >
          <RefreshCw
            className={`h-4 w-4 mr-2 ${ordersFetching ? "animate-spin" : ""}`}
          />
          Refresh Orders
        </Button>
      </div>

      {overallStatus === "pending_review" && (
        <div className="rounded-lg border border-munchmap-carrot/40 bg-munchmap-cream/40 p-4 text-sm">
          Your verification is being reviewed — you can build out your menu and listing
          in the meantime. You'll go live in search automatically once approved, and
          your card will only be charged then.
        </div>
      )}

      {overallStatus === "approved" && restaurant.verification?.isLive && (
        <BusyModeToggle restaurant={restaurant} />
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="w-full overflow-x-auto flex justify-start sm:inline-flex sm:w-auto">
          <TabsTrigger value="orders" className="whitespace-nowrap">
            Orders
          </TabsTrigger>
          <TabsTrigger value="placed-orders" className="whitespace-nowrap">
            Orders Placed but Not Paid
          </TabsTrigger>
          <TabsTrigger value="manage-restaurant" className="whitespace-nowrap">
            Manage Restaurant
          </TabsTrigger>
          <TabsTrigger value="payouts" className="whitespace-nowrap">
            Payouts
          </TabsTrigger>
          <TabsTrigger value="billing" className="whitespace-nowrap">
            Billing
          </TabsTrigger>
          <TabsTrigger value="reviews" className="whitespace-nowrap">
            Reviews
          </TabsTrigger>
          <TabsTrigger value="marketing" className="whitespace-nowrap">
            Growth
          </TabsTrigger>
          <TabsTrigger value="settings" className="whitespace-nowrap">
            Settings
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="orders"
          className="space-y-5 bg-gray-50 p-4 sm:p-10 rounded-lg"
        >
          {ordersLoading ? (
            <div className="text-center py-8">
              <div className="text-lg font-medium">Loading orders...</div>
            </div>
          ) : (
            <EnhancedOrdersTab
              orders={visibleOrders || []}
              showStatusSelector={true}
            />
          )}
        </TabsContent>
        <TabsContent
          value="placed-orders"
          className="space-y-5 bg-gray-50 p-4 sm:p-10 rounded-lg"
        >
          {ordersLoading ? (
            <div className="text-center py-8">
              <div className="text-lg font-medium">Loading orders...</div>
            </div>
          ) : (
            <EnhancedOrdersTab
              orders={placedOrders || []}
              showStatusSelector={false}
            />
          )}
        </TabsContent>
        <TabsContent value="manage-restaurant">
          <ManageRestaurantForm
            restaurant={restaurant}
            onSave={isEditing ? updateRestaurant : createRestaurant}
            isLoading={isCreateLoading || isUpdateLoading}
          />
        </TabsContent>
        <TabsContent value="payouts" className="space-y-5">
          <PayoutsForm restaurant={restaurant} />
          <BalanceSummary />
        </TabsContent>
        <TabsContent value="billing" className="space-y-5">
          <BillingTab restaurant={restaurant} />
        </TabsContent>
        <TabsContent value="reviews" className="space-y-5">
          <ReviewsList restaurantId={restaurant._id} canReply />
        </TabsContent>
        <TabsContent value="marketing" className="space-y-5">
          <MarketingTab restaurant={restaurant} />
        </TabsContent>
        <TabsContent value="settings" className="space-y-5">
          <RestaurantSettingsTab restaurant={restaurant} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default ManageRestaurantPage;
