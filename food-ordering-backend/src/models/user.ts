import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const addressSchema = new mongoose.Schema({
  label: { type: String, default: "Home" }, // e.g. "Home", "Work"
  addressLine1: { type: String, required: true },
  city: { type: String, required: true },
  country: { type: String, required: true },
  isDefault: { type: Boolean, default: false },
});

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  name: { type: String },
  authProvider: { type: String, enum: ["email", "google"], default: "email" },
  phoneNumber: { type: String },
  // Legacy single-address fields — kept as the "active" address for
  // backward compatibility with the existing profile form and checkout
  // flow. `addresses` below is the newer, full saved-addresses list;
  // the two are intentionally not the same source of truth to avoid
  // breaking anything that already reads addressLine1/city/country directly.
  addressLine1: { type: String },
  city: { type: String },
  country: { type: String },
  addresses: { type: [addressSchema], default: [] },
  notificationPreferences: {
    orderUpdates: { type: Boolean, default: true },
    marketingEmails: { type: Boolean, default: false },
  },
  image: { type: String },
  isAdmin: { type: Boolean, default: false },
});

userSchema.pre("save", async function (next) {
  if (this.isModified("password")) {
    this.password = await bcrypt.hash(this.password, 8);
  }
  next();
});

const User = mongoose.model("User", userSchema);
export default User;
