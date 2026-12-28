import type { MetadataRoute } from "next";
import { ARTICLES } from "@/content/learn";
const base = process.env.APP_URL ?? "http://localhost:3000";
export default function sitemap(): MetadataRoute.Sitemap { return ["", "/panchang", "/learn", "/login", ...ARTICLES.map((a) => `/learn/${a.slug}`)].map((p) => ({ url: base + p, changeFrequency: p === "/panchang" ? "daily" : "monthly" })); }
