// Lighthouse on the main pages, as Google scores them (mobile: slow 4G,
// a 4x slower CPU). Run it against the production build:
//   npm run build && npm start      (in one terminal)
//   npm run lighthouse              (in another)
// Reports land in .lighthouse/ (HTML to open, JSON to compare runs).
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";

const base = process.env.LH_URL ?? "http://localhost:3000";
const pages = {
  home: "/",
  projects: "/projects",
  background: "/background",
  "case-study": "/projects/red-panda-mobile",
};

mkdirSync(".lighthouse", { recursive: true });
const rows = [];

for (const [name, path] of Object.entries(pages)) {
  const out = `.lighthouse/${name}`;
  const run = spawnSync(
    "npx",
    [
      "--yes",
      "lighthouse@12",
      base + path,
      "--output=json",
      "--output=html",
      `--output-path=${out}`,
      "--quiet",
      "--chrome-flags=--headless=new",
    ],
    { stdio: "inherit" },
  );
  if (run.status !== 0) process.exit(run.status ?? 1);

  const { categories: c, audits: a } = JSON.parse(
    readFileSync(`${out}.report.json`, "utf8"),
  );
  const score = (k) => Math.round(c[k].score * 100);
  rows.push({
    page: name,
    performance: score("performance"),
    accessibility: score("accessibility"),
    "best practices": score("best-practices"),
    seo: score("seo"),
    LCP: a["largest-contentful-paint"].displayValue,
    CLS: a["cumulative-layout-shift"].displayValue,
    TBT: a["total-blocking-time"].displayValue,
  });
}

console.table(rows);
