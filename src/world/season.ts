/** 季节微事件 v0：按本地月份给一句温柔问候（可 ?season= 强制测） */
export type SeasonId = "spring" | "summer" | "autumn" | "winter";

const LINES: Record<SeasonId, string> = {
  spring: "春风软软的，岛上好像要发芽啦。",
  summer: "夏天的光暖暖的，芽芽想和你吹吹风。",
  autumn: "秋叶轻轻落，岛上有一点金色在发光。",
  winter: "冬夜静静的，月亮把小岛捂得暖暖的。",
};

export function seasonFromMonth(month: number): SeasonId {
  if (month >= 3 && month <= 5) return "spring";
  if (month >= 6 && month <= 8) return "summer";
  if (month >= 9 && month <= 11) return "autumn";
  return "winter";
}

export function readSeason(now = new Date()): SeasonId {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("season");
    if (q === "spring" || q === "summer" || q === "autumn" || q === "winter") return q;
  }
  return seasonFromMonth(now.getMonth() + 1);
}

export function seasonLine(season: SeasonId): string {
  return LINES[season];
}
