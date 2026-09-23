import { OrderStatus } from "@/types";

type OrderStatusInfo = {
  label: string;
  value: OrderStatus;
  progressValue: number;
};

// Shared statuses across both fulfillment types, in lifecycle order.
// "readyForCollection" and "readyForDelivery" fork depending on how the
// customer chose to receive the order; the UI should pick the branch that
// matches order.fulfillmentType rather than showing both.
export const ORDER_STATUS: OrderStatusInfo[] = [
  { label: "Order Placed", value: "pending", progressValue: 0 },
  { label: "Accepted by Restaurant", value: "accepted", progressValue: 15 },
  { label: "Preparing", value: "preparing", progressValue: 35 },
  { label: "Ready for Collection", value: "readyForCollection", progressValue: 55 },
  { label: "Ready for Delivery", value: "readyForDelivery", progressValue: 55 },
  { label: "Collected", value: "collected", progressValue: 100 },
  { label: "Out for Delivery", value: "outForDelivery", progressValue: 80 },
  { label: "Delivered", value: "delivered", progressValue: 100 },
  { label: "Completed", value: "completed", progressValue: 100 },
  { label: "Cancelled", value: "cancelled", progressValue: 0 },
  { label: "Disputed", value: "disputed", progressValue: 0 },
];

/** The subset of statuses relevant to a given fulfillment type, in order. */
export const getStatusFlow = (fulfillmentType: "collection" | "delivery") => {
  const shared = ["pending", "accepted", "preparing"];
  const branch =
    fulfillmentType === "collection"
      ? ["readyForCollection", "collected", "completed"]
      : ["readyForDelivery", "outForDelivery", "delivered", "completed"];

  return ORDER_STATUS.filter((s) => [...shared, ...branch].includes(s.value));
};

/** Restaurant-facing next-action buttons for a given order. */
export const getNextStatusOptions = (
  currentStatus: OrderStatus,
  fulfillmentType: "collection" | "delivery"
): OrderStatusInfo[] => {
  const flow = getStatusFlow(fulfillmentType);
  const currentIndex = flow.findIndex((s) => s.value === currentStatus);
  if (currentIndex === -1 || currentIndex === flow.length - 1) return [];
  return [flow[currentIndex + 1]];
};
