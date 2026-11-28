// `npm run build`, but only when the source changed since the last build.
//
// The VPS2 container runs `npm run build` on every start, so each restart
// rebuilt everything (API, resident bundle, public pages) on 0.8 CPU and
// housing.captyn.shop was down ~6 minutes. scripts/deploy-vps2.sh builds
// inside the running container first (old version keeps serving), which
// records a fingerprint of the source; the restart's build then sees nothing
// changed and skips, so the restart takes seconds.
//
//   node scripts/build-if-changed.mjs           build if changed, else skip
//   node scripts/build-if-changed.mjs --check   say which, change nothing
//   npm run build:force                         always build
import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STAMP = path.join(root, "dist", ".captyn-build-hash");
// Everything a build reads. Outputs (dist/, compiled public/ files) are not inputs.
const INPUTS = [
  "src", "prisma/schema.prisma", "package-lock.json", "scripts/stamp-public-assets.mjs",
  "tsconfig.json", "tsconfig.public.json", "tsconfig.resident.json", "tsconfig.ui.json",
  "vite.config.ts", "vite.resident.config.ts"
];

function files(rel) {
  const full = path.join(root, rel);
  if (!existsSync(full)) return [];
  if (statSync(full).isFile()) return [rel];
  return readdirSync(full, { withFileTypes: true })
    .filter((entry) => !entry.name.includes(".bak"))
    .flatMap((entry) => files(path.join(rel, entry.name)));
}

function sourceHash() {
  const hash = createHash("sha256");
  for (const rel of INPUTS.flatMap(files).sort()) {
    hash.update(rel).update("\0").update(readFileSync(path.join(root, rel))).update("\0");
  }
  return hash.digest("hex");
}

const want = sourceHash();
const have = existsSync(STAMP) ? readFileSync(STAMP, "utf8").trim() : "";
const upToDate = have === want && existsSync(path.join(root, "dist", "server.js"));

if (process.argv.includes("--check")) {
  console.log(upToDate ? "build is up to date: would skip" : "source changed: would build");
  process.exit(0);
}
if (upToDate) {
  console.log("[build] source unchanged since the last build: skipping");
  process.exit(0);
}
const result = spawnSync("npm", ["run", "build:force"], { cwd: root, stdio: "inherit" });
if (result.status !== 0) process.exit(result.status ?? 1);
writeFileSync(STAMP, `${want}\n`);
console.log("[build] done; fingerprint recorded");
