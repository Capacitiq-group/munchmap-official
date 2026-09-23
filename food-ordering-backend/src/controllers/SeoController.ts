import { Request, Response } from "express";
import Restaurant from "../models/restaurant";

const FRONTEND_URL = (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

/**
 * Only ever lists live, verified restaurants — a sitemap advertising pages
 * that 403/404 (unverified, not-yet-approved listings) actively hurts
 * search ranking rather than helping it.
 */
const generateSitemap = async (_req: Request, res: Response) => {
  try {
    const restaurants = await Restaurant.find({ "verification.isLive": true })
      .select("_id slug lastUpdated")
      .lean();

    const staticUrls = [
      { loc: `${FRONTEND_URL}/`, changefreq: "daily", priority: "1.0" },
      { loc: `${FRONTEND_URL}/search`, changefreq: "daily", priority: "0.8" },
    ];

    const restaurantUrls = restaurants.map((r) => ({
      loc: r.slug
        ? `${FRONTEND_URL}/detail/${r._id}/${r.slug}`
        : `${FRONTEND_URL}/detail/${r._id}`,
      lastmod: r.lastUpdated ? new Date(r.lastUpdated).toISOString() : undefined,
      changefreq: "weekly",
      priority: "0.7",
    }));

    const urlEntries = [...staticUrls, ...restaurantUrls]
      .map((u) => {
        const lastmod = "lastmod" in u && u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : "";
        return `  <url><loc>${escapeXml(u.loc)}</loc>${lastmod}<changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`;
      })
      .join("\n");

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>`;

    res.header("Content-Type", "application/xml");
    res.send(xml);
  } catch (error) {
    console.error("Error generating sitemap:", error);
    res.status(500).send("Unable to generate sitemap");
  }
};

const getRobotsTxt = (_req: Request, res: Response) => {
  res.type("text/plain").send(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /manage-restaurant",
      "Disallow: /order-status",
      "Disallow: /collect/",
      "Disallow: /admin",
      `Sitemap: ${FRONTEND_URL}/sitemap.xml`,
    ].join("\n")
  );
};

export default { generateSitemap, getRobotsTxt };
