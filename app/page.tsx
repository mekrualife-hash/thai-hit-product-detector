"use client";

import { useMemo, useRef, useState } from "react";

type Platform = "抖音" | "拼多多" | "淘宝";
type Category = "厨具" | "女装";
type Action = "立即测试" | "小批量验证" | "观察一周" | "先排风险" | "放弃";

type Product = {
  id: string;
  sourceItemId?: string;
  sourceUrl?: string;
  title: string;
  thaiName: string;
  category: Category;
  platform: Platform;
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

type RankedProduct = Product & {
  score: number;
  marginPct: number;
  action: Action;
  signal: string;
};

type PlatformApiResult = {
  platform: Platform;
  platformId: "douyin" | "pinduoduo" | "taobao";
  method: string;
  status: "ok" | "missing_env" | "error";
  message: string;
  docsUrl: string;
  missingEnv: string[];
  rawCount: number;
  products: Product[];
};

const sampleProducts: Product[] = [
  {
    id: "dy-kitchen-001",
    title: "可调节不锈钢切菜护手器",
    thaiName: "ที่กันนิ้วสแตนเลสปรับได้",
    category: "厨具",
    platform: "抖音",
    sourceRank: 3,
    weeklySales: 48600,
    weeklyGrowth: 138,
    viewsGrowth: 212,
    sourcePriceCny: 8.9,
    thaiMarketPriceThb: 189,
    landedCostThb: 58,
    contentHeat: 92,
    thaiDemand: 81,
    competition: 28,
    risk: 18,
    weightKg: 0.08,
    leadTimeDays: 5,
    supplier: "义乌小厨具源头厂",
    sellPoints: ["切菜防割手", "短视频演示强", "轻小件低运费"],
    risks: ["需检查边缘打磨", "包装要有泰语安全提示"],
    tags: ["防割", "厨房小工具", "视频演示"],
  },
  {
    id: "pdd-kitchen-002",
    title: "免打孔锅盖砧板收纳架",
    thaiName: "ชั้นวางฝาหม้อและเขียงแบบไม่ต้องเจาะ",
    category: "厨具",
    platform: "拼多多",
    sourceRank: 9,
    weeklySales: 73200,
    weeklyGrowth: 82,
    viewsGrowth: 96,
    sourcePriceCny: 5.7,
    thaiMarketPriceThb: 159,
    landedCostThb: 49,
    contentHeat: 74,
    thaiDemand: 88,
    competition: 42,
    risk: 21,
    weightKg: 0.18,
    leadTimeDays: 4,
    supplier: "台州塑料家居工厂",
    sellPoints: ["解决厨房台面乱", "无需打孔", "适合小户型"],
    risks: ["胶贴承重需验证", "高温油烟环境下寿命要测试"],
    tags: ["收纳", "免打孔", "租房"],
  },
  {
    id: "tb-women-003",
    title: "冰丝防晒短开衫",
    thaiName: "เสื้อคลุมกันแดดผ้าเย็น",
    category: "女装",
    platform: "淘宝",
    sourceRank: 14,
    weeklySales: 28500,
    weeklyGrowth: 126,
    viewsGrowth: 174,
    sourcePriceCny: 24.8,
    thaiMarketPriceThb: 399,
    landedCostThb: 148,
    contentHeat: 85,
    thaiDemand: 91,
    competition: 51,
    risk: 38,
    weightKg: 0.22,
    leadTimeDays: 6,
    supplier: "广州十三行供应链",
    sellPoints: ["适合泰国强日晒", "轻薄显瘦", "可做多色矩阵"],
    risks: ["尺码表要本地化", "白色透感需实拍确认"],
    tags: ["防晒", "通勤", "冰丝"],
  },
  {
    id: "dy-women-004",
    title: "高腰垂感阔腿裤",
    thaiName: "กางเกงขากว้างเอวสูงผ้าทิ้งตัว",
    category: "女装",
    platform: "抖音",
    sourceRank: 5,
    weeklySales: 39100,
    weeklyGrowth: 94,
    viewsGrowth: 155,
    sourcePriceCny: 31.5,
    thaiMarketPriceThb: 459,
    landedCostThb: 188,
    contentHeat: 88,
    thaiDemand: 78,
    competition: 64,
    risk: 46,
    weightKg: 0.34,
    leadTimeDays: 7,
    supplier: "杭州女裤档口",
    sellPoints: ["显腿长", "直播试穿转化强", "适合办公室与通勤"],
    risks: ["版型差异会拉高退货", "深色掉色情况要抽检"],
    tags: ["阔腿裤", "高腰", "通勤"],
  },
  {
    id: "pdd-kitchen-005",
    title: "手压式蒜泥拉蒜器",
    thaiName: "เครื่องบดกระเทียมแบบกดมือ",
    category: "厨具",
    platform: "拼多多",
    sourceRank: 2,
    weeklySales: 91600,
    weeklyGrowth: 61,
    viewsGrowth: 88,
    sourcePriceCny: 6.2,
    thaiMarketPriceThb: 129,
    landedCostThb: 47,
    contentHeat: 79,
    thaiDemand: 94,
    competition: 73,
    risk: 33,
    weightKg: 0.16,
    leadTimeDays: 4,
    supplier: "揭阳厨房用品厂",
    sellPoints: ["泰餐高频使用大蒜辣椒", "低价易冲量", "短视频一秒看懂"],
    risks: ["同质化严重", "刀片材质和清洗安全要确认"],
    tags: ["蒜泥", "泰餐", "低客单"],
  },
  {
    id: "tb-women-006",
    title: "法式碎花吊带连衣裙",
    thaiName: "เดรสสายเดี่ยวลายดอกสไตล์ฝรั่งเศส",
    category: "女装",
    platform: "淘宝",
    sourceRank: 21,
    weeklySales: 18400,
    weeklyGrowth: 74,
    viewsGrowth: 132,
    sourcePriceCny: 36.9,
    thaiMarketPriceThb: 529,
    landedCostThb: 218,
    contentHeat: 82,
    thaiDemand: 84,
    competition: 69,
    risk: 57,
    weightKg: 0.29,
    leadTimeDays: 8,
    supplier: "广州沙河连衣裙供应商",
    sellPoints: ["适合度假场景", "适合泰国气候", "图片内容好做"],
    risks: ["花型容易撞款", "吊带尺码和胸围容错低"],
    tags: ["连衣裙", "度假", "碎花"],
  },
  {
    id: "dy-kitchen-007",
    title: "硅胶空气炸锅垫",
    thaiName: "ถาดซิลิโคนสำหรับหม้อทอดไร้น้ำมัน",
    category: "厨具",
    platform: "抖音",
    sourceRank: 7,
    weeklySales: 55200,
    weeklyGrowth: 69,
    viewsGrowth: 104,
    sourcePriceCny: 7.4,
    thaiMarketPriceThb: 169,
    landedCostThb: 62,
    contentHeat: 73,
    thaiDemand: 76,
    competition: 58,
    risk: 62,
    weightKg: 0.12,
    leadTimeDays: 5,
    supplier: "东莞硅胶制品厂",
    sellPoints: ["空气炸锅配件复购强", "清洗前后对比明显", "颜色款式多"],
    risks: ["食品接触材料合规要确认", "低价硅胶异味风险"],
    tags: ["空气炸锅", "硅胶", "清洁"],
  },
  {
    id: "pdd-women-008",
    title: "无钢圈薄杯小背心内衣",
    thaiName: "เสื้อชั้นในไร้โครงแบบบาง",
    category: "女装",
    platform: "拼多多",
    sourceRank: 11,
    weeklySales: 67100,
    weeklyGrowth: 45,
    viewsGrowth: 67,
    sourcePriceCny: 11.9,
    thaiMarketPriceThb: 199,
    landedCostThb: 82,
    contentHeat: 68,
    thaiDemand: 89,
    competition: 76,
    risk: 72,
    weightKg: 0.09,
    leadTimeDays: 6,
    supplier: "汕头内衣供应链",
    sellPoints: ["热带气候刚需", "轻小件", "组合装提高客单"],
    risks: ["尺码/肤感退货高", "内容审核和模特素材要谨慎"],
    tags: ["内衣", "无钢圈", "轻薄"],
  },
];

const categoryOptions: Array<"全部" | Category> = ["全部", "厨具", "女装"];
const platformOptions: Array<"全部" | Platform> = ["全部", "抖音", "拼多多", "淘宝"];
const actionOptions: Array<"全部" | Action> = [
  "全部",
  "立即测试",
  "小批量验证",
  "观察一周",
  "先排风险",
  "放弃",
];

function clamp(value: number, min = 0, max = 100) {
  return Math.min(max, Math.max(min, value));
}

function calculateMargin(product: Product) {
  if (product.thaiMarketPriceThb <= 0) return 0;
  return ((product.thaiMarketPriceThb - product.landedCostThb) / product.thaiMarketPriceThb) * 100;
}

function rankProduct(product: Product): RankedProduct {
  const marginPct = calculateMargin(product);
  const growthScore = clamp(product.weeklyGrowth * 0.22 + product.viewsGrowth * 0.12, 0, 32);
  const demandScore = clamp(product.thaiDemand * 0.18 + product.contentHeat * 0.15, 0, 32);
  const marginScore = clamp((marginPct - 18) * 0.75, 0, 30);
  const supplyScore = clamp(16 - product.leadTimeDays * 0.8 - product.weightKg * 5, 0, 16);
  const penalty = product.competition * 0.16 + product.risk * 0.22;
  const score = Math.round(clamp(24 + growthScore + demandScore + marginScore + supplyScore - penalty));

  let action: Action = "放弃";
  if (product.risk >= 68) {
    action = "先排风险";
  } else if (score >= 82 && marginPct >= 38) {
    action = "立即测试";
  } else if (score >= 70) {
    action = "小批量验证";
  } else if (score >= 58) {
    action = "观察一周";
  }

  const signal =
    product.weeklyGrowth >= 110
      ? "中国热度急升"
      : product.thaiDemand >= 88
        ? "泰国需求强"
        : product.contentHeat >= 82
          ? "内容转化强"
          : marginPct >= 55
            ? "利润空间高"
            : "保持观察";

  return {
    ...product,
    score,
    marginPct,
    action,
    signal,
  };
}

function formatCompact(value: number) {
  return new Intl.NumberFormat("zh-CN", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

function formatThb(value: number) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCny(value: number) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 1,
  }).format(value);
}

