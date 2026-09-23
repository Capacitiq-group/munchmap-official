import { OrderStatus } from "@/types";
import { toast } from "sonner";
import { CheckCircle, AlertCircle, Truck, ChefHat, Package } from "lucide-react";

interface OrderStatusToastProps {
  status: OrderStatus;
  customerName: string;
  orderId: string;
}

const getStatusIcon = (status: OrderStatus) => {
  switch (status) {
    case "pending":
      return <AlertCircle className="h-4 w-4" />;
    case "accepted":
      return <CheckCircle className="h-4 w-4" />;
    case "preparing":
      return <ChefHat className="h-4 w-4" />;
    case "readyForCollection":
    case "readyForDelivery":
      return <Package className="h-4 w-4" />;
    case "collected":
    case "outForDelivery":
      return <Truck className="h-4 w-4" />;
    case "delivered":
    case "completed":
      return <CheckCircle className="h-4 w-4" />;
    default:
      return <AlertCircle className="h-4 w-4" />;
  }
};

const getStatusColor = (status: OrderStatus) => {
  switch (status) {
    case "pending":
      return "bg-gray-100 text-gray-800";
    case "accepted":
      return "bg-blue-100 text-blue-800";
    case "preparing":
      return "bg-yellow-100 text-yellow-800";
    case "readyForCollection":
    case "readyForDelivery":
    case "collected":
    case "outForDelivery":
      return "bg-munchmap-cream text-munchmap-tomato";
    case "delivered":
    case "completed":
      return "bg-green-100 text-green-800";
    case "cancelled":
    case "disputed":
      return "bg-red-100 text-red-800";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

const getStatusMessage = (status: OrderStatus) => {
  switch (status) {
    case "pending":
      return "Order placed successfully";
    case "accepted":
      return "Order accepted by the restaurant";
    case "preparing":
      return "Order is being prepared";
    case "readyForCollection":
      return "Order is ready for collection";
    case "readyForDelivery":
      return "Order is ready, courier requested";
    case "collected":
      return "Order collected";
    case "outForDelivery":
      return "Order is out for delivery";
    case "delivered":
      return "Order delivered successfully";
    case "completed":
      return "Order completed";
    case "cancelled":
      return "Order cancelled";
    case "disputed":
      return "Order disputed";
    default:
      return "Order status updated";
  }
};

export const showOrderStatusToast = ({
  status,
  customerName,
  orderId,
}: OrderStatusToastProps) => {
  toast.success(
    <div className="flex items-center gap-3">
      <div className={`p-2 rounded-full ${getStatusColor(status)}`}>
        {getStatusIcon(status)}
      </div>
      <div className="flex flex-col">
        <div className="font-medium">{getStatusMessage(status)}</div>
        <div className="text-sm text-muted-foreground">
          {customerName} • Order #{orderId.slice(-6)}
        </div>
      </div>
    </div>,
    {
      duration: 4000,
      position: "bottom-right",
      style: {
        background: "white",
        border: "1px solid #e5e7eb",
        borderRadius: "8px",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
      },
    }
  );
};

export const showOrderErrorToast = (message: string) => {
  toast.error(
    <div className="flex items-center gap-3">
      <div className="p-2 rounded-full bg-red-100 text-red-800">
        <AlertCircle className="h-4 w-4" />
      </div>
      <div className="flex flex-col">
        <div className="font-medium">Update Failed</div>
        <div className="text-sm text-muted-foreground">{message}</div>
      </div>
    </div>,
    {
      duration: 5000,
      position: "bottom-right",
      style: {
        background: "white",
        border: "1px solid #ef4444",
        borderRadius: "8px",
        boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)",
      },
    }
  );
};
