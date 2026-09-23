import express from "express";
import MyUserController from "../controllers/MyUserController";
import verifyToken from "../middleware/auth";
import {
  validateMyUserRequest,
  validateAddressRequest,
  validateAddressUpdateRequest,
  validateChangePasswordRequest,
  validateUserNotificationPreferencesRequest,
} from "../middleware/validation";
import { authLimiter } from "../middleware/rateLimiters";

const router = express.Router();

// /api/my/user
router.get("/", verifyToken, MyUserController.getCurrentUser);
router.post("/", verifyToken, MyUserController.createCurrentUser);
router.put(
  "/",
  verifyToken,
  validateMyUserRequest,
  MyUserController.updateCurrentUser
);
router.patch(
  "/notification-preferences",
  verifyToken,
  validateUserNotificationPreferencesRequest,
  MyUserController.updateNotificationPreferences
);
// Reuses the auth rate limiter — a password-change endpoint is exactly the
// kind of thing worth throttling against automated abuse.
router.patch(
  "/password",
  verifyToken,
  authLimiter,
  validateChangePasswordRequest,
  MyUserController.changePassword
);

router.post("/addresses", verifyToken, validateAddressRequest, MyUserController.addAddress);
router.patch(
  "/addresses/:addressId",
  verifyToken,
  validateAddressUpdateRequest,
  MyUserController.updateAddress
);
router.delete("/addresses/:addressId", verifyToken, MyUserController.deleteAddress);

export default router;
