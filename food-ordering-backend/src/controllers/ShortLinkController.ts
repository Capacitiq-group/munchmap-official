import { Request, Response } from "express";
import ShortLink from "../models/shortLink";
import Restaurant from "../models/restaurant";
import { generateShortLinkCode } from "../utils/reference";

const FRONTEND_URL = process.env.FRONTEND_URL as string;
// Where generated short URLs point. Defaults to BACKEND_URL since /s/:code
// is handled by this server — set this explicitly once a short custom
// domain (e.g. munch.mp) is pointed at the backend in production.
const SHORT_LINK_BASE_URL = process.env.SHORT_LINK_BASE_URL || process.env.BACKEND_URL || "";

/**
 * Get (or lazily create) the restaurant owner's own marketing short link,
 * pointing at their public menu page. One per restaurant — reused on every
 * call rather than minting a new code each time.
 */
const getMyRestaurantShortLink = async (req: Request, res: Response) => {
  try {
    const restaurant = await Restaurant.findOne({ user: req.userId });
    if (!restaurant) {
      return res.status(404).json({ message: "restaurant not found" });
    }

    const destinationPath = `/detail/${restaurant._id}`;

    let shortLink = await ShortLink.findOne({ restaurant: restaurant._id, destinationPath });
    if (!shortLink) {
      // Codes are short (7 chars) so collisions, while unlikely, are worth
      // guarding against explicitly rather than trusting randomness alone.
      let code = generateShortLinkCode();
      while (await ShortLink.findOne({ code })) {
        code = generateShortLinkCode();
      }
      shortLink = await ShortLink.create({
        code,
        destinationPath,
        restaurant: restaurant._id,
      });
    }

    res.json({
      code: shortLink.code,
      url: `${SHORT_LINK_BASE_URL}/s/${shortLink.code}`,
      destinationUrl: `${FRONTEND_URL}${destinationPath}`,
      clicks: shortLink.clicks,
    });
  } catch (error) {
    console.error("Error getting restaurant short link:", error);
    res.status(500).json({ message: "Unable to get short link" });
  }
};

/** Public redirect handler, mounted at the app root as GET /s/:code. */
const redirect = async (req: Request, res: Response) => {
  try {
    const shortLink = await ShortLink.findOne({ code: req.params.code });
    if (!shortLink) {
      return res.status(404).send("Link not found");
    }

    shortLink.clicks += 1;
    await shortLink.save();

    res.redirect(302, `${FRONTEND_URL}${shortLink.destinationPath}`);
  } catch (error) {
    console.error("Error resolving short link:", error);
    res.status(500).send("Unable to resolve link");
  }
};

export default { getMyRestaurantShortLink, redirect };
