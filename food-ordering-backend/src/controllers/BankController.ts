import { Request, Response } from "express";
import Restaurant from "../models/restaurant";
import * as Paystack from "../services/payments/PaystackClient";
import { PLATFORM_COMMISSION_PERCENTAGE } from "../config/fees";

/** Public: list South African banks for the restaurant's bank-details dropdown. */
const getBanks = async (_req: Request, res: Response) => {
  try {
    const banks = await Paystack.listBanks("south africa");
    res.json(banks);
  } catch (error) {
    console.error("Error listing banks:", error);
    res.status(500).json({ message: "Unable to fetch bank list" });
  }
};

/** Resolve an account number to its registered account name before saving. */
const resolveAccount = async (req: Request, res: Response) => {
  try {
    const { accountNumber, bankCode } = req.body;
    if (!accountNumber || !bankCode) {
      return res.status(400).json({ message: "accountNumber and bankCode are required" });
    }

    const result = await Paystack.resolveAccountNumber(accountNumber, bankCode);
    res.json(result);
  } catch (error) {
    console.error("Error resolving account:", error);
    res.status(400).json({
      message: "Could not verify that account number against the selected bank",
    });
  }
};

/**
 * Save a restaurant's banking details and create (or update) the Paystack
 * subaccount that order payments will split into going forward.
 */
const updateMyBankDetails = async (req: Request, res: Response) => {
  try {
    const { accountNumber, bankCode, bankName } = req.body;
    if (!accountNumber || !bankCode || !bankName) {
      return res.status(400).json({
        message: "accountNumber, bankCode and bankName are required",
      });
    }

    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    // Verify the account is real and get its registered name — never trust
    // a user-typed account holder name for a payout destination.
    const resolved = await Paystack.resolveAccountNumber(accountNumber, bankCode);

    const existingCode = restaurant.bankDetails?.subaccountCode;
    const existingId = restaurant.bankDetails?.subaccountId;
    const subaccount = existingCode
      ? await Paystack.updateSubaccount(existingCode, {
          businessName: restaurant.restaurantName,
          bankCode,
          accountNumber,
          platformCommissionPercentage: PLATFORM_COMMISSION_PERCENTAGE,
        }).then(() => ({ subaccount_code: existingCode, id: existingId }))
      : await Paystack.createSubaccount({
          businessName: restaurant.restaurantName,
          bankCode,
          accountNumber,
          platformCommissionPercentage: PLATFORM_COMMISSION_PERCENTAGE,
        });

    restaurant.bankDetails = {
      bankName,
      bankCode,
      accountNumber,
      accountName: resolved.account_name,
      subaccountCode: subaccount.subaccount_code,
      subaccountId: subaccount.id,
      verifiedAt: new Date(),
    };

    await restaurant.save();
    res.json(restaurant.bankDetails);
  } catch (error) {
    console.error("Error updating bank details:", error);
    res.status(500).json({ message: "Unable to save banking details" });
  }
};

export default { getBanks, resolveAccount, updateMyBankDetails };
