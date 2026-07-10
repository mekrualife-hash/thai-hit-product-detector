import type { FetchOptions, PlatformAdapter, PlatformFetchResult } from "./types";
import { asNumber, asText, emptyResult, errorResult, estimateProduct, keywordFor, missingEnv, signWithSecret } from "./shared";

const requiredEnv = ["PDD_CLIENT_ID", "PDD_CLIENT_SECRET"];
const endpoint = "https://gw-api.pinduoduo.com/api/router";

type PddGoods = {
  goods_id?: string | number;
  goods_sign?: string;
  goods_name?: string;
  min_group_price?: string | number;
  sales_tip?: string | number;
  merchant_name?: string;
  goods_desc?: string;
  goods_url?: string;
  mobile_url?: string;
  short_url?: string;
};

function normalizeItems(payload: unknown): PddGoods[] {
  const root = payload as {
    goods_search_response?: { goods_list?: PddGoods[] };
  };

  return root.goods_search_response?.goods_list ?? [];
}

export const pinduoduoAdapter: PlatformAdapter = {
  id: "pinduoduo",
  name: "拼多多",
  method: "pdd.ddk.goods.search",
  docsUrl: "https://open.pinduoduo.com/",
  requiredEnv,
  async fetchProducts(options: FetchOptions): Promise<PlatformFetchResult> {
    const missing = missingEnv(requiredEnv);
    if (missing.length) {
      return emptyResult(this.name, this.id, this.method, this.docsUrl, missing);
    }

    try {
      const params: Record<string, string | number | undefined> = {
        type: this.method,
        client_id: process.env.PDD_CLIENT_ID,
        data_type: "JSON",
        timestamp: Math.floor(Date.now() / 1000),
        keyword: keywordFor(options),
        page: 1,
        page_size: Math.min(options.limit, 100),
        sort_type: 6,
        pid: process.env.PDD_PID,
      };
      params.sign = signWithSecret(params, process.env.PDD_CLIENT_SECRET ?? "");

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
        message: `已调用拼多多多多进宝商品搜索，返回 ${items.length} 条。`,
        docsUrl: this.docsUrl,
        missingEnv: [],
        requestedAt: new Date().toISOString(),
        rawCount: items.length,
        products: items.slice(0, options.limit).map((item, index) =>
          estimateProduct({
            id: `pdd-${asText(item.goods_sign ?? String(item.goods_id ?? ""), `${Date.now()}-${index}`)}`,
            sourceItemId: asText(String(item.goods_id ?? item.goods_sign ?? ""), ""),
            title: asText(item.goods_name, "拼多多 API 商品"),
            category: options.category,
            platform: this.name,
            sourceRank: index + 1,
            sourcePriceCny: asNumber(item.min_group_price, 0) / 100,
            weeklySales: asNumber(item.sales_tip, 0),
            supplier: asText(item.merchant_name, "拼多多开放平台"),
            sourceUrl:
              item.goods_url ||
              item.mobile_url ||
              item.short_url ||
              (item.goods_id ? `https://mobile.yangkeduo.com/goods.html?goods_id=${item.goods_id}` : undefined),
            tags: ["多多进宝", "销量排序"],
          }),
        ),
      };
    } catch (error) {
      return errorResult(this.name, this.id, this.method, this.docsUrl, error);
    }
  },
};
