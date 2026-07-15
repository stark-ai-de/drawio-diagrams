import { readFile, readdir, stat } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";

const basePath = "/drawio-diagrams/";
const canonical = "https://stark-ai-de.github.io/drawio-diagrams/";
const source = resolve(process.argv[2] ?? "site");
const errors = [];

const requiredFiles = [
  "index.html",
  "404.html",
  "styles.css",
  "app.js",
  "site.webmanifest",
  "robots.txt",
  "sitemap.xml",
  "assets/mark.svg",
  "assets/social-card.svg",
  "assets/social-card.png",
  "assets/review-loop.drawio",
  "assets/review-loop-light.png",
  "assets/review-loop-dark.png",
];

function validateBalancedMarkup(name, contents, { html = false, expectedRoot }) {
  const voidTags = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"]);
  const tags = contents.matchAll(/<!--[\s\S]*?-->|<!doctype[^>]*>|<\?[\s\S]*?\?>|<\/?[A-Za-z_][A-Za-z0-9_.:-]*(?:\s+(?:"[^"]*"|'[^']*'|[^'"<>])*)?\s*\/?>/gi);
  const stack = [];
  let root = null;

  for (const match of tags) {
    const token = match[0];
    if (token.startsWith("<!--") || /^<!doctype/i.test(token) || token.startsWith("<?")) continue;
    const nameMatch = token.match(/^<\/?\s*([A-Za-z_][A-Za-z0-9_.:-]*)/);
    if (!nameMatch) continue;
    const tag = html ? nameMatch[1].toLowerCase() : nameMatch[1];
    const closing = /^<\//.test(token);
    const selfClosing = /\/\s*>$/.test(token) || (html && voidTags.has(tag));

    if (closing) {
      const open = stack.pop();
      if (open !== tag) {
        errors.push(`${name} has mismatched closing tag </${tag}>; expected </${open ?? "none"}>`);
        return;
      }
    } else if (!selfClosing) {
      if (!root) root = tag;
      stack.push(tag);
    }
  }

  if (root !== expectedRoot) errors.push(`${name} root must be <${expectedRoot}>`);
  if (stack.length) errors.push(`${name} has unclosed tag <${stack.at(-1)}>`);
}

async function validatePng(name, expectedWidth, expectedHeight) {
  try {
    const png = await readFile(join(source, name));
    const signature = png.subarray(0, 8).toString("hex");
    if (signature !== "89504e470d0a1a0a" || png.length < 24) {
      errors.push(`${name} is not a valid PNG header`);
      return;
    }
    const width = png.readUInt32BE(16);
    const height = png.readUInt32BE(20);
    if (width !== expectedWidth || height !== expectedHeight) {
      errors.push(`${name} must be ${expectedWidth}x${expectedHeight}, got ${width}x${height}`);
    }
  } catch (error) {
    errors.push(`${name} cannot be read: ${error.message}`);
  }
}

const files = [];
async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const absolute = join(directory, entry.name);
    if (entry.isDirectory()) await walk(absolute);
    else files.push(absolute);
  }
}

try {
  await walk(source);
} catch (error) {
  console.error(`Cannot read site directory: ${error.message}`);
  process.exit(1);
}

const fileNames = new Set(files.map((file) => relative(source, file).replaceAll("\\", "/")));
for (const file of requiredFiles) {
  if (!fileNames.has(file)) errors.push(`missing required file: ${file}`);
}

const text = new Map();
let totalBytes = 0;
for (const file of files) {
  const info = await stat(file);
  const name = relative(source, file).replaceAll("\\", "/");
  totalBytes += info.size;
  if (info.size > 160 * 1024) errors.push(`${name} exceeds the 160 KiB per-file budget`);
  if ([".html", ".css", ".js", ".json", ".xml", ".svg", ".txt", ".drawio", ".webmanifest"].includes(extname(file)) || name.endsWith(".webmanifest")) {
    text.set(name, await readFile(file, "utf8"));
  }
}
if (totalBytes > 360 * 1024) errors.push(`site exceeds the 360 KiB total budget (${totalBytes} bytes)`);

