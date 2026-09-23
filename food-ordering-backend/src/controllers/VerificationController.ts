import { Request, Response } from "express";
import cloudinary from "cloudinary";
import Restaurant from "../models/restaurant";
import * as Didit from "../services/verification/DiditClient";
import { getDiditWorkflowId } from "../config/didit";
import { validateUploadedFile, FileValidationError } from "../utils/fileSecurity";

const FRONTEND_URL = process.env.FRONTEND_URL as string;

const uploadDocument = async (file: Express.Multer.File) => {
  const buffer: Buffer = Buffer.isBuffer(file.buffer)
    ? file.buffer
    : Buffer.from(file.buffer as ArrayBuffer);

  // COA certificates and premises photos alike — verify actual content,
  // not the claimed mimetype/filename, before this reaches storage or a
  // human reviewer's browser in the admin panel.
  const validation = validateUploadedFile(buffer, ["jpeg", "png", "webp", "pdf"]);
  if (!validation.valid) {
    throw new FileValidationError(validation.reason);
  }

  const dataURI = `data:${file.mimetype};base64,${buffer.toString("base64")}`;
  const uploadResponse = await cloudinary.v2.uploader.upload(dataURI, {
    folder: "verification-documents",
    resource_type: "auto", // PDFs need this — "image" (the default) only handles image formats
  });
  return uploadResponse.secure_url || uploadResponse.url;
};

/** Kick off (or restart) Didit verification for the logged-in restaurant owner. */
const startVerification = async (req: Request, res: Response) => {
  try {
    const { traderType } = req.body as {
      traderType: "sole_trader" | "registered_business";
    };
    if (!["sole_trader", "registered_business"].includes(traderType)) {
      return res.status(400).json({ message: "traderType must be sole_trader or registered_business" });
    }

    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "Create your restaurant listing first" });
    }

    const workflowId = getDiditWorkflowId(traderType);
    if (!workflowId) {
      return res.status(500).json({
        message: `Verification isn't fully configured yet for ${traderType.replace("_", " ")}s`,
      });
    }

    const session = await Didit.createSession({
      workflowId,
      vendorData: restaurant._id.toString(),
    });

    restaurant.verification = {
      ...restaurant.verification,
      traderType,
      overallStatus: "in_progress",
      rejectionReason: undefined,
      diditSessionId: session.session_id,
      diditSessionKind: session.session_kind,
      diditStatus: "Not Started",
    };
    await restaurant.save();

    res.json({ url: session.url });
  } catch (error) {
    console.error("Error starting verification:", error);
    res.status(500).json({ message: "Unable to start verification" });
  }
};

/** Upload a Certificate of Acceptability or a premises photo for manual review. */
const uploadVerificationDocument = async (req: Request, res: Response) => {
  try {
    const { type } = req.body as { type: "certificate_of_acceptability" | "premises_photo" };
    if (!["certificate_of_acceptability", "premises_photo"].includes(type)) {
      return res.status(400).json({ message: "Invalid document type" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "Create your restaurant listing first" });
    }

    const url = await uploadDocument(req.file);

    restaurant.verification = restaurant.verification || {};
    restaurant.verification.documents = restaurant.verification.documents || [];
    restaurant.verification.documents.push({
      type,
      url,
      status: "pending",
      uploadedAt: new Date(),
    } as any);
    await restaurant.save();

    res.json(restaurant.verification.documents);
  } catch (error) {
    console.error("Error uploading verification document:", error);
    if (error instanceof FileValidationError) {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: "Unable to upload document" });
  }
};

const getMyVerificationStatus = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }
    res.json(restaurant.verification || { overallStatus: "not_started" });
  } catch (error) {
    console.error("Error fetching verification status:", error);
    res.status(500).json({ message: "Unable to fetch verification status" });
  }
};

export default {
  startVerification,
  uploadVerificationDocument,
  getMyVerificationStatus,
};
