import { NextResponse } from "next/server";
import { getAdapters } from "@/lib/platforms";
import type { CategoryName, PlatformId } from "@/lib/platforms/types";

export const dynamic = "force-dynamic";

const validPlatforms = new Set(["all", "douyin", "pinduoduo", "taobao"]);
const validCategories = new Set(["厨具", "女装"]);

export async function GET(request: Request) {
  const url = new URL(request.url);
  const platformParam = url.searchParams.get("platform") ?? "all";
  const categoryParam = url.searchParams.get("category") ?? "厨具";
  const keyword = url.searchParams.get("keyword") ?? undefined;
  const limit = Math.min(Math.max(Number(url.searchParams.get("limit") ?? 20), 1), 100);

  const platform = validPlatforms.has(platformParam) ? (platformParam as PlatformId | "all") : "all";
  const category = validCategories.has(categoryParam) ? (categoryParam as CategoryName) : "厨具";
  const adapters = getAdapters(platform);
  const results = await Promise.all(adapters.map((adapter) => adapter.fetchProducts({ category, keyword, limit })));
  const products = results.flatMap((result) => result.products);

  return NextResponse.json({
    requestedAt: new Date().toISOString(),
    platform,
    category,
    keyword: keyword ?? null,
    products,
    results,
  });
}
