import { Request, Response } from "express";
import bcrypt from "bcryptjs";
import User from "../models/user";

const getCurrentUser = async (req: Request, res: Response) => {
  try {
    const currentUser = await User.findOne({ _id: req.userId }).select("-password");
    if (!currentUser) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json(currentUser);
  } catch (error) {
    console.log(error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

const createCurrentUser = async (req: Request, res: Response) => {
  try {
    const existingUser = await User.findById(req.userId);
    if (existingUser) {
      return res.status(200).send();
    }
    res.status(404).json({ message: "User not found" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error creating user" });
  }
};

const updateCurrentUser = async (req: Request, res: Response) => {
  try {
    const { name, addressLine1, country, city, phoneNumber } = req.body;
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.name = name;
    user.addressLine1 = addressLine1;
    user.city = city;
    user.country = country;
    user.phoneNumber = phoneNumber;

    await user.save();

    const { password, ...userWithoutPassword } = user.toObject();
    res.send(userWithoutPassword);
  } catch (error) {
    console.log(error);
    res.status(500).json({ message: "Error updating user" });
  }
};

const updateNotificationPreferences = async (req: Request, res: Response) => {
  try {
    const { orderUpdates, marketingEmails } = req.body as {
      orderUpdates: boolean;
      marketingEmails: boolean;
    };

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.notificationPreferences = { orderUpdates, marketingEmails };
    await user.save();

    res.json(user.notificationPreferences);
  } catch (error) {
    console.error("Error updating notification preferences:", error);
    res.status(500).json({ message: "Unable to update notification preferences" });
  }
};

const changePassword = async (req: Request, res: Response) => {
  try {
    const { currentPassword, newPassword } = req.body as {
      currentPassword: string;
      newPassword: string;
    };

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    user.password = newPassword; // hashed by the pre("save") hook
    await user.save();

    res.json({ message: "Password updated" });
  } catch (error) {
    console.error("Error changing password:", error);
    res.status(500).json({ message: "Unable to change password" });
  }
};

// ---- Saved addresses ----

const addAddress = async (req: Request, res: Response) => {
  try {
    const { label, addressLine1, city, country, isDefault } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (isDefault) {
      user.addresses.forEach((a) => (a.isDefault = false));
    }

    user.addresses.push({
      label,
      addressLine1,
      city,
      country,
      isDefault: isDefault || user.addresses.length === 0, // first address is default automatically
    } as any);

    await user.save();
    res.status(201).json(user.addresses);
  } catch (error) {
    console.error("Error adding address:", error);
    res.status(500).json({ message: "Unable to add address" });
  }
};

const updateAddress = async (req: Request, res: Response) => {
  try {
    const { label, addressLine1, city, country, isDefault } = req.body;

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const address = user.addresses.id(req.params.addressId);
    if (!address) {
      return res.status(404).json({ message: "Address not found" });
    }

    if (isDefault) {
      user.addresses.forEach((a) => (a.isDefault = false));
    }

    address.label = label ?? address.label;
    address.addressLine1 = addressLine1 ?? address.addressLine1;
    address.city = city ?? address.city;
    address.country = country ?? address.country;
    if (isDefault !== undefined) address.isDefault = isDefault;

    await user.save();
    res.json(user.addresses);
  } catch (error) {
    console.error("Error updating address:", error);
    res.status(500).json({ message: "Unable to update address" });
  }
};

const deleteAddress = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const address = user.addresses.id(req.params.addressId);
    if (!address) {
      return res.status(404).json({ message: "Address not found" });
    }

    const wasDefault = address.isDefault;
    address.deleteOne();

    // Keep exactly one default when one exists, so checkout always has an
    // unambiguous address to preselect.
    if (wasDefault && user.addresses.length > 0) {
      user.addresses[0].isDefault = true;
    }

    await user.save();
    res.json(user.addresses);
  } catch (error) {
    console.error("Error deleting address:", error);
    res.status(500).json({ message: "Unable to delete address" });
  }
};

export default {
  getCurrentUser,
  createCurrentUser,
  updateCurrentUser,
  updateNotificationPreferences,
  changePassword,
  addAddress,
  updateAddress,
  deleteAddress,
};
