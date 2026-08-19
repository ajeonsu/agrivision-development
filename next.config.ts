import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/drying/schedules", destination: "/scheduling", permanent: false },
      { source: "/drying/transactions", destination: "/transactions", permanent: false },
      { source: "/haul", destination: "/scheduling", permanent: false },
      { source: "/workers", destination: "/resources", permanent: false },
      { source: "/search", destination: "/reports", permanent: false },
    ];
  },
};

export default nextConfig;