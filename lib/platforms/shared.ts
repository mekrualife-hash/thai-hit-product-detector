import { createHash } from "node:crypto";
import type { CategoryName, FetchOptions, PlatformFetchResult, PlatformId, PlatformName, ProductCandidate } from "./types";

export const categoryKeywords: Record<CategoryName, string[]> = {
  厨具: ["厨房工具", "厨具", "收纳", "切菜", "空气炸锅"],
  女装: ["女装", "防晒衣", "连衣裙", "阔腿裤", "通勤"],
};

export function keywordFor(options: FetchOptions) {
  return options.keyword?.trim() || categoryKeywords[options.category][0];
}

export function missingEnv(keys: string[]) {
  return keys.filter((key) => !process.env[key]?.trim());
}

export function emptyResult(
  platform: PlatformName,
  platformId: PlatformId,
  method: string,
  docsUrl: string,
  requiredEnv: string[],
  message?: string,
): PlatformFetchResult {
  return {
    platform,
    platformId,
    method,
    status: "missing_env",
    message: message ?? `未配置 ${requiredEnv.join(", ")}，无法调用官方 API。`,
    docsUrl,
    missingEnv: requiredEnv,
    requestedAt: new Date().toISOString(),
    rawCount: 0,
    products: [],
  };
}

export function errorResult(
  platform: PlatformName,
  platformId: PlatformId,
  method: string,
  docsUrl: string,
  error: unknown,
): PlatformFetchResult {
  return {
    platform,
    platformId,
    method,
    status: "error",
    message: error instanceof Error ? error.message : String(error),
    docsUrl,
    missingEnv: [],
    requestedAt: new Date().toISOString(),
    rawCount: 0,
    products: [],
  };
}

export function md5Upper(input: string) {
  return createHash("md5").update(input, "utf8").digest("hex").toUpperCase();
}

export function signWithSecret(params: Record<string, string | number | undefined>, secret: string) {
  const payload = Object.keys(params)
    .filter((key) => key !== "sign" && params[key] !== undefined && params[key] !== "")
    .sort()
    .map((key) => `${key}${params[key]}`)
    .join("");

  return md5Upper(`${secret}${payload}${secret}`);
}

export function asNumber(value: unknown, fallback = 0) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/[^\d.-]/g, ""));
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function asText(value: unknown, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function estimateProduct(input: {
  id: string;
  sourceItemId?: string;
  title: string;
  category: CategoryName;
  platform: PlatformName;
  sourceRank: number;
  sourcePriceCny: number;
  weeklySales?: number;
  supplier?: string;
  sourceUrl?: string;
  tags?: string[];
  risk?: number;
}): ProductCandidate {
  const weeklySales = input.weeklySales ?? 0;
  const heat = Math.min(92, Math.max(45, Math.round(Math.log10(weeklySales + 10) * 18)));
  const landedCostThb = Math.max(18, Math.round(input.sourcePriceCny * 5.4 + 18));
  const thaiMarketPriceThb = Math.max(99, Math.round(landedCostThb * 2.55));

  return {
    id: input.id,
    sourceItemId: input.sourceItemId,
    sourceUrl: input.sourceUrl,
    title: input.title,
    thaiName: "待生成泰语标题",
    category: input.category,
    platform: input.platform,
    sourceRank: input.sourceRank,
    weeklySales,
    weeklyGrowth: 0,
    viewsGrowth: 0,
    sourcePriceCny: input.sourcePriceCny,
    thaiMarketPriceThb,
    landedCostThb,
    contentHeat: heat,
    thaiDemand: input.category === "厨具" ? 78 : 82,
    competition: input.platform === "拼多多" ? 66 : 58,
    risk: input.risk ?? (input.category === "女装" ? 48 : 36),
    weightKg: input.category === "女装" ? 0.28 : 0.18,
    leadTimeDays: 7,
    supplier: input.supplier ?? `${input.platform} 官方 API`,
    sellPoints: ["官方 API 拉取", "需要结合泰国竞品价格复核", "适合进入小样评估池"],
    risks: ["官方接口不等于全网实时爆品榜", "销量/热度字段依平台授权和返回字段而定"],
    tags: [input.platform, input.category, ...(input.tags ?? [])],
  };
}
