import { spawnSync } from "node:child_process";

const env = process.env.VERCEL_ENV;
const forced = process.env.MIGRATE_ON_BUILD === "1";

if (env !== "production" && !forced) {
  console.log(
    `[migrate] Skipping prisma migrate deploy (VERCEL_ENV=${env ?? "unset"}). Migrations run only on production deploys; use \`bun run db:push\` to apply them manually.`,
  );
  process.exit(0);
}

console.log(`[migrate] Running prisma migrate deploy (VERCEL_ENV=${env ?? "unset"}, MIGRATE_ON_BUILD=${forced ? "1" : "unset"})`);
const result = spawnSync("prisma", ["migrate", "deploy"], { stdio: "inherit", shell: process.platform === "win32" });
if (result.error) {
  console.error(result.error);
  process.exit(1);
}
process.exit(result.status ?? 1);
