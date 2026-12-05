import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build a self-contained server in .next/standalone for the Docker image
  output: "standalone",
  // Stops next dev from writing its docs rules to AGENTS.md. It does not stop the
  // upgrade reminder block, which agentUpgrade below controls.
  agentRules: false,
  experimental: {
    // Opts in to agent-run upgrades for security releases only, not every new version.
    agentUpgrade: "security",
  },
};

export default nextConfig;
