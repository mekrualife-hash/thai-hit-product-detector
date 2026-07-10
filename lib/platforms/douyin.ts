import type { FetchOptions, PlatformAdapter, PlatformFetchResult } from "./types";
import { asNumber, asText, emptyResult, errorResult, estimateProduct, missingEnv, signWithSecret } from "./shared";

const requiredEnv = ["DOUYIN_APP_KEY", "DOUYIN_APP_SECRET", "DOUYIN_ACCESS_TOKEN"];
const endpoint = "https://openapi-fxg.jinritemai.com/product/listV2";

type DouyinProduct = {
  product_id?: string | number;
  product_id_str?: string;
  name?: string;
  title?: string;
  price?: string | number;
  sell_num?: string | number;
  shop_name?: string;
  product_url?: string;
  detail_url?: string;
  share_url?: string;
  url?: string;
};

function normalizeItems(payload: unknown): DouyinProduct[] {
  const root = payload as {
    data?: {
      data?: DouyinProduct[];
      list?: DouyinProduct[];
      products?: DouyinProduct[];
    };
  };

  return root.data?.data ?? root.data?.list ?? root.data?.products ?? [];
}

export const douyinAdapter: PlatformAdapter = {
  id: "douyin",
  name: "抖音",
  method: "product.listV2",
  docsUrl: "https://op.jinritemai.com/docs/api-docs",
  requiredEnv,
  async fetchProducts(options: FetchOptions): Promise<PlatformFetchResult> {
    const missing = missingEnv(requiredEnv);
    if (missing.length) {
      return emptyResult(
        this.name,
        this.id,
        this.method,
        this.docsUrl,
        missing,
        "未配置抖店应用和店铺 access token。抖店官方商品接口偏授权店铺商品列表，不提供全网实时爆品榜。",
      );
    }

    try {
      const paramJson = JSON.stringify({
        page: 0,
        size: Math.min(options.limit, 50),
      });
      const params: Record<string, string | number | undefined> = {
        app_key: process.env.DOUYIN_APP_KEY,
        access_token: process.env.DOUYIN_ACCESS_TOKEN,
        method: this.method,
        timestamp: Math.floor(Date.now() / 1000),
        v: "2",
        sign_method: "md5",
        param_json: paramJson,
      };
      params.sign = signWithSecret(params, process.env.DOUYIN_APP_SECRET ?? "");

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded;charset=UTF-8" },
        body: new URLSearchParams(params as Record<string, string>).toString(),
      });
      const json = await response.json();
      const items = normalizeItems(json);

      return {
        platform: this.name,
        platformId: this.id,
        method: this.method,
        status: "ok",
        message: `已调用抖店授权店铺商品列表，返回 ${items.length} 条。`,
        docsUrl: this.docsUrl,
        missingEnv: [],
        requestedAt: new Date().toISOString(),
        rawCount: items.length,
        products: items.slice(0, options.limit).map((item, index) =>
          estimateProduct({
            id: `douyin-${asText(item.product_id_str ?? String(item.product_id ?? ""), `${Date.now()}-${index}`)}`,
            sourceItemId: asText(item.product_id_str ?? String(item.product_id ?? ""), ""),
            title: asText(item.name ?? item.title, "抖店 API 商品"),
            category: options.category,
            platform: this.name,
            sourceRank: index + 1,
            sourcePriceCny: asNumber(item.price, 0) / 100,
            weeklySales: asNumber(item.sell_num, 0),
            supplier: asText(item.shop_name, "抖店开放平台"),
            sourceUrl: item.product_url || item.detail_url || item.share_url || item.url,
            tags: ["授权店铺商品", "非全网榜单"],
            risk: options.category === "女装" ? 50 : 42,
          }),
        ),
      };
    } catch (error) {
      return errorResult(this.name, this.id, this.method, this.docsUrl, error);
    }
  },
};
