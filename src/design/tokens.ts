/**
 * Lunara 设计 token 源（与 globals.css :root 保持同步）
 * R1：建立可演进的命名空间；后续主题/年龄档可扩展。
 */
export const lunaraTokens = {
  color: {
    moonMilk: "#f3efe6",
    moss: "#5f7a5a",
    apricot: "#e8a06a",
    nightIndigo: "#1a2744",
    deepNight: "#0f1829",
    firefly: "#f0d56a",
  },
  font: {
    display: '"ZCOOL XiaoWei", "Songti SC", serif',
    body: '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", sans-serif',
  },
  touchMinPx: 56,
} as const;
