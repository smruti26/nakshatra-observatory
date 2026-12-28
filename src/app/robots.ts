import type { MetadataRoute } from "next";
const base = process.env.APP_URL ?? "http://localhost:3000";
export default function robots(): MetadataRoute.Robots { return { rules: { userAgent: "*", allow: ["/", "/learn", "/panchang"], disallow: ["/api/", "/dashboard", "/profiles", "/saved", "/reports", "/settings"] }, sitemap: `${base}/sitemap.xml` }; }
