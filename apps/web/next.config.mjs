/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  poweredByHeader: false,
  allowedDevOrigins: [
    "**.run.app",
    "*.run.app",
    "*.asia-east1.run.app",
    "ais-dev-sb34if7sg7ctf6xyyvxpto-437336331938.asia-east1.run.app",
    "ais-pre-sb34if7sg7ctf6xyyvxpto-437336331938.asia-east1.run.app",
    "localhost",
    "127.0.0.1",
  ],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=()" },
          { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
          ...(process.env.NODE_ENV === "production"
            ? [{ key: "Strict-Transport-Security", value: "max-age=15552000" }]
            : []),
        ],
      },
    ];
  },
};

export default nextConfig;

