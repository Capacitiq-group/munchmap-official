import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import * as Paystack from "../services/payments/PaystackClient";
import { getPlan } from "../config/subscriptionPlans";

/** List restaurants by verification status, newest submissions first. */
const listRestaurants = async (req: Request, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    const query: any = {};
    if (status) {
      query["verification.overallStatus"] = status;
    }

    const restaurants = await Restaurant.find(query)
      .populate("user")
      .sort({ "verification.submittedAt": -1, lastUpdated: -1 })
      .select("restaurantName city verification subscription user lastUpdated");

    res.json(restaurants);
  } catch (error) {
    console.error("Error listing restaurants for admin:", error);
    res.status(500).json({ message: "Unable to list restaurants" });
  }
};

const getRestaurantDetail = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findById(req.params.restaurantId).populate("user");
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }
    res.json(restaurant);
  } catch (error) {
    console.error("Error fetching restaurant for admin:", error);
    res.status(500).json({ message: "Unable to fetch restaurant" });
  }
};

/** Approve or reject a single uploaded document (COA cert or premises photo). */
const reviewDocument = async (req: Request, res: Response) => {
  try {
    const { restaurantId, documentId } = req.params;
    const { status, rejectionReason } = req.body as {
      status: "approved" | "rejected";
      rejectionReason?: string;
    };

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "status must be approved or rejected" });
    }
    if (status === "rejected" && !rejectionReason) {
      return res.status(400).json({ message: "rejectionReason is required when rejecting" });
    }

    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    const doc = restaurant.verification?.documents?.id(documentId);
    if (!doc) {
      return res.status(404).json({ message: "document not found" });
    }

    doc.status = status;
    doc.rejectionReason = status === "rejected" ? rejectionReason : undefined;
    doc.reviewedAt = new Date();
    doc.reviewedBy = req.userId as any;

    await restaurant.save();
    res.json(restaurant.verification.documents);
  } catch (error) {
    console.error("Error reviewing document:", error);
    res.status(500).json({ message: "Unable to review document" });
  }
};

/**
 * Final approval. Requires: Didit status "Approved", every uploaded
 * document "approved", and a preauthorized (not yet captured) payment on
 * file. Captures the hold, which is what actually charges the restaurant
 * and — via the preauthorization.capture.success webhook — sets
 * verification.isLive = true.
 */
const approveRestaurant = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findById(req.params.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    const v = restaurant.verification;
    const problems: string[] = [];
    if (v?.diditStatus !== "Approved") problems.push("Didit KYC/KYB is not Approved");
    if (!v?.documents?.length) problems.push("No verification documents uploaded");
    if (v?.documents?.some((d) => d.status !== "approved")) {
      problems.push("Not every document has been approved");
    }
    if (v?.paystackPreauthStatus !== "authorized") {
      problems.push("No authorized payment hold on file");
    }

    if (problems.length > 0) {
      return res.status(400).json({ message: "Cannot approve yet", problems });
    }

    const plan = getPlan(v!.pendingPlanId || "starter");
    if (plan && plan.priceCents > 0) {
      await Paystack.capturePreauthorization({
        reference: v!.paystackPreauthReference as string,
        amountKobo: plan.priceCents,
        currency: "ZAR",
      });
      // isLive flips to true via the preauthorization.capture.success
      // webhook once Paystack confirms the capture — not here, so a
      // flaky capture never leaves us thinking a restaurant is live
      // when it wasn't actually charged.
      return res.json({ message: "Approved — capturing payment, restaurant will go live once confirmed" });
    }

    // Free Starter plan: nothing to capture, approve immediately.
    restaurant.verification.overallStatus = "approved";
    restaurant.verification.isLive = true;
    restaurant.subscription = { ...restaurant.subscription, planId: "starter", status: "active" };
    await restaurant.save();
    res.json({ message: "Approved" });
  } catch (error) {
    console.error("Error approving restaurant:", error);
    res.status(500).json({ message: "Unable to approve restaurant" });
  }
};

/** Reject the whole application, releasing any payment hold and giving a reason to fix. */
const rejectRestaurant = async (req: Request, res: Response) => {
  try {
    const { reason } = req.body as { reason: string };
    if (!reason) {
      return res.status(400).json({ message: "reason is required" });
    }

    const restaurant = await Restaurant.findById(req.params.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    if (restaurant.verification?.paystackPreauthStatus === "authorized") {
      await Paystack.releasePreauthorization(
        restaurant.verification.paystackPreauthReference as string
      );
    }

    restaurant.verification.overallStatus = "rejected";
    restaurant.verification.rejectionReason = reason;
    restaurant.verification.isLive = false;
    await restaurant.save();

    res.json({ message: "Rejected" });
  } catch (error) {
    console.error("Error rejecting restaurant:", error);
    res.status(500).json({ message: "Unable to reject restaurant" });
  }
};

export default {
  listRestaurants,
  getRestaurantDetail,
  reviewDocument,
  approveRestaurant,
  rejectRestaurant,
};
