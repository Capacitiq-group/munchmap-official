import { NextFunction, Request, Response } from "express";
import User from "../models/user";

/**
 * Gates the Admin Panel's API routes. Always mount AFTER verifyToken —
 * this trusts req.userId is already set and just checks the isAdmin flag.
 * There's no separate admin login system; admins are just Users with
 * isAdmin: true, set directly in the database (no self-serve signup path
 * for this — that's intentional).
 */
const verifyAdmin = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await User.findById(req.userId);
    if (!user?.isAdmin) {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  } catch (error) {
    res.status(500).json({ message: "Unable to verify admin access" });
  }
};

export default verifyAdmin;
