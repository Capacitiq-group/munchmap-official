import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import * as Didit from "../services/verification/DiditClient";

/**
 * Didit's signature scheme re-serializes a canonicalized version of the
 * JSON body rather than hashing raw bytes, so unlike the Paystack/Uber
 * webhooks this route can sit behind the normal express.json() parser —
 * no raw-body mounting needed.
 */
const receiveWebhook = async (req: Request, res: Response) => {
  const signature = req.headers["x-signature-v2"] as string | undefined;

  if (!Didit.verifyWebhookSignature(req.body, signature)) {
    return res.status(401).json({ message: "Invalid webhook signature" });
  }

  const { webhook_type, data } = req.body as {
    webhook_type: string;
    data: {
      session_id: string;
      vendor_data?: string;
      status: string;
      decision?: unknown;
    };
  };

  try {
    if (webhook_type === "status.updated" && data?.vendor_data) {
      // vendor_data is the restaurant._id we passed when creating the session.
      const restaurant = await Restaurant.findById(data.vendor_data);
      if (restaurant?.verification?.diditSessionId === data.session_id) {
        restaurant.verification.diditStatus = data.status;
        if (data.decision) {
          restaurant.verification.diditDecision = data.decision;
        }
        await restaurant.save();
      }
    }
  } catch (error) {
    console.error("Error processing Didit webhook:", error);
  }

  res.status(200).send();
};

export default { receiveWebhook };
