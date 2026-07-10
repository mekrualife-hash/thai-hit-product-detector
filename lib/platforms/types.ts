export type PlatformName = "抖音" | "拼多多" | "淘宝";
export type CategoryName = "厨具" | "女装";
export type PlatformId = "douyin" | "pinduoduo" | "taobao";

export type ProductCandidate = {
  id: string;
  sourceItemId?: string;
  sourceUrl?: string;
  title: string;
  thaiName: string;
  category: CategoryName;
  platform: PlatformName;
  sourceRank: number;
  weeklySales: number;
  weeklyGrowth: number;
  viewsGrowth: number;
  sourcePriceCny: number;
  thaiMarketPriceThb: number;
  landedCostThb: number;
  contentHeat: number;
  thaiDemand: number;
  competition: number;
  risk: number;
  weightKg: number;
  leadTimeDays: number;
  supplier: string;
  sellPoints: string[];
  risks: string[];
  tags: string[];
};

export type FetchOptions = {
  category: CategoryName;
  keyword?: string;
  limit: number;
};

export type PlatformFetchResult = {
  platform: PlatformName;
  platformId: PlatformId;
  method: string;
  status: "ok" | "missing_env" | "error";
  message: string;
  docsUrl: string;
  missingEnv: string[];
  requestedAt: string;
  rawCount: number;
  products: ProductCandidate[];
};

export type PlatformAdapter = {
  id: PlatformId;
  name: PlatformName;
  method: string;
  docsUrl: string;
  requiredEnv: string[];
  fetchProducts(options: FetchOptions): Promise<PlatformFetchResult>;
};