const index = text.get("index.html") ?? "";
const notFound = text.get("404.html") ?? "";
const css = text.get("styles.css") ?? "";
const app = text.get("app.js") ?? "";
const manifest = text.get("site.webmanifest") ?? "";
const demoDiagram = text.get("assets/review-loop.drawio") ?? "";

validateBalancedMarkup("index.html", index, { html: true, expectedRoot: "html" });
validateBalancedMarkup("404.html", notFound, { html: true, expectedRoot: "html" });
validateBalancedMarkup("assets/review-loop.drawio", demoDiagram, { expectedRoot: "mxfile" });
await Promise.all([
  validatePng("assets/social-card.png", 1200, 630),
  validatePng("assets/review-loop-light.png", 1027, 523),
  validatePng("assets/review-loop-dark.png", 1038, 534),
]);

const requiredIndexPatterns = [
  [/<html[^>]+lang="en"/i, "index must declare lang=en"],
  [/<meta[^>]+name="description"/i, "index must have a description"],
  [new RegExp(`<link[^>]+rel="canonical"[^>]+href="${canonical.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"`, "i"), "index canonical URL is missing or wrong"],
  [/<meta[^>]+property="og:image"[^>]+\/drawio-diagrams\/assets\/social-card\.png/i, "Open Graph image must use the local PNG and project base path"],
  [/<a[^>]+class="skip-link"[^>]+href="#main"/i, "skip navigation link is missing"],
  [/<main[^>]+id="main"/i, "main landmark with id=main is missing"],
  [/<h1[\s>]/i, "page must contain an h1"],
  [/data-theme-toggle/i, "theme control hook is missing"],
  [/data-motion-toggle/i, "motion control hook is missing"],
  [/aria-live="polite"/i, "copy feedback live region is missing"],
  [/aria-labelledby="diagram-title diagram-description"/i, "architecture diagram needs an accessible title and description"],
  [/href="#comparison"/i, "comparison path is missing"],
  [/href="#install"/i, "install path is missing"],
  [/href="\/drawio-diagrams\/assets\/review-loop\.drawio"/i, "editable demo download is missing"],
  [/Next: v0\.4 release candidate/i, "release-candidate status is missing"],
  [/v0\.4 is not published yet/i, "published-version boundary is missing"],
  [/<dt>100<\/dt>/i, "100-scenario evidence count is missing"],
  [/<dt>243<\/dt>/i, "243-assertion evidence count is missing"],
  [/<dt>20<\/dt>/i, "20-visual-scenario evidence count is missing"],
  [/9f52925770334e9bd2794e40a7fa64c234e9f545/i, "competitor comparison must remain pinned to the audited revision"],
  [/12 neutral held-out tasks/i, "benchmark protocol must declare 12 neutral held-out tasks"],
  [/authored after both skill commits are frozen/i, "benchmark tasks must be authored after both commits are frozen"],
  [/3 trials per skill/i, "benchmark protocol must declare three trials per skill"],
  [/identical model and tools/i, "benchmark protocol must keep model and tools identical"],
  [/blind paired review/i, "benchmark protocol must declare blind paired review"],
  [/all artifacts published/i, "benchmark protocol must publish all artifacts"],
  [/No result yet/i, "benchmark status must not claim a completed result"],
];
for (const [pattern, message] of requiredIndexPatterns) {
  if (!pattern.test(index)) errors.push(message);
}

