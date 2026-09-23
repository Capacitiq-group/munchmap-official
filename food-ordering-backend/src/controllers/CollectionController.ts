import { Request, Response } from "express";
import Order from "../models/order";

// Deliberately unauthenticated: possession of the correct collectionReference
// (a 10-character random code, see utils/reference.ts) is the authorization
// model here, the same way a physical ticket stub works. This lets any
// counter device scan the QR without needing to be logged in as the
// restaurant owner specifically. Both the orderId AND a matching code are
// required, so knowing one without the other is useless.

const findMatchingOrder = async (orderId: string, code: string) => {
  const order = await Order.findById(orderId).populate("restaurant");
  if (!order) return null;
  if (order.fulfillmentType !== "collection") return null;
  if (!order.collectionReference || order.collectionReference !== code) return null;
  return order;
};

/** Preview an order before confirming pickup, so a tap doesn't blindly mutate state. */
const verifyCollectionCode = async (req: Request, res: Response) => {
  try {
    const { code } = req.query as { code?: string };
    if (!code) {
      return res.status(400).json({ message: "code is required" });
    }

    const order = await findMatchingOrder(req.params.orderId, code);
    if (!order) {
      return res.status(404).json({ message: "No matching order for that code" });
    }

    res.json({
      orderReference: order.orderReference,
      restaurantName: (order.restaurant as any)?.restaurantName,
      customerName: order.deliveryDetails.name,
      cartItems: order.cartItems,
      status: order.status,
      alreadyCollected: order.status === "collected" || order.status === "completed",
    });
  } catch (error) {
    console.error("Error verifying collection code:", error);
    res.status(500).json({ message: "Unable to verify code" });
  }
};

/** Actually mark the order collected. */
const confirmCollection = async (req: Request, res: Response) => {
  try {
    const { code } = req.body as { code?: string };
    if (!code) {
      return res.status(400).json({ message: "code is required" });
    }

    const order = await findMatchingOrder(req.params.orderId, code);
    if (!order) {
      return res.status(404).json({ message: "No matching order for that code" });
    }

    if (order.status === "collected" || order.status === "completed") {
      return res.status(400).json({ message: "This order was already collected" });
    }
    if (order.status !== "readyForCollection") {
      return res.status(400).json({
        message: `Order isn't ready for collection yet (currently: ${order.status})`,
      });
    }

    order.status = "collected";
    await order.save();

    res.json({ message: "Order marked as collected", status: order.status });
  } catch (error) {
    console.error("Error confirming collection:", error);
    res.status(500).json({ message: "Unable to confirm collection" });
  }
};

export default { verifyCollectionCode, confirmCollection };
