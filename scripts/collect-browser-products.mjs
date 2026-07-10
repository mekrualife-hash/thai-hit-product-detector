#!/usr/bin/env node
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const args = parseArgs(process.argv.slice(2));
const platform = args.platform || "taobao";
const category = args.category || "厨具";
const keyword = args.keyword || (category === "女装" ? "女装" : "厨房工具");
const limit = Number(args.limit || 60);
const port = Number(args.port || 9222);
const out = args.out || `data/collected-${platform}-${Date.now()}.csv`;
const waitMs = Number(args.wait || 12000);
const userDataDir = args.userDataDir || path.resolve(".browser-profile");
const targetUrl = args.url || defaultSearchUrl(platform, keyword);

if (!targetUrl) {
  exitWithUsage(`Unsupported platform: ${platform}`);
}

await mkdir(path.dirname(out), { recursive: true });
await mkdir(userDataDir, { recursive: true });

const chrome = args.chrome || findChrome();
if (!chrome) {
  exitWithUsage("Cannot find Chrome. Pass --chrome=/path/to/chrome.");
}

const chromeProcess = spawn(chrome, [
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${userDataDir}`,
  "--no-first-run",
  "--no-default-browser-check",
  targetUrl,
], {
  detached: true,
  stdio: "ignore",
});
chromeProcess.unref();

await waitForDebugPort(port);
const tab = await createTab(port, targetUrl);
const client = new CdpClient(tab.webSocketDebuggerUrl);
await client.connect();
await client.send("Page.enable");
await client.send("Runtime.enable");
await client.send("Page.navigate", { url: targetUrl });
await sleep(waitMs);
await autoScroll(client);
const items = await extractProducts(client, { platform, category, limit });
await client.close();

await writeFile(out, toCsv(items), "utf8");
console.log(`Collected ${items.length} products`);
console.log(out);

function parseArgs(values) {
  return values.reduce((acc, value) => {
    const match = value.match(/^--([^=]+)=(.*)$/);
    if (match) acc[match[1]] = match[2];
    return acc;
  }, {});
}

function defaultSearchUrl(source, q) {
  const encoded = encodeURIComponent(q);
  if (source === "taobao") return `https://s.taobao.com/search?q=${encoded}`;
  if (source === "pinduoduo") return `https://mobile.yangkeduo.com/search_result.html?search_key=${encoded}`;
  if (source === "douyin") return `https://www.douyin.com/search/${encoded}?type=general`;
  return "";
}

function findChrome() {
  const candidates = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium-browser",
    "/usr/bin/chromium",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ];

  return candidates.find((candidate) => existsSync(candidate)) ?? "";
}

async function waitForDebugPort(debugPort) {
  const started = Date.now();
  while (Date.now() - started < 30000) {
    try {
      const response = await fetch(`http://127.0.0.1:${debugPort}/json/version`);
      if (response.ok) return;
    } catch {
      // Chrome is still starting.
    }
    await sleep(500);
  }
  throw new Error(`Chrome did not expose remote debugging on port ${debugPort}.`);
}

