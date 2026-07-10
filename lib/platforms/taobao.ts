import type { FetchOptions, PlatformAdapter, PlatformFetchResult } from "./types";
import { asNumber, asText, emptyResult, errorResult, estimateProduct, keywordFor, missingEnv, signWithSecret } from "./shared";

const requiredEnv = ["TAOBAO_APP_KEY", "TAOBAO_APP_SECRET"];
const endpoint = "https://eco.taobao.com/router/rest";

type TaobaoMaterialItem = {
  item_id?: string | number;
  title?: string;
  zk_final_price?: string | number;
  volume?: string | number;
  shop_title?: string;
  item_url?: string;
  click_url?: string;
};

function normalizeItems(payload: unknown): TaobaoMaterialItem[] {
  const root = payload as {
    tbk_dg_material_optional_response?: {
      result_list?: { map_data?: TaobaoMaterialItem[] };
    };
  };

  return root.tbk_dg_material_optional_response?.result_list?.map_data ?? [];
}

export const taobaoAdapter: PlatformAdapter = {
  id: "taobao",
  name: "淘宝",
  method: "taobao.tbk.dg.material.optional",
  docsUrl: "https://developer.alibaba.com/docs/doc.htm?articleId=73&docType=1&treeId=1",
  requiredEnv,
  async fetchProducts(options: FetchOptions): Promise<PlatformFetchResult> {
    const missing = missingEnv(requiredEnv);
    if (missing.length) {
      return emptyResult(this.name, this.id, this.method, this.docsUrl, missing);
    }

    try {
      const params: Record<string, string | number | undefined> = {
        app_key: process.env.TAOBAO_APP_KEY,
        method: this.method,
        timestamp: new Date().toISOString().replace("T", " ").slice(0, 19),
        format: "json",
        v: "2.0",
        sign_method: "md5",
        q: keywordFor(options),
        page_no: 1,
        page_size: Math.min(options.limit, 100),
        sort: "total_sales_des",
        adzone_id: process.env.TAOBAO_ADZONE_ID,
      };
      params.sign = signWithSecret(params, process.env.TAOBAO_APP_SECRET ?? "");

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
        message: `已调用淘宝开放平台物料搜索，返回 ${items.length} 条。`,
        docsUrl: this.docsUrl,
        missingEnv: [],
        requestedAt: new Date().toISOString(),
        rawCount: items.length,
        products: items.slice(0, options.limit).map((item, index) =>
          estimateProduct({
            id: `taobao-${asText(String(item.item_id ?? ""), `${Date.now()}-${index}`)}`,
            sourceItemId: asText(String(item.item_id ?? ""), ""),
            title: asText(item.title, "淘宝 API 商品"),
            category: options.category,
            platform: this.name,
            sourceRank: index + 1,
            sourcePriceCny: asNumber(item.zk_final_price, 0),
            weeklySales: asNumber(item.volume, 0),
            supplier: asText(item.shop_title, "淘宝开放平台"),
            sourceUrl:
              item.item_url ||
              item.click_url ||
              (item.item_id ? `https://item.taobao.com/item.htm?id=${item.item_id}` : undefined),
            tags: ["淘宝客", "物料搜索"],
          }),
        ),
      };
    } catch (error) {
      return errorResult(this.name, this.id, this.method, this.docsUrl, error);
    }
  },
};
