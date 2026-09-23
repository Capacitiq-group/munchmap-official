import express, { Request, Response } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import "dotenv/config";
import mongoose from "mongoose";
import helmet from "helmet";
import mongoSanitize from "express-mongo-sanitize";
import myUserRoute from "./routes/MyUserRoute";
import authRoute from "./routes/auth";
import { v2 as cloudinary } from "cloudinary";
import myRestaurantRoute from "./routes/MyRestaurantRoute";
import restaurantRoute from "./routes/RestaurantRoute";
import orderRoute from "./routes/OrderRoute";
import analyticsRoute from "./routes/AnalyticsRoute";
import deliveryRoute from "./routes/DeliveryRoute";
import subscriptionRoute from "./routes/SubscriptionRoute";
import bankRoute from "./routes/BankRoute";
import paymentWebhookRoute from "./routes/PaymentWebhookRoute";
import verificationRoute from "./routes/VerificationRoute";
import adminRoute from "./routes/AdminRoute";
import reviewRoute from "./routes/ReviewRoute";
import ShortLinkController from "./controllers/ShortLinkController";
import SeoController from "./controllers/SeoController";
import { generalLimiter } from "./middleware/rateLimiters";

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGODB_CONNECTION_STRING;
mongoose.connect(MONGODB_URI as string).then(() => console.log("Connected to database!"));

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const app = express();

// Track server start time for uptime calculation
const serverStartTime = Date.now();

// Standard security headers (X-Content-Type-Options, X-Frame-Options,
// etc.). CSP is left off: this is a pure JSON API with no HTML views of
// its own to protect, and a default CSP tends to just break webhook
// tooling/documentation pages without adding real protection here.
app.use(helmet({ contentSecurityPolicy: false }));

app.use(
  cors({
    // Only the app's own frontend(s) — not a wildcard, and not leftover
    // third-party deploy URLs from the original template.
    origin: [
      process.env.FRONTEND_URL,
      "http://localhost:5173",
      "http://localhost:3000",
    ].filter((o): o is string => Boolean(o)),
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "Cookie", "X-Requested-With"],
  })
);

app.use(cookieParser());
// Paystack (order payments + subscription billing) and Uber Direct
// (delivery status) webhooks are both HMAC-signed over the raw body, so
// these routes must see the exact bytes sent — mounted before the JSON
// body parser.
app.use("/api/webhooks/paystack", express.raw({ type: "*/*" }));
app.use("/api/delivery/webhook", express.raw({ type: "*/*" }));
app.use(express.json());

// Strips any $-prefixed or dot-containing keys from req.body/query/params
// — the standard defence against NoSQL injection (e.g. a login payload of
// {"email": {"$ne": null}, ...} attempting to bypass an equality match).
// Mounted after express.json() so it has a parsed body to sanitize.
app.use(mongoSanitize());

// Basic per-IP ceiling on everything under /api except webhooks — a
// third-party payment/delivery/KYC provider retrying a webhook shouldn't
// ever get rate-limited by us.
app.use((req, res, next) => {
  if (req.path.startsWith("/api/webhooks")) return next();
  return generalLimiter(req, res, next);
});

// Root route for Render deployment
app.get("/", (req: Request, res: Response) => {
  res.send(
    `<h1>🍔 Munchmap Food Ordering Backend is Running!</h1><p>Welcome to the API server. See <a href='https://github.com/arnobt78/MERN-Food-Ordering--React-FullStack'>project docs</a> for usage.</p>`
  );
});

const healthHandler = async (req: Request, res: Response) => {
  const uptime = Math.floor((Date.now() - serverStartTime) / 1000);
  res.json({
    message: "health OK!",
    uptime: uptime,
    timestamp: new Date().toISOString(),
    serverStartTime: new Date(serverStartTime).toISOString(),
  });
};
app.get("/health", healthHandler);
app.get("/api/health", healthHandler);

// Root-level (not under /api) so generated URLs are as short as possible —
// see SHORT_LINK_BASE_URL in .env.example for pointing a custom domain here.
app.get("/s/:code", ShortLinkController.redirect);

// SEO infrastructure. IMPORTANT: robots.txt is scoped per-origin — for
// these to actually work in production, the frontend's own domain needs a
// proxy/rewrite rule sending /robots.txt and /sitemap.xml here (this
// backend is typically a different host/port than the frontend). See the
// root README for the exact config.
app.get("/sitemap.xml", SeoController.generateSitemap);
app.get("/robots.txt", SeoController.getRobotsTxt);

app.use("/api/auth", authRoute);
app.use("/api/my/user", myUserRoute);
app.use("/api/my/restaurant", myRestaurantRoute);
app.use("/api/restaurant", restaurantRoute);
app.use("/api/order", orderRoute);
app.use("/api/business-insights", analyticsRoute);
app.use("/api/delivery", deliveryRoute);
app.use("/api/subscriptions", subscriptionRoute);
app.use("/api/banks", bankRoute);
app.use("/api/webhooks", paymentWebhookRoute);
app.use("/api/verification", verificationRoute);
app.use("/api/admin", adminRoute);
app.use("/api/reviews", reviewRoute);

// Centralised error handler — must be registered last, and with all four
// params, for Express to recognise it as one. Without this, a multer
// rejection (bad file type/size) or any other thrown error falls through
// to Express's default handler, which in non-production mode includes a
// stack trace in the response body — an information-disclosure risk on
// its own, on top of just being an ugly response for an API.
app.use((err: any, _req: Request, res: Response, _next: express.NextFunction) => {
  console.error(err);

  if (err?.name === "MulterError" || /file/i.test(err?.message || "")) {
    return res.status(400).json({ message: err.message || "File upload error" });
  }

  res.status(err?.statusCode || 500).json({ message: "Something went wrong" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`server started on port ${PORT}`);
});