async function createTab(debugPort, url) {
  const response = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(url)}`, {
    method: "PUT",
  });
  if (!response.ok) {
    throw new Error(`Unable to create Chrome tab: ${response.status}`);
  }
  return response.json();
}

async function autoScroll(client) {
  await client.send("Runtime.evaluate", {
    awaitPromise: true,
    expression: `
      new Promise((resolve) => {
        let step = 0;
        const timer = setInterval(() => {
          window.scrollBy(0, Math.max(600, window.innerHeight * 0.85));
          step += 1;
          if (step >= 8) {
            clearInterval(timer);
            setTimeout(resolve, 1200);
          }
        }, 900);
      })
    `,
  });
}

async function extractProducts(client, options) {
  const response = await client.send("Runtime.evaluate", {
    returnByValue: true,
    awaitPromise: true,
    expression: `(${browserExtractor.toString()})(${JSON.stringify(options)})`,
  });
  const value = response.result?.value;
  return Array.isArray(value) ? value : [];
}

function browserExtractor(options) {
  const platformLabel = {
    taobao: "淘宝",
    pinduoduo: "拼多多",
    douyin: "抖音",
  }[options.platform] || "淘宝";

  const linkPatterns = {
    taobao: [/item\.taobao\.com\/item\.htm/i, /detail\.tmall\.com\/item\.htm/i, /world\.taobao\.com\/item/i],
    pinduoduo: [/yangkeduo\.com\/goods\.html/i, /pinduoduo\.com\/goods/i, /mobile\.yangkeduo\.com/i],
    douyin: [/douyin\.com/i, /jinritemai\.com/i, /haohuo\.jinritemai\.com/i],
  }[options.platform] || [];

  const seen = new Set();
  const rows = [];

  for (const anchor of Array.from(document.querySelectorAll("a[href]"))) {
    const href = new URL(anchor.getAttribute("href") || "", location.href).href;
    if (!linkPatterns.some((pattern) => pattern.test(href))) continue;
    if (seen.has(href)) continue;

    const container = closestProductContainer(anchor);
    const text = compactText(container?.innerText || anchor.innerText || anchor.getAttribute("title") || "");
    const title = pickTitle(anchor, container, text);
    if (!title || title.length < 4) continue;

    const price = pickPrice(text);
    const itemId = pickItemId(href);
    seen.add(href);
    rows.push({
      id: `${options.platform}-${itemId || rows.length + 1}`,
      sourceItemId: itemId,
      sourceUrl: href,
      title,
      thaiName: "待生成泰语标题",
      category: options.category,
      platform: platformLabel,
      sourceRank: rows.length + 1,
      weeklySales: 0,
      weeklyGrowth: 0,
      viewsGrowth: 0,
      sourcePriceCny: price,
      thaiMarketPriceThb: Math.max(99, Math.round((price * 5.4 + 18) * 2.5)),
      landedCostThb: Math.max(18, Math.round(price * 5.4 + 18)),
      contentHeat: 58,
      thaiDemand: options.category === "女装" ? 82 : 78,
      competition: 60,
      risk: options.category === "女装" ? 50 : 38,
      weightKg: options.category === "女装" ? 0.28 : 0.18,
      leadTimeDays: 7,
      supplier: "浏览器自动采集",
      sellPoints: "页面可见商品;已采集普通商品链接;需要人工核价",
      risks: "页面结构可能变化;价格和销量需二次确认;不得绕过验证码或登录限制",
      tags: `${platformLabel};浏览器采集;普通商品链接`,
    });

    if (rows.length >= options.limit) break;
  }

  return rows;

  function closestProductContainer(element) {
    let current = element;
    for (let depth = 0; current && depth < 5; depth += 1) {
      const text = compactText(current.innerText || "");
      if (text.length > 20 && text.length < 900) return current;
      current = current.parentElement;
    }
    return element;
  }

  function compactText(value) {
    return value.replace(/\\s+/g, " ").trim();
  }

  function pickTitle(anchor, container, text) {
    const explicit =
      anchor.getAttribute("title") ||
      anchor.getAttribute("aria-label") ||
      container?.querySelector("img[alt]")?.getAttribute("alt") ||
      anchor.innerText;
    const clean = compactText(explicit || "");
    if (clean.length >= 4 && clean.length <= 120) return clean;
    return text.split(/[¥￥$฿]|已售|付款|评价|评论|\\d+\\.\\d{1,2}/)[0].trim().slice(0, 120);
  }

  function pickPrice(text) {
    const match = text.match(/[¥￥]\\s*(\\d+(?:\\.\\d+)?)/) || text.match(/(?:CNY|RMB)\\s*(\\d+(?:\\.\\d+)?)/i);
    return match ? Number(match[1]) : 0;
  }

  function pickItemId(url) {
    const parsed = new URL(url);
    return (
      parsed.searchParams.get("id") ||
      parsed.searchParams.get("itemId") ||
      parsed.searchParams.get("goods_id") ||
      parsed.searchParams.get("product_id") ||
      parsed.pathname.match(/(\\d{6,})/)?.[1] ||
      ""
    );
  }
}

function toCsv(items) {
  const headers = [
    "title",
    "thaiName",
    "category",
    "platform",
    "sourceRank",
    "sourceItemId",
    "sourceUrl",
    "weeklySales",
    "weeklyGrowth",
    "viewsGrowth",
    "sourcePriceCny",
    "thaiMarketPriceThb",
    "landedCostThb",
    "contentHeat",
    "thaiDemand",
    "competition",
    "risk",
    "weightKg",
    "leadTimeDays",
    "supplier",
    "sellPoints",
    "risks",
    "tags",
  ];

  return [
    headers.join(","),
    ...items.map((item) => headers.map((header) => csvEscape(item[header] ?? "")).join(",")),
  ].join(os.EOL);
}

function csvEscape(value) {
  const text = Array.isArray(value) ? value.join(";") : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function exitWithUsage(message) {
  console.error(message);
  console.error("Usage: npm run collect:browser -- --platform=taobao --category=厨具 --keyword=厨房工具");
  console.error("Optional: --url=https://... --out=data/collected.csv --limit=80 --wait=15000");
  process.exit(1);
}

class CdpClient {
  constructor(url) {
    this.url = url;
    this.id = 0;
    this.pending = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      this.socket = new WebSocket(this.url);
      this.socket.addEventListener("open", resolve, { once: true });
      this.socket.addEventListener("error", reject, { once: true });
      this.socket.addEventListener("message", (event) => {
        const message = JSON.parse(event.data);
        if (message.id && this.pending.has(message.id)) {
          const { resolve: resolvePending, reject: rejectPending } = this.pending.get(message.id);
          this.pending.delete(message.id);
          if (message.error) rejectPending(new Error(message.error.message));
          else resolvePending(message.result ?? {});
        }
      });
    });
  }

  send(method, params = {}) {
    this.id += 1;
    const id = this.id;
    this.socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`CDP timeout: ${method}`));
        }
      }, 30000);
    });
  }

  close() {
    this.socket?.close();
  }
}
