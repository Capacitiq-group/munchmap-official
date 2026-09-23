import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import DeliveryService from "../services/delivery/DeliveryService";
import { DeliveryProviderName } from "../models/delivery";

/**
 * Quote a delivery fee/ETA for a restaurant + customer address before the
 * customer commits to "delivery" at checkout. Public (no auth) so it can
 * run as the customer types their address, same as any storefront.
 */
const getDeliveryQuote = async (req: Request, res: Response) => {
  try {
    const { restaurantId, addressLine1, city } = req.body;

    if (!restaurantId || !addressLine1 || !city) {
      return res.status(400).json({
        message: "restaurantId, addressLine1 and city are required",
      });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const quote = await DeliveryService.quoteDelivery({
      pickup: {
        name: restaurant.restaurantName,
        addressLine1: restaurant.address?.streetAddress || restaurant.city,
        city: restaurant.city,
      },
      dropoff: { name: "Customer", addressLine1, city },
    });

    res.json(quote);
  } catch (error) {
    console.error("Error getting delivery quote:", error);
    res.status(500).json({ message: "Unable to get a delivery quote" });
  }
};

/**
 * Inbound webhook receiver, mounted per-provider at
 * /api/delivery/webhook/:provider (e.g. .../webhook/uber_direct).
 * Must be mounted with a raw body parser upstream so signature
 * verification runs against the exact bytes Uber signed.
 */
const receiveProviderWebhook = async (req: Request, res: Response) => {
  const providerName = req.params.provider as DeliveryProviderName;

  try {
    await DeliveryService.handleProviderWebhook(providerName, req);
    res.status(200).send();
  } catch (error: any) {
    console.error(`Error handling ${providerName} webhook:`, error);
    res.status(error.statusCode || 500).json({
      message: error.message || "Unable to process webhook",
    });
  }
};

export default { getDeliveryQuote, receiveProviderWebhook };
