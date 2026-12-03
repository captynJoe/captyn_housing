// Builds the front end for another deployment of this app (same code, its own
// name, look and domain) from the built public/:
//
//   node scripts/build-brand.mjs ruminjo   ->  dist-brands/ruminjo/public
//
// 1. copies public/ (leaving out .bak and source-map files),
// 2. renames CAPTYN identifiers (theme file, CSS variables, storage keys) to
//    neutral ones and applies the brand's own text replacements (brand.json),
// 3. lays the brand's files over the copy (brands/<brand>/files: brand.css,
//    icons) and links brand.css after the shared theme on every page,
// 4. stamps asset versions, and
// 5. fails if "captyn" is left anywhere in the copy, so a new page or string
//    that names CAPTYN can't reach another brand's users unnoticed.
//
// public/ itself is never changed. Run after `npm run build:public`.

import { execFileSync } from "node:child_process";
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const brand = process.argv[2];
if (!brand || !/^[a-z0-9-]+$/.test(brand)) {
  console.error("Usage: node scripts/build-brand.mjs <brand>");
  process.exit(1);
}

const brandDir = path.join(root, "brands", brand);
const config = JSON.parse(readFileSync(path.join(brandDir, "brand.json"), "utf8"));
const sourceDir = path.join(root, "public");
const outDir = path.join(root, "dist-brands", brand, "public");

// Code names that mention CAPTYN, renamed the same way in every file so
// references still match. Longest first.
const IDENTIFIERS = [
  ["__CAPTYN_RESIDENT_TS_RUNTIME__", "__RESIDENT_TS_RUNTIME__"],
  ["data-captyn-notifications", "data-site-notifications"],
  ["data-captyn-ui-runtime", "data-site-ui-runtime"],
  ["captyn_housing_theme", "housing_theme"],
  ["captynNotifications", "siteNotifications"],
  ["captyn-resident-v", "resident-v"],
  ["captynUiRuntime", "siteUiRuntime"],
  ["captyn-theme", "site-theme"],
  ["captynTheme", "siteTheme"],
  ["--captyn-", "--brand-"]
];
const TEXT_EXTENSIONS = new Set([".html", ".js", ".css", ".json", ".webmanifest", ".svg", ".txt"]);

function listFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

function replaceAll(text, pairs) {
  return pairs.reduce((result, [from, to]) => result.split(from).join(to), text);
}

rmSync(path.dirname(outDir), { recursive: true, force: true });
cpSync(sourceDir, outDir, {
  recursive: true,
  filter: (source) => !path.basename(source).includes(".bak") && !source.endsWith(".map")
});

for (const file of listFiles(outDir)) {
  const renamed = path.join(path.dirname(file), replaceAll(path.basename(file), IDENTIFIERS));
  if (renamed !== file) {
    renameSync(file, renamed);
  }
}

const textRules = config.text ?? [];
for (const file of listFiles(outDir)) {
  if (!TEXT_EXTENSIONS.has(path.extname(file))) {
    continue;
  }
  const before = readFileSync(file, "utf8");
  const after = replaceAll(replaceAll(before, IDENTIFIERS), textRules);
  if (after !== before) {
    writeFileSync(file, after);
  }
}

const filesDir = path.join(brandDir, "files");
if (existsSync(filesDir)) {
  cpSync(filesDir, outDir, { recursive: true });
}

if (existsSync(path.join(outDir, "brand.css"))) {
  const THEME_LINK = /(<link rel="stylesheet" href="\/site-theme\.css[^"]*" \/>)/;
  for (const file of listFiles(outDir).filter((item) => item.endsWith(".html"))) {
    const before = readFileSync(file, "utf8");
    if (!THEME_LINK.test(before)) {
      continue;
    }
    writeFileSync(file, before.replace(THEME_LINK, '$1\n    <link rel="stylesheet" href="/brand.css" />'));
  }
}

const manifestFile = path.join(outDir, "manifest.webmanifest");
if (config.manifest && existsSync(manifestFile)) {
  const manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
  writeFileSync(manifestFile, `${JSON.stringify({ ...manifest, ...config.manifest }, null, 2)}\n`);
}

execFileSync(process.execPath, [path.join(root, "scripts", "stamp-public-assets.mjs"), outDir], {
  stdio: "inherit"
});

const leftovers = [];
for (const file of listFiles(outDir)) {
  const relative = path.relative(outDir, file);
  if (/captyn/i.test(relative)) {
    leftovers.push(`${relative} (file name)`);
  }
  if (!TEXT_EXTENSIONS.has(path.extname(file)) || statSync(file).size === 0) {
    continue;
  }
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(/.{0,40}captyn.{0,40}/gi)) {
    leftovers.push(`${relative}: ${match[0].trim()}`);
  }
}
if (leftovers.length > 0) {
  console.error(`"captyn" is still in the ${brand} build. Add a rule to brands/${brand}/brand.json:`);
  leftovers.forEach((line) => console.error(`  ${line}`));
  process.exit(1);
}

console.log(`Built ${path.relative(root, outDir)}.`);
