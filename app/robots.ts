import type { MetadataRoute } from "next";

import { absoluteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/report/"],
        disallow: [
          "/api/",
          "/asset-study",
          "/audit-preview",
          "/brand-study",
          "/clear-study",
          "/cover-study",
          "/cta-study",
          "/design-system",
          "/email-study",
          "/error-study",
          "/x-study",
          "/lab",
          "/font-study",
          "/fonts",
          "/palette-study",
          "/story-study",
          "/preview-loading",
        ],
      },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: absoluteUrl("/"),
  };
}
