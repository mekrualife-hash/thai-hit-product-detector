import { douyinAdapter } from "./douyin";
import { pinduoduoAdapter } from "./pinduoduo";
import { taobaoAdapter } from "./taobao";
import type { PlatformAdapter, PlatformId } from "./types";

export const platformAdapters: Record<PlatformId, PlatformAdapter> = {
  douyin: douyinAdapter,
  pinduoduo: pinduoduoAdapter,
  taobao: taobaoAdapter,
};

export function getAdapters(platform: PlatformId | "all") {
  if (platform === "all") return Object.values(platformAdapters);
  return [platformAdapters[platform]];
}
