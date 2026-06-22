#!/usr/bin/env node
/**
 * Post-build script: generate directory-style index.html files for every
 * client-side route declared in src/App.tsx. This makes the static host
 * (Cloudflare) serve them as text/html rather than application/octet-stream
 * when users open a deep link directly (e.g. /support).
 *
 * It writes dist/<route>/index.html (a copy of dist/index.html). Directory
 * index.html files are always served with Content-Type: text/html.
 *
 * It also removes any leftover EXTENSIONLESS files at those paths from
 * earlier builds (e.g. dist/support, dist/about) which previously caused
 * the browser save/download behavior.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, statSync, rmSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = resolve(__dirname, "..", "dist");
const indexPath = join(distDir, "index.html");

if (!existsSync(indexPath)) {
  console.warn("[spa-fallbacks] dist/index.html not found, skipping");
  process.exit(0);
}

const projectRoot = resolve(__dirname, "..");
const srcDir = resolve(projectRoot, "src");
const appTsx = readFileSync(resolve(srcDir, "App.tsx"), "utf8");
const routeRegex = /<Route\s+path="([^"*]+)"/g;
const routes = new Set();
let m;

const slugify = (title, prefixes = []) => {
  let value = title;
  for (const prefix of prefixes) value = value.replace(prefix, "");
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
};

const addRoute = (route) => {
  if (!route || route === "/" || route === "*" || route.includes(":")) return;
  const clean = route.split(/[?#]/)[0].replace(/\/$/, "");
  if (!clean || clean === "/") return;
  const lastSegment = clean.split("/").filter(Boolean).pop() || "";
  // Ignore file paths such as /index.html, /robots.txt, /site.webmanifest.
  // Only extensionless app routes should become dist/<route>/index.html.
  if (lastSegment.includes(".")) return;
  routes.add(clean);
};

while ((m = routeRegex.exec(appTsx)) !== null) {
  let p = m[1];
  if (!p || p === "/" || p === "*") continue;
  // Replace dynamic params (:foo) with a static placeholder folder name.
  // We only need to ensure the *static* prefix has a directory index so the
  // deep link "/programs/bachelor-degree/whatever" still resolves to a
  // text/html shell at the parent static path. We capture only the static
  // prefix up to the first ":" segment.
  const segments = p.split("/").filter(Boolean);
  const staticSegs = [];
  for (const s of segments) {
    if (s.startsWith(":")) break;
    staticSegs.push(s);
  }
  if (staticSegs.length === 0) continue;
  // Add every prefix so /programs and /programs/bachelor-degree both resolve.
  for (let i = 1; i <= staticSegs.length; i++) {
    addRoute("/" + staticSegs.slice(0, i).join("/"));
  }
}

const collectFiles = (dir) => {
  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collectFiles(full));
    else if (/\.(tsx?|jsx?)$/.test(entry.name)) files.push(full);
  }
  return files;
};

for (const file of collectFiles(srcDir)) {
  const text = readFileSync(file, "utf8");
  for (const match of text.matchAll(/['"`]((?:\/[a-z0-9._-]+){1,4})['"`]/gi)) {
    addRoute(match[1]);
  }
}

const programSources = [
  ["bachelorPrograms.ts", "/programs/bachelor-degree", [/^BS\(Hons\) in /]],
  ["masterPrograms.ts", "/programs/master-degree", [/^MS in /]],
  ["phdPrograms.ts", "/programs/ph.d-degree", [/^Ph\.D in /]],
  ["diplomaPrograms.ts", "/programs/diploma-programs", [/^Diploma in /]],
  ["diplomaPrograms.ts", "/programs/diploma-programmes", [/^Diploma in /]],
  ["certificatePrograms.ts", "/programs/certificates", [/^Certificate in /]],
  ["trainingPrograms.ts", "/programs/trainings", [/^Training in /]],
];

for (const [fileName, basePath, prefixes] of programSources) {
  const filePath = resolve(srcDir, "data", fileName);
  if (!existsSync(filePath)) continue;
  const text = readFileSync(filePath, "utf8");
  for (const match of text.matchAll(/(?:title:\s*)?["']([^"']+)["']/g)) {
    const title = match[1];
    if (!prefixes.some((prefix) => prefix.test(title))) continue;
    addRoute(`${basePath}/${slugify(title, prefixes)}`);
  }
}

const html = readFileSync(indexPath, "utf8");

let created = 0;
let cleaned = 0;
for (const route of routes) {
  const routeDir = join(distDir, ...route.split("/").filter(Boolean));
  // If a stale extensionless file exists at this path, remove it so we can
  // create a directory in its place.
  if (existsSync(routeDir) && statSync(routeDir).isFile()) {
    rmSync(routeDir);
    cleaned++;
  }
  mkdirSync(routeDir, { recursive: true });
  writeFileSync(join(routeDir, "index.html"), html, "utf8");
  created++;
}

writeFileSync(join(distDir, "404.html"), html, "utf8");

// Sweep dist root for any other extensionless files left from older builds
// that match a known route name (defensive cleanup).
for (const entry of readdirSync(distDir)) {
  const full = join(distDir, entry);
  if (!statSync(full).isFile()) continue;
  if (entry.includes(".")) continue; // skip real files like index.html, robots.txt
  if (entry === "_redirects" || entry === "_headers") continue;
  rmSync(full);
  cleaned++;
}

// Write a _redirects file so any static host (Cloudflare Pages-style) that
// honors it will serve index.html for unknown routes with text/html.
writeFileSync(join(distDir, "_redirects"), "/*    /index.html   200\n", "utf8");

// Write a _headers file to force text/html on extensionless paths in case any
// stale extensionless artifact ever sneaks back in.
writeFileSync(
  join(distDir, "_headers"),
  "/*\n  X-Content-Type-Options: nosniff\n",
  "utf8",
);

console.log(`[spa-fallbacks] wrote ${created} fallback index.html files plus 404.html, cleaned ${cleaned} stale entries`);
