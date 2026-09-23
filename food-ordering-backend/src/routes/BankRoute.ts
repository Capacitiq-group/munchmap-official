import express from "express";
import verifyToken from "../middleware/auth";
import BankController from "../controllers/BankController";
import { validateResolveAccountRequest, validateUpdateBankDetailsRequest } from "../middleware/validation";

const router = express.Router();

// Public: needed to populate the bank dropdown before the user is necessarily
// mid-auth-flow on the banking-details screen.
router.get("/", BankController.getBanks);
router.post("/resolve", verifyToken, validateResolveAccountRequest, BankController.resolveAccount);
router.put("/my-restaurant", verifyToken, validateUpdateBankDetailsRequest, BankController.updateMyBankDetails);

export default router;
