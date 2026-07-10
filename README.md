# 泰国选品机会检测器

面向泰国市场的每周爆品检测看板。第一版聚焦两个高频选品类目：

- 厨具
- 女装

它把中国电商平台的热度信号和泰国市场可卖性放在同一个分数里，帮助运营快速判断一个商品是否值得小批量测试。

## 功能

- 抖音、拼多多、淘宝来源字段建模
- 厨具 / 女装分榜筛选
- CSV 导入每周榜单或第三方导出数据
- 机会分自动计算
- 泰国售价、到岸成本、毛利率测算
- 泰国需求、内容热度、竞争强度、风险系数可视化
- 推荐动作：立即测试 / 小批量验证 / 观察一周 / 先排风险 / 放弃
- 当前筛选榜单 CSV 导出
- 内置示例数据，clone 后可直接运行

## 机会分逻辑

```text
机会分 = 中国周增长
       + 内容增长
       + 泰国需求
       + 内容热度
       + 毛利空间
       + 供应链可控性
       - 泰国竞争强度
       - 合规/售后/尺码风险
```

这个分数不是财务结论，而是运营优先级。高分商品仍然需要人工检查侵权、材质、认证、尺码和样品质量。

## 快速开始

需要 Node.js `>=22.13.0`。

```bash
npm install
npm run dev
```

打开本地地址后即可看到示例榜单。

验证构建：

```bash
npm run build
npm test
```

## CSV 导入格式

可以直接使用 [`data/sample-products.csv`](data/sample-products.csv) 作为模板。

支持的核心表头：

```csv
title,thaiName,category,platform,sourceRank,weeklySales,weeklyGrowth,viewsGrowth,sourcePriceCny,thaiMarketPriceThb,landedCostThb,contentHeat,thaiDemand,competition,risk,weightKg,leadTimeDays,supplier,sellPoints,risks,tags
```

说明：

- `category` 支持 `厨具`、`女装`，英文 `kitchen`、`women` 也会自动识别。
- `platform` 支持 `抖音`、`拼多多`、`淘宝`，英文或缩写会自动识别。
- `contentHeat`、`thaiDemand`、`competition`、`risk` 使用 0-100 分。
- `sellPoints`、`risks`、`tags` 可用 `;` 分隔多个值。

## 数据源建议

第一版是开源 MVP，不内置任何平台账号或非公开接口。你可以从以下来源导出或接入数据：

- 中国热度：抖音电商、拼多多、淘宝/天猫榜单或第三方数据服务
- 泰国竞品：TikTok Shop Thailand、Shopee TH、Lazada TH 的商品价格和销量估算
- 供应链：1688、淘宝、拼多多采购价、重量、交期和 MOQ
- 人工风险：仿牌、食品接触材料、电器认证、服装尺码和退货风险

如果后续拿到 API 授权，可以把 CSV 导入替换为定时任务或平台适配器。

## 适合的运营流程

1. 每周导出中国平台热榜和泰国竞品价格。
2. 导入 CSV，按机会分排序。
3. 优先看“立即测试”和“小批量验证”。
4. 对高分商品做样品、合规和短视频素材检查。
5. 用 20-50 单测试真实点击率、转化率和退货率。

## 开源协议

MIT License. 你可以自由修改、商用和二次发布，但请自行承担平台数据授权、合规和商业判断风险。
