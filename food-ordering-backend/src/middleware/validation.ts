import { body, param, query, validationResult } from "express-validator";
import { Request, Response, NextFunction } from "express";

const handleValidationErrors = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

export const validateMyUserRequest = [
  body("name").isString().notEmpty().withMessage("Name must be a string"),
  body("addressLine1")
    .isString()
    .notEmpty()
    .withMessage("AddressLine1 must be a string"),
  body("city").isString().notEmpty().withMessage("City must be a string"),
  body("country").isString().notEmpty().withMessage("Country must be a string"),
  body("phoneNumber")
    .optional({ checkFalsy: true })
    .isString()
    .isLength({ min: 7, max: 20 })
    .withMessage("Enter a valid phone number"),
  handleValidationErrors,
];

export const validateAddressRequest = [
  body("label").optional().isString().trim().isLength({ max: 40 }),
  body("addressLine1").isString().trim().notEmpty().withMessage("Address is required"),
  body("city").isString().trim().notEmpty().withMessage("City is required"),
  body("country").isString().trim().notEmpty().withMessage("Country is required"),
  body("isDefault").optional().isBoolean(),
  handleValidationErrors,
];

export const validateAddressUpdateRequest = [
  param("addressId").isMongoId(),
  body("label").optional().isString().trim().isLength({ max: 40 }),
  body("addressLine1").optional().isString().trim().notEmpty(),
  body("city").optional().isString().trim().notEmpty(),
  body("country").optional().isString().trim().notEmpty(),
  body("isDefault").optional().isBoolean(),
  handleValidationErrors,
];

export const validateChangePasswordRequest = [
  body("currentPassword").isString().notEmpty().withMessage("Current password is required"),
  body("newPassword")
    .isString()
    .isLength({ min: 6 })
    .withMessage("New password must be at least 6 characters"),
  handleValidationErrors,
];

export const validateUserNotificationPreferencesRequest = [
  body("orderUpdates").isBoolean().withMessage("orderUpdates must be true or false"),
  body("marketingEmails").isBoolean().withMessage("marketingEmails must be true or false"),
  handleValidationErrors,
];

export const validateMyRestaurantRequest = [
  body("restaurantName").notEmpty().withMessage("Restaurant name is required"),
  body("city").notEmpty().withMessage("City is required"),
  body("country").notEmpty().withMessage("Country is required"),
  body("description")
    .optional({ checkFalsy: true })
    .isString()
    .isLength({ max: 500 })
    .withMessage("Description must be 500 characters or fewer"),
  body("deliveryPrice")
    .isFloat({ min: 0 })
    .withMessage("Delivery price must be a positive number"),
  body("estimatedDeliveryTime")
    .isInt({ min: 0 })
    .withMessage("Estimated delivery time must be a postivie integar"),
  body("cuisines")
    .isArray()
    .withMessage("Cuisines must be an array")
    .not()
    .isEmpty()
    .withMessage("Cuisines array cannot be empty"),
  body("menuItems").isArray().withMessage("Menu items must be an array"),
  body("menuItems.*.name").notEmpty().withMessage("Menu item name is required"),
  body("menuItems.*.price")
    .isFloat({ min: 0 })
    .withMessage("Menu item price is required and must be a postive number"),
  handleValidationErrors,
];

export const validateCheckoutRequest = [
  body("cartItems").isArray({ min: 1 }).withMessage("Cart cannot be empty"),
  body("cartItems.*.menuItemId").isString().notEmpty(),
  body("cartItems.*.name").isString().notEmpty(),
  body("cartItems.*.quantity").isString().notEmpty(),
  body("restaurantId").isMongoId().withMessage("Invalid restaurant"),
  body("fulfillmentType")
    .optional()
    .isIn(["collection", "delivery"])
    .withMessage("fulfillmentType must be collection or delivery"),
  body("deliveryDetails.email").isEmail().withMessage("A valid email is required"),
  body("deliveryDetails.name").isString().notEmpty(),
  body("deliveryDetails.phoneNumber").optional({ checkFalsy: true }).isString().isLength({ max: 20 }),
  body("deliveryDetails.addressLine1").isString().notEmpty(),
  body("deliveryDetails.city").isString().notEmpty(),
  handleValidationErrors,
];

export const validateRefundRequest = [
  body("reason").isString().trim().isLength({ min: 1, max: 500 }).withMessage("Reason is required"),
  body("amount").optional().isInt({ min: 1 }).withMessage("Amount must be a positive integer (cents)"),
  handleValidationErrors,
];

export const validateCollectionConfirmRequest = [
  body("code").isString().trim().isLength({ min: 4, max: 32 }).withMessage("Invalid code"),
  handleValidationErrors,
];

export const validateReviewRequest = [
  body("orderId").isMongoId().withMessage("Invalid order"),
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be 1-5"),
  body("comment").optional().isString().isLength({ max: 2000 }).trim(),
  handleValidationErrors,
];

export const validateReviewReplyRequest = [
  body("text").isString().trim().isLength({ min: 1, max: 2000 }).withMessage("Reply text is required"),
  handleValidationErrors,
];

