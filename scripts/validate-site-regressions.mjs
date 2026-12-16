import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

import assert from "node:assert/strict";
import vm from "node:vm";

const app = await readFile(new URL("../site/app.js", import.meta.url), "utf8");
for (const outcome of [false, new Error("blocked"), true]) {
  const marker = {};
  const feedback = {};
  const media = { matches: false, addEventListener() {} };
  let click;
  let attached = false;
  const button = {
    dataset: { copy: "fixture command" },
    classList: { add() {} },
    querySelector() { return marker; },
    addEventListener(_, handler) { click = handler; },
  };
  const field = {
    style: {}, setAttribute() {}, select() {},
    remove() { attached = false; },
  };
  const document = {
    documentElement: { dataset: {}, style: {}, classList: { toggle() {} } },
    querySelector(selector) { return selector === "[data-copy-feedback]" ? feedback : null; },
    querySelectorAll() { return [button]; },
    createElement() { return field; },
    body: { append() { attached = true; } },
    execCommand() { if (outcome instanceof Error) throw outcome; return outcome; },
  };
  vm.runInNewContext(app, { document, navigator: {},
    window: { matchMedia: () => media, setTimeout() {} } });
  await click();
  assert.equal(marker.textContent === "Copied", outcome === true, "copy fallback must report rejection");
  assert.equal(attached, false, "copy fallback must remove its field even on rejection");
}

const root = resolve(import.meta.dirname, "..");
const source = resolve(root, "site");
const validator = resolve(root, "scripts/validate-site.mjs");
const temporary = await mkdtemp(join(tmpdir(), "drawio-site-validator-"));

async function assertRejected(name, mutate, expectedMessage) {
  const fixture = resolve(temporary, name);
  await cp(source, fixture, { recursive: true });
  await mutate(fixture);
  const result = spawnSync(process.execPath, [validator, fixture], {
    cwd: root,
    encoding: "utf8",
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  if (result.status === 0) throw new Error(`${name}: malformed site unexpectedly passed\n${output}`);
  if (!output.includes(expectedMessage)) {
    throw new Error(`${name}: expected ${JSON.stringify(expectedMessage)}\n${output}`);
  }
}

try {
  await assertRejected(
    "broken-html",
    async (fixture) => {
      const file = resolve(fixture, "index.html");
      const html = await readFile(file, "utf8");
      await writeFile(file, html.replace("</main>", "</div>"), "utf8");
    },
    "mismatched closing tag",
  );

  await assertRejected(
    "broken-drawio",
    async (fixture) => {
      const file = resolve(fixture, "assets/review-loop.drawio");
      const xml = await readFile(file, "utf8");
      await writeFile(file, xml.replace("</mxfile>", "</diagram>"), "utf8");
    },
    "mismatched closing tag",
  );

  await assertRejected(
    "broken-png",
    async (fixture) => {
      const file = resolve(fixture, "assets/review-loop-dark.png");
      const png = await readFile(file);
      png[0] = 0;
      await writeFile(file, png);
    },
    "is not a valid PNG header",
  );

  await assertRejected(
    "external-svg-reference",
    async (fixture) => {
      const file = resolve(fixture, "assets/mark.svg");
      const svg = await readFile(file, "utf8");
      await writeFile(file, svg.replace("</svg>", '<use href="https://example.com/mark.svg#icon"/></svg>'), "utf8");
    },
    "contains an external image or symbol reference",
  );

  await assertRejected(
    "external-drawio-image",
    async (fixture) => {
      const file = resolve(fixture, "assets/review-loop.drawio");
      const xml = await readFile(file, "utf8");
      await writeFile(file, xml.replace("dataRole=annotation;", "image=https%3A%2F%2Fexample.com%2Fmark.svg;dataRole=annotation;"), "utf8");
    },
    "contains an external image reference",
  );

  console.log("Site validator regression checks passed.");
} finally {
  await rm(temporary, { recursive: true, force: true });
}
