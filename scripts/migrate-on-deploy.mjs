import "dotenv/config";
import { spawnSync } from "node:child_process";

const env = process.env.VERCEL_ENV;
const forced = process.env.MIGRATE_ON_BUILD === "1";

if (env !== "production" && !forced) {
  console.log(
    `[migrate] Skipping prisma migrate deploy (VERCEL_ENV=${env ?? "unset"}). Migrations run only on production deploys; use \`bun run db:push\` to apply them manually.`,
  );
  process.exit(0);
}

if (process.env.DIRECT_URL) {
  console.log("[migrate] Using DIRECT_URL (direct, non-pooled connection).");
} else {
  console.warn(
    "[migrate] DIRECT_URL is not set; falling back to DATABASE_URL. Through a pooler (PgBouncer) the migration advisory lock can leak and block later deploys (P1002).",
  );
}

function prisma(args, options = {}) {
  const result = spawnSync("prisma", args, { shell: process.platform === "win32", ...options });
  if (result.error) {
    console.error(result.error);
    process.exit(1);
  }
  return result;
}

console.log(`[migrate] Checking prisma migrate status (VERCEL_ENV=${env ?? "unset"}, MIGRATE_ON_BUILD=${forced ? "1" : "unset"})`);
const status = prisma(["migrate", "status"], { stdio: ["ignore", "pipe", "pipe"], encoding: "utf8" });
process.stdout.write(status.stdout ?? "");
process.stderr.write(status.stderr ?? "");

if (status.status === 0 && status.stdout.includes("Database schema is up to date")) {
  console.log("[migrate] No pending migrations; skipping prisma migrate deploy.");
  process.exit(0);
}

if (status.status === 1 && status.stdout.includes("have not yet been applied")) {
  console.log("[migrate] Pending migrations found; running prisma migrate deploy.");
  const deploy = prisma(["migrate", "deploy"], { stdio: "inherit" });
  process.exit(deploy.status ?? 1);
}

console.error(
  `[migrate] prisma migrate status did not report a clean or pending state (exit ${status.status}); failing the build so pending migrations are never skipped silently.`,
);
process.exit(1);
