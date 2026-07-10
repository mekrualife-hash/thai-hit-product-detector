import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function fetchPath(pathname) {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

async function render() {
  return fetchPath("/");
}

test("server-renders the product detector shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>泰国选品机会检测器<\/title>/i);
  assert.match(html, /Thailand Weekly Product Intelligence/);
  assert.match(html, /本周机会榜/);
  assert.match(html, /CSV/);
  assert.match(html, /抖音/);
  assert.match(html, /拼多多/);
  assert.match(html, /淘宝/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/i);
});

test("removes starter preview imports and metadata", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
  ]);

  assert.doesNotMatch(page, /_sites-preview|SkeletonPreview|codex-preview/);
  assert.doesNotMatch(layout, /Starter Project|codex-preview/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.match(packageJson, /thai-hit-product-detector/);
});

test("reports platform API connector status without credentials", async () => {
  const response = await fetchPath("/api/platform-products?platform=all&category=厨具&limit=5");
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^application\/json\b/i);

  const payload = await response.json();
  assert.equal(payload.results.length, 3);
  assert.deepEqual(
    payload.results.map((result) => result.platform).sort(),
    ["抖音", "拼多多", "淘宝"].sort(),
  );
  assert.ok(payload.results.every((result) => result.status === "missing_env"));
  assert.ok(payload.results.every((result) => result.method));
});
