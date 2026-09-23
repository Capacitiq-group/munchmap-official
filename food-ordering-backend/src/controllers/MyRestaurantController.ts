import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import cloudinary from "cloudinary";
import mongoose from "mongoose";
import Order, { ORDER_STATUSES } from "../models/order";
import DeliveryService from "../services/delivery/DeliveryService";
import { validateUploadedFile, FileValidationError } from "../utils/fileSecurity";
import { isRestaurantCurrentlyBusy } from "../utils/busyMode";
import { slugify } from "../utils/slug";

const getMyRestaurant = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    // Return null when no restaurant (allows frontend to show create form)
    if (!restaurant) {
      return res.json(null);
    }
    res.json({ ...restaurant.toObject(), isBusy: isRestaurantCurrentlyBusy(restaurant.busyMode) });
  } catch (error) {
    console.log("error", error);
    res.status(500).json({ message: "Error fetching restaurant" });
  }
};

const createMyRestaurant = async (req: Request, res: Response) => {
  try {
    const existingRestaurant = await Restaurant.findOne({ user: req.userId });

    if (existingRestaurant) {
      return res
        .status(409)
        .json({ message: "User restaurant already exists" });
    }

    const imageUrl = await uploadImage(req.file as Express.Multer.File);

    // Convert deliveryPrice and menuItems.price to integer pence/cents
    const deliveryPrice = req.body.deliveryPrice
      ? Math.round(parseFloat(req.body.deliveryPrice) * 100)
      : 0;
    const menuItems = Array.isArray(req.body.menuItems)
      ? req.body.menuItems.map((item: any) => ({
          ...item,
          price: item.price ? Math.round(parseFloat(item.price) * 100) : 0,
        }))
      : [];

    const restaurant = new Restaurant({
      ...req.body,
      deliveryPrice,
      menuItems,
    });
    restaurant.imageUrl = imageUrl;
    restaurant.user = new mongoose.Types.ObjectId(req.userId);
    restaurant.lastUpdated = new Date();

    // Generated once, never changed afterward — stable URLs are an SEO
    // best practice, and this is what sitemap entries and the SEO
    // assistant's "clean URL" check use.
    let baseSlug = slugify(`${req.body.restaurantName} ${req.body.city}`) || "restaurant";
    let slug = baseSlug;
    let suffix = 1;
    while (await Restaurant.findOne({ slug })) {
      slug = `${baseSlug}-${++suffix}`;
    }
    restaurant.slug = slug;

    await restaurant.save();

    res.status(201).send(restaurant);
  } catch (error) {
    console.log(error);
    if (error instanceof FileValidationError) {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Something went wrong" });
  }
};

const updateMyRestaurant = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({
      user: req.userId,
    });

    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    // Convert deliveryPrice and menuItems.price to integer pence/cents
    restaurant.restaurantName = req.body.restaurantName;
    restaurant.city = req.body.city;
    restaurant.country = req.body.country;
    restaurant.description = req.body.description;
    restaurant.deliveryPrice = req.body.deliveryPrice
      ? Math.round(parseFloat(req.body.deliveryPrice) * 100)
      : 0;
    restaurant.estimatedDeliveryTime = req.body.estimatedDeliveryTime;
    restaurant.cuisines = req.body.cuisines;
    restaurant.menuItems = Array.isArray(req.body.menuItems)
      ? req.body.menuItems.map((item: any) => ({
          ...item,
          price: item.price ? Math.round(parseFloat(item.price) * 100) : 0,
        }))
      : [];
    restaurant.lastUpdated = new Date();

    if (req.file) {
      const imageUrl = await uploadImage(req.file as Express.Multer.File);
      restaurant.imageUrl = imageUrl;
    }

    await restaurant.save();
    res.status(200).send(restaurant);
  } catch (error) {
    console.log("error", error);
    if (error instanceof FileValidationError) {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Something went wrong" });
  }
};

const getMyRestaurantOrders = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.json([]);
    }

    // Return all orders for this restaurant, including 'placed' (unpaid) orders
    const orders = await Order.find({
      restaurant: restaurant._id,
    })
      .populate("restaurant")
      .populate("user")
      .populate("delivery")
      .sort({ createdAt: -1 });

    res.json(orders);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "something went wrong" });
  }
};

