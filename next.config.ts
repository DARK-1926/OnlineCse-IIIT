import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

const securityHeaders = [
  // Prevent clickjacking by forbidding embedding this site in external frames
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  // Prevent MIME-sniffing attacks
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  // Referrer Policy: Send full URL for same-origin, domain-only for cross-origin HTTPS
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  // Restrict browser features & APIs while allowing YouTube fullscreen & Maps geolocation
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(self \"https://maps.google.com\" \"https://www.google.com\"), browsing-topics=(), payment=(), fullscreen=*",
  },
  // HTTP Strict Transport Security (HSTS): 2 years + subdomains + preload
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  // Legacy XSS auditor is removed from modern browsers and could itself be abused; disable it.
  {
    key: "X-XSS-Protection",
    value: "0",
  },
  {
    key: "X-DNS-Prefetch-Control",
    value: "on",
  },
  // Cross-Origin policies
  {
    key: "Cross-Origin-Opener-Policy",
    value: "same-origin-allow-popups",
  },
  {
    key: "Cross-Origin-Resource-Policy",
    value: "cross-origin",
  },
  // YouTube and Google Maps run inside iframes, so they only need frame-src, not script-src.
  // 'unsafe-eval' is only required by the dev server (React Fast Refresh).
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' data: https://fonts.gstatic.com",
      "img-src 'self' data: blob: https://iiitdwd.ac.in https://assets.iiitdwd.ac.in https://onlinecse.iiitdwd.ac.in",
      "frame-src https://www.youtube.com https://www.youtube-nocookie.com https://www.google.com https://maps.google.com",
      "connect-src 'self'",
      "object-src 'none'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "iiitdwd.ac.in", pathname: "/**" },
      { protocol: "https", hostname: "assets.iiitdwd.ac.in", pathname: "/**" },
      { protocol: "https", hostname: "onlinecse.iiitdwd.ac.in", pathname: "/**" },
    ],
  },
  async headers() {
    return [
      {
        // Apply security headers to all routes
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Aggressive caching for static assets
        source: "/images/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        // Prevent caching on API endpoints
        source: "/api/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0",
          },
          {
            key: "Pragma",
            value: "no-cache",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
