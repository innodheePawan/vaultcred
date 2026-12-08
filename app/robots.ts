import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/dashboard$",
        "/dashboard/",
        "/dashboard?",
        "/credentials$",
        "/credentials/",
        "/credentials?",
        "/settings$",
        "/settings/",
        "/settings?",
        "/api$",
        "/api/",
        "/api?",
        // Internal pages (setup, environment checks) are deliberately not listed here:
        // they are blocked or redirected by the app, and listing them would advertise them.
      ],
    },
    sitemap: "https://getcredsecure.com/sitemap.xml",
  };
}
