import type { Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import localFont from "next/font/local";
import { GeistMono } from "geist/font/mono";

import "./globals.css";
import "@fontsource/tasa-explorer/400.css";
import "@fontsource/tasa-explorer/500.css";
import "@fontsource/tasa-explorer/600.css";
import "@fontsource/tasa-explorer/700.css";
import { rootMetadata } from "@/lib/seo";
import RouteProgress from "@/components/RouteProgress";
import Toaster from "@/components/Toaster";

export const metadata = rootMetadata();

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: "#FFFFFF",
};

const switzer = localFont({
  src: [
    { path: "./_fonts/switzer-400.woff2", weight: "400", style: "normal" },
    { path: "./_fonts/switzer-400i.woff2", weight: "400", style: "italic" },
    { path: "./_fonts/switzer-500.woff2", weight: "500", style: "normal" },
    { path: "./_fonts/switzer-600.woff2", weight: "600", style: "normal" },
    { path: "./_fonts/switzer-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-switzer",
});



export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${switzer.variable} ${switzer.className} ${GeistMono.variable} antialiased bg-white`}
    >
      <body className="flex min-h-screen flex-col bg-white">
        <RouteProgress />
        <div className="flex flex-1 flex-col">{children}</div>
        <Toaster />
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