for (const [name, html] of [["index.html", index], ["404.html", notFound]]) {
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]));
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const target = match[1];
    if (target.startsWith("#")) {
      if (target.length > 1 && !ids.has(target.slice(1))) errors.push(`${name} has unresolved anchor ${target}`);
      continue;
    }
    if (/^(?:https?:|mailto:)/.test(target)) continue;
    if (!target.startsWith(basePath)) {
      errors.push(`${name} internal path does not use ${basePath}: ${target}`);
      continue;
    }
    const local = target.slice(basePath.length).split(/[?#]/, 1)[0] || "index.html";
    const normalized = local.endsWith("/") ? `${local}index.html` : local;
    if (!fileNames.has(normalized)) errors.push(`${name} references missing file: ${target}`);
  }
  for (const match of html.matchAll(/<a\b([^>]+)>/gi)) {
    if (/target="_blank"/.test(match[1]) && !/rel="[^"]*noopener[^"]*"/.test(match[1])) {
      errors.push(`${name} has target=_blank without rel=noopener`);
    }
  }
  for (const match of html.matchAll(/<button\b([^>]*)>/gi)) {
    if (!/type="button"/.test(match[1])) errors.push(`${name} has a button without type=button`);
  }
  for (const match of html.matchAll(/<img\b([^>]*)>/gi)) {
    if (!/\balt="[^"]*"/.test(match[1])) errors.push(`${name} has an image without alt text`);
  }
  if (/\b(?:href|src)="(?:javascript|data):/i.test(html)) errors.push(`${name} contains an unsafe navigational URL`);
}

for (const [name, contents] of text) {
  if (name.endsWith(".html") || name.endsWith(".css") || name.endsWith(".js")) {
    const forbiddenRuntime = [
      /<script[^>]+src="https?:/i,
      /<link[^>]+rel="stylesheet"[^>]+href="https?:/i,
      /@import\s+(?:url\()?['"]?https?:/i,
      /url\(['"]?https?:/i,
      /fetch\(['"]https?:/i,
    ];
    for (const pattern of forbiddenRuntime) {
      if (pattern.test(contents)) errors.push(`${name} contains an external runtime dependency`);
    }
  }
  if (name.endsWith(".svg")) {
    const externalAsset = /<(?:image|use)\b[^>]+\b(?:href|xlink:href)=["']https?:/i;
    if (externalAsset.test(contents)) errors.push(`${name} contains an external image or symbol reference`);
  }
  if (name.endsWith(".drawio")) {
    const externalImage = /\bimage=(?:https?:|https?%3A)/i;
    if (externalImage.test(contents)) errors.push(`${name} contains an external image reference`);
  }
}

const requiredCss = [
  [/:focus-visible/, "CSS needs visible keyboard focus"],
  [/@media\s*\(prefers-reduced-motion:\s*reduce\)/, "CSS must handle reduced motion"],
  [/\[data-theme="dark"\]/, "CSS dark theme is missing"],
  [/@media\s*\(max-width:\s*420px\)/, "CSS needs a small-screen breakpoint"],
  [/overflow-x:\s*hidden/, "CSS must guard against horizontal overflow"],
];
for (const [pattern, message] of requiredCss) {
  if (!pattern.test(css)) errors.push(message);
}

for (const [pattern, message] of [
  [/localStorage/, "theme preference is not persisted"],
  [/matchMedia\("\(prefers-color-scheme: dark\)"\)/, "system color preference is not detected"],
  [/matchMedia\("\(prefers-reduced-motion: reduce\)"\)/, "system motion preference is not detected"],
  [/navigator\.clipboard/, "copy-to-install behavior is missing"],
]) {
  if (!pattern.test(app)) errors.push(message);
}

try {
  const parsed = JSON.parse(manifest);
  if (parsed.start_url !== basePath) errors.push(`manifest start_url must be ${basePath}`);
  if (parsed.scope !== basePath) errors.push(`manifest scope must be ${basePath}`);
  if (!Array.isArray(parsed.icons) || !parsed.icons.some((icon) => icon.src === `${basePath}assets/mark.svg`)) {
    errors.push("manifest must reference the local mark asset");
  }
} catch {
  errors.push("site.webmanifest is not valid JSON");
}

if (!text.get("robots.txt")?.includes(`${canonical}sitemap.xml`)) errors.push("robots.txt sitemap URL is missing or wrong");
if (!text.get("sitemap.xml")?.includes(`<loc>${canonical}</loc>`)) errors.push("sitemap canonical location is missing or wrong");
if (!/<mxfile\b/.test(demoDiagram) || !/adaptiveColors="auto"/.test(demoDiagram)) {
  errors.push("editable demo must be uncompressed draw.io XML with adaptive colors");
}
if ((demoDiagram.match(/flowAnimation=1/g) ?? []).length !== 4) {
  errors.push("editable demo must animate exactly four directed process edges");
}

if (errors.length) {
  console.error(`Site validation failed with ${errors.length} error(s):`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}

console.log(`Site validation passed: ${fileNames.size} files, ${totalBytes} bytes, no external runtime dependencies.`);
