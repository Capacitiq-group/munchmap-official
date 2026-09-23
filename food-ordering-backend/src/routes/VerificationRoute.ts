import express from "express";
import multer from "multer";
import verifyToken from "../middleware/auth";
import VerificationController from "../controllers/VerificationController";
import { uploadLimiter } from "../middleware/rateLimiters";
import { validateStartVerificationRequest, validateDocumentUploadRequest } from "../middleware/validation";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 8 * 1024 * 1024 }, // 8mb, COA scans can be large
  // Cheap early rejection by claimed mimetype — the authoritative check is
  // the byte-level validateUploadedFile() in VerificationController.
  fileFilter: (_req, file, cb) => {
    if (["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Only JPEG, PNG, WEBP images or PDF documents are accepted"));
    }
  },
});

router.post("/start", verifyToken, validateStartVerificationRequest, VerificationController.startVerification);
router.post(
  "/documents",
  verifyToken,
  uploadLimiter,
  upload.single("file"),
  validateDocumentUploadRequest,
  VerificationController.uploadVerificationDocument
);
router.get("/status", verifyToken, VerificationController.getMyVerificationStatus);

export default router;
