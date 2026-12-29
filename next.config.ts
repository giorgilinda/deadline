import type { NextConfig } from "next";

// Il browser può contattare solo questo sito e, se configurato, il progetto Supabase.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const connectSrc = ["'self'", ...(supabaseUrl ? [new URL(supabaseUrl).origin, "https://www.googleapis.com"] : [])].join(" ");

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "font-src 'self'",
              `connect-src ${connectSrc}`,
              "frame-src 'self'",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              "upgrade-insecure-requests",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;