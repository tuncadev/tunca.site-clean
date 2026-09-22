import { readFile, readdir, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
const root = path.resolve(import.meta.dirname, "..");

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const groups = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory()
        ? files(path.join(directory, entry.name))
        : [path.join(directory, entry.name)],
    ),
  );
  return groups.flat();
}
const routes = new Map([
  ["/", "/"],
  ["/index.html", "/"],
  ["/afterglow.html", "/afterglow.html"],
  ["/horizon.html", "/horizon.html"],
]);
const pageLabels = { "/": "Choose your experience", "/afterglow.html": "Afterglow selector", "/horizon.html": "Horizon selector" };
const plainTitle = text => text.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
for (const name of ["pardus", "simple"]) {
  const directory = path.join(root, name, "out");
  let exported;
  try {
    exported = await files(directory);
  } catch {
    throw new Error(
      `Build ${name} before preparing tracking: run pnpm build from html/.`,
    );
  }
  for (const file of exported) {
    const relative = path.relative(directory, file).split(path.sep).join("/");
    if (
      !relative.endsWith(".html") ||
      relative
        .split("/")
        .some((part) => part.startsWith("_") || part === "404.html")
    )
      continue;
    const raw = `/${name}/${relative}`;
    const canonical = raw
      .replace(/\/index\.html$/, "")
      .replace(/\.html$/, "")
      .replace(/\/$/, "");
    const html = await readFile(file, "utf8");
    const title = html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1];
    if (title) pageLabels[canonical] = plainTitle(title);
    routes.set(raw, canonical);
    routes.set(canonical, canonical);
    routes.set(canonical + "/", canonical);
  }
}
const actions = new Set();
for (const directory of [
  "shared",
  "src/components",
  "pardus/src/components",
  "pardus/src/app",
  "simple/src/components",
  "simple/src/app",
]) {
  for (const file of await files(path.join(root, directory))) {
    if (!/\.(html|tsx)$/.test(file)) continue;
    const source = await readFile(file, "utf8");
    for (const match of source.matchAll(
      /\bdata-track="([a-z0-9][a-z0-9._:-]{0,95})"/gi,
    ))
      actions.add(match[1]);
  }
}
const actionLabels = JSON.parse(await readFile(path.join(root, "tracking/labels.json"), "utf8"));
for (const action of actions) {
  if (!actionLabels[action]) throw new Error(`Add a readable analytics label for ${action}.`);
}
const config = { routes: [...routes].sort(), actions: [...actions].sort() };
const runtime = await readFile(path.join(root, "tracking/runtime.js"), "utf8");
await mkdir(path.join(root, "static"), { recursive: true });
await writeFile(
  path.join(root, "static/tracking.js"),
  runtime.replace("/* PUBLIC_TRACKING_CONFIG */ {}", JSON.stringify(config)),
);
await writeFile(path.join(root, "static/tracking-manifest.json"), JSON.stringify({ ...config, pageLabels, actionLabels }));
console.log(
  `Prepared aggregate tracking hooks for ${actions.size} actions across ${new Set(routes.values()).size} public pages.`,
);
