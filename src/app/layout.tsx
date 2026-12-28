import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = { metadataBase: new URL(process.env.APP_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000")), title: { default: "Nakshatra Observatory: Vedic, KP and Western astrology", template: "%s | Nakshatra Observatory" }, description: "Accurate birth charts, dashas, Panchang and compatibility in three separate astrology systems, with the reasoning behind every reading.", openGraph: { type: "website", siteName: "Nakshatra Observatory" } };
export const viewport: Viewport = { themeColor: "#101b36", width: "device-width", initialScale: 1 };
export default function RootLayout({ children }: { children: ReactNode }) { return <html lang="en" suppressHydrationWarning><body>{children}</body></html>; }
