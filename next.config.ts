import { execFileSync } from "node:child_process";
import type { NextConfig } from "next";

function firstNonEmpty(
  ...values: Array<string | undefined>
): string | undefined {
  for (const value of values) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed;
  }
  return undefined;
}

function getLocalGitBranch(): string | undefined {
  try {
    const branch = execFileSync(
      "git",
      ["rev-parse", "--abbrev-ref", "HEAD"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 2000 },
    ).trim();
    return branch && branch !== "HEAD" ? branch : undefined;
  } catch {
    return undefined;
  }
}

function normalizeBranch(branch: string | undefined): string | undefined {
  return branch?.replace(/^refs\/heads\//, "");
}

/**
 * Resolves whether this build gets production branding ("Khata" + green
 * `/icon.png`) or dev branding ("Khata Dev" + orange `/icon-dev.png`).
 *
 * Checks explicit `NEXT_PUBLIC_APP_ENV`, hosting deploy context (Vercel
 * `VERCEL_ENV` / Netlify `CONTEXT`), CI branch env vars (Netlify
 * `BRANCH`/`HEAD`, Vercel `VERCEL_GIT_COMMIT_REF`, etc.), and local git
 * branch so `main` gets production branding while `dev`/preview branches
 * always get dev branding — even when deployed as a separate site.
 */
function resolveAppEnv(): "production" | "development" {
  const explicit = firstNonEmpty(process.env.NEXT_PUBLIC_APP_ENV)?.toLowerCase();
  if (explicit === "production") return "production";
  if (explicit) return "development";

  const deployContext = firstNonEmpty(
    process.env.VERCEL_ENV,
    process.env.CONTEXT,
  )?.toLowerCase();
  if (deployContext && deployContext !== "production") {
    return "development";
  }

  const branch = normalizeBranch(
    firstNonEmpty(
      process.env.BRANCH,
      process.env.HEAD,
      process.env.VERCEL_GIT_COMMIT_REF,
      process.env.CF_PAGES_BRANCH,
      process.env.RENDER_GIT_BRANCH,
      process.env.RAILWAY_GIT_BRANCH,
      process.env.AWS_BRANCH,
      process.env.GITHUB_REF_NAME,
    ) ?? getLocalGitBranch(),
  );

  if (branch) {
    return branch === "main" ? "production" : "development";
  }

  return deployContext === "production" ? "production" : "development";
}

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_APP_ENV: resolveAppEnv(),
  },
  experimental: {
    inlineCss: true,
    turbopackFileSystemCacheForDev: false,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