function parseCsvLine(line: string) {
  const values: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      values.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  values.push(current.trim());
  return values;
}

function normalizeHeader(header: string) {
  return header.trim().toLowerCase().replace(/[\s_-]+/g, "");
}

function parseNumber(value: string | undefined, fallback = 0) {
  if (!value) return fallback;
  const parsed = Number(value.replace(/[%¥฿,，]/g, "").trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}

function normalizeCategory(value: string | undefined): Category {
  const text = value?.trim().toLowerCase() ?? "";
  if (text.includes("女") || text.includes("women") || text.includes("fashion")) return "女装";
  return "厨具";
}

function normalizePlatform(value: string | undefined): Platform {
  const text = value?.trim().toLowerCase() ?? "";
  if (text.includes("拼") || text.includes("pdd") || text.includes("pinduoduo")) return "拼多多";
  if (text.includes("淘") || text.includes("天猫") || text.includes("taobao") || text.includes("tmall")) return "淘宝";
  return "抖音";
}

function splitList(value: string | undefined, fallback: string[]) {
  if (!value) return fallback;
  const parts = value
    .split(/[;；|]/)
    .map((item) => item.trim())
    .filter(Boolean);
  return parts.length ? parts : fallback;
}

function pick(row: Record<string, string>, keys: string[]) {
  for (const key of keys) {
    const value = row[normalizeHeader(key)];
    if (value) return value;
  }
  return "";
}

function parseProductsCsv(text: string): Product[] {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map(normalizeHeader);

  return lines.slice(1).map((line, index) => {
    const values = parseCsvLine(line);
    const row = headers.reduce<Record<string, string>>((acc, header, headerIndex) => {
      acc[header] = values[headerIndex] ?? "";
      return acc;
    }, {});

    const category = normalizeCategory(pick(row, ["category", "类目", "品类"]));
    const platform = normalizePlatform(pick(row, ["platform", "平台", "source"]));
    const title = pick(row, ["title", "商品", "商品名", "product", "name"]) || `导入商品 ${index + 1}`;

    return {
      id: `csv-${Date.now()}-${index}`,
      sourceItemId: pick(row, ["sourceItemId", "itemId", "goodsId", "productId", "商品ID", "商品id"]),
      sourceUrl: pick(row, ["sourceUrl", "productUrl", "itemUrl", "goodsUrl", "商品链接", "产品链接", "链接"]),
      title,
      thaiName: pick(row, ["thaiName", "thai_name", "泰语名", "泰文标题"]) || "待生成泰语标题",
      category,
      platform,
      sourceRank: parseNumber(pick(row, ["sourceRank", "rank", "榜单排名", "排名"]), index + 1),
      weeklySales: parseNumber(pick(row, ["weeklySales", "销量", "周销量", "sales"]), 0),
      weeklyGrowth: parseNumber(pick(row, ["weeklyGrowth", "周增长", "增长率", "growth"]), 0),
      viewsGrowth: parseNumber(pick(row, ["viewsGrowth", "播放增长", "内容增长", "viewGrowth"]), 0),
      sourcePriceCny: parseNumber(pick(row, ["sourcePriceCny", "采购价", "中国采购价", "priceCny"]), 0),
      thaiMarketPriceThb: parseNumber(pick(row, ["thaiMarketPriceThb", "泰国售价", "泰国市场价", "priceThb"]), 0),
      landedCostThb: parseNumber(pick(row, ["landedCostThb", "到岸成本", "总成本", "costThb"]), 0),
      contentHeat: parseNumber(pick(row, ["contentHeat", "内容热度", "heat"]), 50),
      thaiDemand: parseNumber(pick(row, ["thaiDemand", "泰国需求", "demand"]), 50),
      competition: parseNumber(pick(row, ["competition", "竞争强度", "竞争"]), 50),
      risk: parseNumber(pick(row, ["risk", "风险", "riskScore"]), 30),
      weightKg: parseNumber(pick(row, ["weightKg", "重量kg", "重量"]), 0.2),
      leadTimeDays: parseNumber(pick(row, ["leadTimeDays", "备货天数", "交期"]), 7),
      supplier: pick(row, ["supplier", "供应商", "工厂"]) || "待确认供应商",
      sellPoints: splitList(pick(row, ["sellPoints", "卖点", "sellingPoints"]), ["需要补充卖点"]),
      risks: splitList(pick(row, ["risks", "风险点", "riskNotes"]), ["需要人工复核"]),
      tags: splitList(pick(row, ["tags", "标签"]), [category, platform]),
    };
  });
}

function buildCsv(rows: RankedProduct[]) {
  const headers = [
    "score",
    "action",
    "category",
    "platform",
    "title",
    "thaiName",
    "sourceItemId",
    "sourceUrl",
    "weeklySales",
    "weeklyGrowth",
    "viewsGrowth",
    "sourcePriceCny",
    "thaiMarketPriceThb",
    "landedCostThb",
    "marginPct",
    "risk",
    "signal",
  ];

  const escape = (value: string | number) => {
    const text = String(value);
    return text.includes(",") || text.includes('"') || text.includes("\n")
      ? `"${text.replace(/"/g, '""')}"`
      : text;
  };

  return [
    headers.join(","),
    ...rows.map((row) =>
      [
        row.score,
        row.action,
        row.category,
        row.platform,
        row.title,
        row.thaiName,
        row.sourceItemId ?? "",
        row.sourceUrl ?? "",
        row.weeklySales,
        row.weeklyGrowth,
        row.viewsGrowth,
        row.sourcePriceCny,
        row.thaiMarketPriceThb,
        row.landedCostThb,
        row.marginPct.toFixed(1),
        row.risk,
        row.signal,
      ]
        .map(escape)
        .join(","),
    ),
  ].join("\n");
}

export default function Home() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadedProducts, setUploadedProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState(sampleProducts[0].id);
  const [categoryFilter, setCategoryFilter] = useState<"全部" | Category>("全部");
  const [platformFilter, setPlatformFilter] = useState<"全部" | Platform>("全部");
  const [actionFilter, setActionFilter] = useState<"全部" | Action>("全部");
  const [sortKey, setSortKey] = useState<"score" | "margin" | "growth" | "risk">("score");
  const [query, setQuery] = useState("");
  const [importMessage, setImportMessage] = useState("当前使用内置示例数据，可导入自己的平台导出表。");
  const [apiResults, setApiResults] = useState<PlatformApiResult[]>([]);
  const [apiLoading, setApiLoading] = useState(false);
  const [apiMessage, setApiMessage] = useState("官方 API 已接入服务端适配层，配置环境变量后可直接拉取。");

  const products = uploadedProducts.length ? uploadedProducts : sampleProducts;

  const rankedProducts = useMemo(() => products.map(rankProduct), [products]);

  const visibleProducts = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return rankedProducts
      .filter((product) => categoryFilter === "全部" || product.category === categoryFilter)
      .filter((product) => platformFilter === "全部" || product.platform === platformFilter)
      .filter((product) => actionFilter === "全部" || product.action === actionFilter)
      .filter((product) => {
        if (!keyword) return true;
        return [
          product.title,
          product.thaiName,
          product.platform,
          product.category,
          product.supplier,
          product.tags.join(" "),
        ]
          .join(" ")
          .toLowerCase()
          .includes(keyword);
      })
      .sort((a, b) => {
        if (sortKey === "margin") return b.marginPct - a.marginPct;
        if (sortKey === "growth") return b.weeklyGrowth - a.weeklyGrowth;
        if (sortKey === "risk") return a.risk - b.risk;
        return b.score - a.score;
      });
  }, [actionFilter, categoryFilter, platformFilter, query, rankedProducts, sortKey]);

  const selectedProduct =
    visibleProducts.find((product) => product.id === selectedId) ?? visibleProducts[0] ?? rankedProducts[0];

  const stats = useMemo(() => {
    const immediate = rankedProducts.filter((product) => product.action === "立即测试").length;
    const averageMargin =
      rankedProducts.reduce((total, product) => total + product.marginPct, 0) / Math.max(rankedProducts.length, 1);
    const highRisk = rankedProducts.filter((product) => product.risk >= 68).length;
    const topScore = Math.max(...rankedProducts.map((product) => product.score));
    return {
      immediate,
      averageMargin,
      highRisk,
      topScore,
    };
  }, [rankedProducts]);

  const platformMix = useMemo(() => {
    return platformOptions
      .filter((platform): platform is Platform => platform !== "全部")
      .map((platform) => {
        const rows = rankedProducts.filter((product) => product.platform === platform);
        const average = rows.reduce((total, product) => total + product.score, 0) / Math.max(rows.length, 1);
        return { platform, count: rows.length, average: Math.round(average) };
      });
  }, [rankedProducts]);

  function handleCsvUpload(file: File | undefined) {
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === "string" ? reader.result : "";
      const parsed = parseProductsCsv(text);

      if (!parsed.length) {
        setImportMessage("没有识别到有效商品行。请检查 CSV 表头和逗号分隔格式。");
        return;
      }

      setUploadedProducts(parsed);
      setSelectedId(parsed[0].id);
      setImportMessage(`已导入 ${parsed.length} 个商品，榜单已切换为你的数据。`);
    };
    reader.readAsText(file);
  }

  function resetSampleData() {
    setUploadedProducts([]);
    setSelectedId(sampleProducts[0].id);
    setImportMessage("已恢复内置示例数据。");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }

  function downloadVisibleCsv() {
    const csv = buildCsv(visibleProducts);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "thai-opportunity-products.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  async function fetchPlatformProducts() {
    setApiLoading(true);
    setApiMessage("正在调用平台 API...");

    try {
      const search = new URLSearchParams({
        platform:
          platformFilter === "抖音"
            ? "douyin"
            : platformFilter === "拼多多"
              ? "pinduoduo"
              : platformFilter === "淘宝"
                ? "taobao"
                : "all",
        category: categoryFilter === "女装" ? "女装" : "厨具",
        keyword: query.trim(),
        limit: "30",
      });
      const response = await fetch(`/api/platform-products?${search.toString()}`);
      const payload = (await response.json()) as {
        products: Product[];
        results: PlatformApiResult[];
      };

      setApiResults(payload.results);

      if (payload.products.length) {
        setUploadedProducts(payload.products);
        setSelectedId(payload.products[0].id);
        setImportMessage(`已从官方 API 适配层导入 ${payload.products.length} 个商品。`);
        setApiMessage("API 拉取完成，榜单已切换为平台返回数据。");
      } else {
        const missing = payload.results.flatMap((result) => result.missingEnv);
        setApiMessage(
          missing.length
            ? `API 已接入，但还缺少环境变量：${Array.from(new Set(missing)).join(", ")}。`
            : "API 已调用，但本次没有返回可用商品。",
        );
      }
    } catch (error) {
      setApiMessage(error instanceof Error ? error.message : "API 调用失败。");
    } finally {
      setApiLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <section className="hero">
        <div className="hero__copy">
          <p className="eyebrow">Thailand Weekly Product Intelligence</p>
          <h1>泰国选品机会检测器</h1>
          <p className="hero__lead">
            聚合抖音、拼多多、淘宝的中国热度信号，并用泰国需求、到岸成本、竞争强度和风险系数生成每周可执行的爆品候选清单。
          </p>
        </div>
        <div className="snapshot-panel" aria-label="本周数据快照">
          <div>
            <span>数据周</span>
            <strong>2026-07-06 / 2026-07-12</strong>
          </div>
          <div>
            <span>目标市场</span>
            <strong>Thailand</strong>
          </div>
          <div>
            <span>适用类目</span>
            <strong>厨具 + 女装</strong>
          </div>
        </div>
      </section>

      <section className="metric-grid" aria-label="机会概览">
        <article className="metric-card metric-card--hot">
          <span>最高机会分</span>
          <strong>{stats.topScore}</strong>
          <small>综合热度、利润和风险</small>
        </article>
        <article className="metric-card">
          <span>可立即测试</span>
          <strong>{stats.immediate}</strong>
          <small>适合 20-50 单小批量验证</small>
        </article>
        <article className="metric-card">
          <span>平均毛利率</span>
          <strong>{stats.averageMargin.toFixed(1)}%</strong>
          <small>基于泰国售价与到岸成本</small>
        </article>
        <article className="metric-card metric-card--risk">
          <span>高风险项</span>
          <strong>{stats.highRisk}</strong>
          <small>先排合规、尺码或售后风险</small>
        </article>
      </section>

      <section className="control-strip" aria-label="数据与筛选">
        <div className="upload-card">
          <div>
            <strong>数据导入</strong>
            <span>{importMessage}</span>
          </div>
          <div className="button-row">
            <label className="button button--primary">
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => handleCsvUpload(event.currentTarget.files?.[0])}
              />
              导入 CSV
            </label>
            <button className="button" type="button" onClick={downloadVisibleCsv}>
              导出当前榜单
            </button>
            <button className="button button--ghost" type="button" onClick={resetSampleData}>
              恢复示例
            </button>
          </div>
        </div>

        <div className="upload-card api-card">
          <div>
            <strong>平台 API</strong>
            <span>{apiMessage}</span>
          </div>
          <div className="button-row">
            <button className="button button--primary" type="button" onClick={fetchPlatformProducts} disabled={apiLoading}>
              {apiLoading ? "拉取中..." : "拉取抖音 / 淘宝 / 拼多多"}
            </button>
          </div>
          {apiResults.length ? (
            <div className="api-status-list" aria-label="API 接入状态">
              {apiResults.map((result) => (
                <span className={`api-status api-status--${result.status}`} key={result.platformId}>
                  <b>{result.platform}</b>
                  <small>{result.method}</small>
                  <em>{result.message}</em>
                </span>
              ))}
            </div>
          ) : null}
        </div>

        <div className="filters">
          <label>
            搜索
            <input
              value={query}
              onChange={(event) => setQuery(event.currentTarget.value)}
              placeholder="商品、标签、供应商"
            />
          </label>
          <label>
            类目
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.currentTarget.value as "全部" | Category)}>
              {categoryOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          <label>
            平台
            <select value={platformFilter} onChange={(event) => setPlatformFilter(event.currentTarget.value as "全部" | Platform)}>
              {platformOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          <label>
            动作
            <select value={actionFilter} onChange={(event) => setActionFilter(event.currentTarget.value as "全部" | Action)}>
              {actionOptions.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
          </label>
          <label>
            排序
            <select value={sortKey} onChange={(event) => setSortKey(event.currentTarget.value as typeof sortKey)}>
              <option value="score">机会分</option>
              <option value="margin">毛利率</option>
              <option value="growth">周增长</option>
              <option value="risk">低风险</option>
            </select>
          </label>
        </div>
      </section>

      <section className="workspace">
        <div className="ranking-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Weekly Hotlist</p>
              <h2>本周机会榜</h2>
            </div>
            <span>{visibleProducts.length} / {rankedProducts.length} 个商品</span>
          </div>

          <div className="product-list" role="list">
            {visibleProducts.map((product, index) => (
              <button
                className={`product-row ${selectedProduct?.id === product.id ? "product-row--active" : ""}`}
                key={product.id}
                type="button"
                onClick={() => setSelectedId(product.id)}
              >
                <span className="rank">#{index + 1}</span>
                <span className="score-pill">{product.score}</span>
                <span className="product-main">
                  <strong>{product.title}</strong>
                  <small>{product.thaiName}</small>
                </span>
                <span className="product-meta">
                  <b>{product.platform}</b>
                  <small>{product.category}</small>
                </span>
                <span className={`action-pill action-pill--${product.action}`}>
                  {product.action}
                </span>
                <span className="growth">+{product.weeklyGrowth}%</span>
              </button>
            ))}
          </div>
        </div>

        {selectedProduct ? (
          <aside className="detail-panel" aria-label="商品详情">
            <div className="detail-header">
              <div>
                <p className="eyebrow">{selectedProduct.platform} / {selectedProduct.category}</p>
                <h2>{selectedProduct.title}</h2>
                <span>{selectedProduct.thaiName}</span>
              </div>
              <strong>{selectedProduct.score}</strong>
            </div>

            <div className="decision-card">
              <span>推荐动作</span>
              <strong>{selectedProduct.action}</strong>
              <p>{selectedProduct.signal}。建议先用 3-5 条泰语短视频素材测试点击率，再决定是否放量采购。</p>
            </div>

            <div className="detail-grid">
              <div>
                <span>中国采购价</span>
                <strong>{formatCny(selectedProduct.sourcePriceCny)}</strong>
              </div>
              <div>
                <span>泰国参考售价</span>
                <strong>{formatThb(selectedProduct.thaiMarketPriceThb)}</strong>
              </div>
              <div>
                <span>预估到岸成本</span>
                <strong>{formatThb(selectedProduct.landedCostThb)}</strong>
              </div>
              <div>
                <span>毛利率</span>
                <strong>{selectedProduct.marginPct.toFixed(1)}%</strong>
              </div>
              <div>
                <span>中国周销量</span>
                <strong>{formatCompact(selectedProduct.weeklySales)}</strong>
              </div>
              <div>
                <span>内容增长</span>
                <strong>+{selectedProduct.viewsGrowth}%</strong>
              </div>
              <div className="detail-grid__wide">
                <span>普通商品链接</span>
                {selectedProduct.sourceUrl ? (
                  <a href={selectedProduct.sourceUrl} target="_blank" rel="noreferrer">
                    打开原始商品
                  </a>
                ) : (
                  <strong>暂无链接</strong>
                )}
              </div>
              <div className="detail-grid__wide">
                <span>平台商品 ID</span>
                <strong>{selectedProduct.sourceItemId || selectedProduct.id}</strong>
              </div>
            </div>

            <div className="bars">
              <div>
                <span>泰国需求</span>
                <progress value={selectedProduct.thaiDemand} max="100" />
                <b>{selectedProduct.thaiDemand}</b>
              </div>
              <div>
                <span>内容热度</span>
                <progress value={selectedProduct.contentHeat} max="100" />
                <b>{selectedProduct.contentHeat}</b>
              </div>
              <div>
                <span>竞争强度</span>
                <progress value={selectedProduct.competition} max="100" />
                <b>{selectedProduct.competition}</b>
              </div>
              <div>
                <span>风险系数</span>
                <progress value={selectedProduct.risk} max="100" />
                <b>{selectedProduct.risk}</b>
              </div>
            </div>

            <div className="insight-columns">
              <div>
                <h3>卖点</h3>
                <ul>
                  {selectedProduct.sellPoints.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3>风险</h3>
                <ul>
                  {selectedProduct.risks.map((risk) => (
                    <li key={risk}>{risk}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="supplier-strip">
              <span>供应商</span>
              <strong>{selectedProduct.supplier}</strong>
              <small>{selectedProduct.weightKg} kg / {selectedProduct.leadTimeDays} 天交期</small>
            </div>
          </aside>
        ) : null}
      </section>

      <section className="signal-grid" aria-label="平台信号与工作流">
        <article className="signal-card">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Platform Mix</p>
              <h2>平台信号</h2>
            </div>
          </div>
          <div className="platform-bars">
            {platformMix.map((item) => (
              <div key={item.platform}>
                <span>{item.platform}</span>
                <progress value={item.average} max="100" />
                <b>{item.average}</b>
              </div>
            ))}
          </div>
        </article>

        <article className="signal-card">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Source Connectors</p>
              <h2>数据接入状态</h2>
            </div>
          </div>
          <div className="connector-list">
            <span><b>CSV 上传</b><small>已可用，适合每周人工导出后跑分</small></span>
            <span><b>抖音 / 淘宝 / 拼多多 API</b><small>已接入服务端适配层，需要在环境变量里配置各平台应用凭证</small></span>
            <span><b>Shopee / Lazada TH 对标</b><small>可用泰国竞品表导入，后续接 API</small></span>
          </div>
        </article>

        <article className="signal-card signal-card--checklist">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Next Actions</p>
              <h2>每周选品流程</h2>
            </div>
          </div>
          <ol>
            <li>导入中国平台热榜和泰国竞品价格。</li>
            <li>筛选“立即测试”和“小批量验证”。</li>
            <li>检查风险项、供应商交期和到岸成本。</li>
            <li>导出榜单，安排短视频素材和 20-50 单试卖。</li>
          </ol>
        </article>
      </section>
    </main>
  );
}
