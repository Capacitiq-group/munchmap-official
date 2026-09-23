import express from "express";
import multer from "multer";
import MyRestaurantController from "../controllers/MyRestaurantController";
import PayoutController from "../controllers/PayoutController";
import ShortLinkController from "../controllers/ShortLinkController";
import verifyToken from "../middleware/auth";
import {
  validateMyRestaurantRequest,
  validateBusyModeRequest,
  validateRestaurantProfileSettingsRequest,
  validateRestaurantNotificationPreferencesRequest,
} from "../middleware/validation";
import { uploadLimiter } from "../middleware/rateLimiters";

const router = express.Router();

const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 5 * 1024 * 1024, //5mb
  },
  // Cheap, early rejection by claimed mimetype — NOT the authoritative
  // check (that's the byte-level validateUploadedFile() in the
  // controller, since a client can claim any mimetype it likes). This
  // just avoids buffering/uploading obviously-wrong files needlessly.
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, or WEBP images are accepted"));
    }
  },
});

// Auth first, always — no point spending multer/validation work on a
// request that's going to be rejected for lacking a valid token anyway.
router.get("/order", verifyToken, MyRestaurantController.getMyRestaurantOrders);
router.patch("/order/:orderId/status", verifyToken, MyRestaurantController.updateOrderStatus);
router.get("/balance", verifyToken, PayoutController.getMyBalance);
router.get("/payouts", verifyToken, PayoutController.getMyPayouts);
router.get("/short-link", verifyToken, ShortLinkController.getMyRestaurantShortLink);
router.patch("/busy-mode", verifyToken, validateBusyModeRequest, MyRestaurantController.updateBusyMode);
router.patch(
  "/profile-settings",
  verifyToken,
  validateRestaurantProfileSettingsRequest,
  MyRestaurantController.updateProfileSettings
);
router.patch(
  "/notification-preferences",
  verifyToken,
  validateRestaurantNotificationPreferencesRequest,
  MyRestaurantController.updateRestaurantNotificationPreferences
);
router.get("/", verifyToken, MyRestaurantController.getMyRestaurant);
router.post(
  "/",
  verifyToken,
  uploadLimiter,
  upload.single("imageFile"),
  validateMyRestaurantRequest,
  MyRestaurantController.createMyRestaurant
);
router.put(
  "/",
  verifyToken,
  uploadLimiter,
  upload.single("imageFile"),
  validateMyRestaurantRequest,
  MyRestaurantController.updateMyRestaurant
);

export default router;
