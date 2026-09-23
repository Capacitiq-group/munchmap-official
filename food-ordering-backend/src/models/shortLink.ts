import mongoose from "mongoose";

// A short redirect: /s/:code -> FRONTEND_URL + destinationPath. Used today
// for a restaurant's own printable marketing QR (pointing at their public
// menu page), but generic enough that any future short-linkable
// destination can reuse it — hence destinationPath rather than a
// restaurant-only foreign key baked into the schema.
const shortLinkSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    destinationPath: { type: String, required: true }, // e.g. "/detail/<restaurantId>"
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant" },
    clicks: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const ShortLink = mongoose.model("ShortLink", shortLinkSchema);
export default ShortLink;