export const validateResolveAccountRequest = [
  body("accountNumber")
    .isString()
    .trim()
    .isLength({ min: 6, max: 20 })
    .matches(/^[0-9]+$/)
    .withMessage("Account number must be numeric"),
  body("bankCode").isString().trim().notEmpty().withMessage("Bank code is required"),
  handleValidationErrors,
];

export const validateUpdateBankDetailsRequest = [
  body("accountNumber")
    .isString()
    .trim()
    .isLength({ min: 6, max: 20 })
    .matches(/^[0-9]+$/)
    .withMessage("Account number must be numeric"),
  body("bankCode").isString().trim().notEmpty().withMessage("Bank code is required"),
  body("bankName").isString().trim().notEmpty().withMessage("Bank name is required"),
  handleValidationErrors,
];

export const validateSubscribeRequest = [
  body("planId").isIn(["starter", "growth", "pro"]).withMessage("Invalid plan"),
  body("email").optional().isEmail(),
  body("discountCode").optional().isString().trim().isLength({ max: 40 }),
  handleValidationErrors,
];

export const validateStartVerificationRequest = [
  body("traderType")
    .isIn(["sole_trader", "registered_business"])
    .withMessage("traderType must be sole_trader or registered_business"),
  handleValidationErrors,
];

export const validateDocumentUploadRequest = [
  body("type")
    .isIn(["certificate_of_acceptability", "premises_photo"])
    .withMessage("Invalid document type"),
  handleValidationErrors,
];

export const validateAdminDocumentReviewRequest = [
  param("restaurantId").isMongoId(),
  param("documentId").isMongoId(),
  body("status").isIn(["approved", "rejected"]).withMessage("status must be approved or rejected"),
  body("rejectionReason").optional().isString().trim().isLength({ max: 500 }),
  handleValidationErrors,
];

export const validateAdminRejectRequest = [
  param("restaurantId").isMongoId(),
  body("reason").isString().trim().isLength({ min: 1, max: 500 }).withMessage("reason is required"),
  handleValidationErrors,
];

export const validateAdminRestaurantIdParam = [param("restaurantId").isMongoId(), handleValidationErrors];

export const validateAdminReviewVisibilityRequest = [
  param("reviewId").isMongoId(),
  body("isHidden").isBoolean().withMessage("isHidden must be true or false"),
  body("reason").optional().isString().trim().isLength({ max: 500 }),
  handleValidationErrors,
];

export const validateAdminListRestaurantsQuery = [
  query("status")
    .optional()
    .isIn(["not_started", "in_progress", "pending_review", "approved", "rejected"])
    .withMessage("Invalid status filter"),
  handleValidationErrors,
];

export const validateDeliveryQuoteRequest = [
  body("restaurantId").isMongoId().withMessage("Invalid restaurant"),
  body("addressLine1").isString().trim().notEmpty(),
  body("city").isString().trim().notEmpty(),
  handleValidationErrors,
];

export const validateBusyModeRequest = [
  body("isBusy").isBoolean().withMessage("isBusy must be true or false"),
  body("durationMinutes").optional().isInt({ min: 1, max: 1440 }).withMessage("durationMinutes must be 1-1440"),
  body("message").optional().isString().trim().isLength({ max: 200 }),
  handleValidationErrors,
];

const isOptionalUrl = (value: string) =>
  !value || /^https?:\/\/.+/i.test(value);

export const validateRestaurantProfileSettingsRequest = [
  body("phoneNumber")
    .optional({ checkFalsy: true })
    .isString()
    .isLength({ min: 7, max: 20 })
    .withMessage("Enter a valid phone number"),
  body("email").optional({ checkFalsy: true }).isEmail().withMessage("Enter a valid email"),
  body("address.streetAddress").optional({ checkFalsy: true }).isString().trim().isLength({ max: 200 }),
  body("address.postalCode").optional({ checkFalsy: true }).isString().trim().isLength({ max: 20 }),
  body(["socialLinks.website", "socialLinks.instagram", "socialLinks.facebook", "socialLinks.twitter"])
    .optional({ checkFalsy: true })
    .custom(isOptionalUrl)
    .withMessage("Must be a valid URL starting with http:// or https://"),
  body("socialLinks.whatsapp")
    .optional({ checkFalsy: true })
    .isString()
    .isLength({ min: 7, max: 20 })
    .withMessage("Enter a valid WhatsApp number"),
  body("openingHours").optional().isObject(),
  handleValidationErrors,
];

export const validateRestaurantNotificationPreferencesRequest = [
  body("newOrderEmail").isBoolean().withMessage("newOrderEmail must be true or false"),
  body("reviewEmail").isBoolean().withMessage("reviewEmail must be true or false"),
  body("payoutEmail").isBoolean().withMessage("payoutEmail must be true or false"),
  handleValidationErrors,
];

export const validateDiscountCodeQuery = [
  query("code").isString().trim().isLength({ min: 1, max: 40 }),
  query("planId").isIn(["starter", "growth", "pro"]).withMessage("Invalid plan"),
  handleValidationErrors,
];

export const validateAdminListReviewsQuery = [
  query("restaurantId").optional().isMongoId(),
  query("hidden").optional().isIn(["true", "false"]),
  handleValidationErrors,
];