const updateOrderStatus = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;

    // Validate that orderId is a valid MongoDB ObjectId
    if (!orderId || !mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({
        message: "Invalid order ID format",
      });
    }

    if (!ORDER_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Must be one of: ${ORDER_STATUSES.join(", ")}`,
      });
    }

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: "order not found" });
    }

    const restaurant = await Restaurant.findById(order.restaurant);

    if (restaurant?.user?._id.toString() !== req.userId) {
      return res.status(401).send();
    }

    order.status = status;

    if (status === "cancelled") {
      order.cancellation = {
        cancelled: true,
        reason: req.body.reason || "Cancelled by restaurant",
        cancelledAt: new Date(),
      };
      // Release the courier if one was already dispatched.
      await DeliveryService.cancelDeliveryForOrder(
        order._id.toString(),
        order.cancellation.reason as string
      );
    }

    // Defensive retry: if this is a delivery order being marked ready for
    // delivery and no courier has been requested yet (e.g. the automatic
    // dispatch at payment time failed), request one now rather than
    // leaving the order stranded.
    if (status === "readyForDelivery" && order.fulfillmentType === "delivery" && !order.delivery) {
      try {
        await DeliveryService.createDeliveryForOrder(order._id.toString());
      } catch (deliveryError) {
        console.error(`Failed to dispatch courier for order ${orderId}:`, deliveryError);
      }
    }

    await order.save();

    res.status(200).json(order);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "unable to update order status" });
  }
};

const updateBusyMode = async (req: Request, res: Response) => {
  try {
    const { isBusy, durationMinutes, message } = req.body as {
      isBusy: boolean;
      durationMinutes?: number;
      message?: string;
    };

    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    restaurant.busyMode = isBusy
      ? {
          isBusy: true,
          busyUntil: durationMinutes
            ? new Date(Date.now() + durationMinutes * 60 * 1000)
            : undefined,
          message,
        }
      : { isBusy: false, busyUntil: undefined, message: undefined };

    await restaurant.save();
    res.json(restaurant.busyMode);
  } catch (error) {
    console.error("Error updating busy mode:", error);
    res.status(500).json({ message: "Unable to update busy mode" });
  }
};

/**
 * Contact details, address, social links, and opening hours — kept as its
 * own endpoint/form rather than folded into createMyRestaurant/
 * updateMyRestaurant so this simple JSON PATCH doesn't have to go through
 * that handler's multipart/image-upload plumbing.
 */
const updateProfileSettings = async (req: Request, res: Response) => {
  try {
    const { phoneNumber, email, address, socialLinks, openingHours } = req.body;

    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    if (phoneNumber !== undefined) restaurant.phoneNumber = phoneNumber;
    if (email !== undefined) restaurant.email = email;
    if (address) {
      restaurant.address = {
        streetAddress: address.streetAddress,
        postalCode: address.postalCode,
      };
    }
    if (socialLinks) {
      restaurant.socialLinks = {
        website: socialLinks.website,
        instagram: socialLinks.instagram,
        facebook: socialLinks.facebook,
        twitter: socialLinks.twitter,
        whatsapp: socialLinks.whatsapp,
      };
    }
    if (openingHours) {
      restaurant.openingHours = { ...restaurant.openingHours, ...openingHours };
    }

    await restaurant.save();
    res.json(restaurant);
  } catch (error) {
    console.error("Error updating restaurant profile settings:", error);
    res.status(500).json({ message: "Unable to update profile settings" });
  }
};

const updateRestaurantNotificationPreferences = async (req: Request, res: Response) => {
  try {
    const { newOrderEmail, reviewEmail, payoutEmail } = req.body as {
      newOrderEmail: boolean;
      reviewEmail: boolean;
      payoutEmail: boolean;
    };

    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    restaurant.notificationPreferences = { newOrderEmail, reviewEmail, payoutEmail };
    await restaurant.save();

    res.json(restaurant.notificationPreferences);
  } catch (error) {
    console.error("Error updating restaurant notification preferences:", error);
    res.status(500).json({ message: "Unable to update notification preferences" });
  }
};

const uploadImage = async (file: Express.Multer.File) => {
  // Ensure image.buffer is a Buffer or Uint8Array for Buffer.from
  const buffer: Buffer = Buffer.isBuffer(file.buffer)
    ? file.buffer
    : Buffer.from(file.buffer as ArrayBuffer);

  // Never trust the client-supplied filename/mimetype — verify the actual
  // bytes are one of the image formats we accept before this goes anywhere
  // near Cloudinary or gets served back to other users.
  const validation = validateUploadedFile(buffer, ["jpeg", "png", "webp"]);
  if (!validation.valid) {
    throw new FileValidationError(validation.reason);
  }

  const base64Image = buffer.toString("base64");
  const dataURI = `data:${file.mimetype};base64,${base64Image}`;

  const uploadResponse = await cloudinary.v2.uploader.upload(dataURI);
  return uploadResponse.url;
};

export default {
  updateOrderStatus,
  getMyRestaurantOrders,
  getMyRestaurant,
  createMyRestaurant,
  updateMyRestaurant,
  updateBusyMode,
  updateProfileSettings,
  updateRestaurantNotificationPreferences,
};
