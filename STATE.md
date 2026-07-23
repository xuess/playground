# STATE · Lunara 当前真相

> 本文件是唯一「现在做到哪了」的权威来源。  
> 每次会话：**开场必读，收工必更新**。  
> 口头声称不算数；以本文件 + Git + 浏览器证据为准。

---

## 元信息

| 字段 | 值 |
|------|-----|
| 产品 | Lunara · 月芽 |
| 阶段 | `P0-R3-done` → 下一步 R4 |
| 上次更新 | 2026-07-23 |
| 上次会话摘要 | 完成 R3 入岛仪式；多阶段浏览器截图验收；准备 commit |
| 阻塞 | 无 |
| 语言 | 仅简体中文 |
| 当前年龄档（产品设定） | 2.0–2.5（触碰与奇迹） |
| 本地预览 | http://localhost:3000 |

---

## 现在真实存在的东西

- [x] 持续演进 OS
- [x] Next.js 应用 + 品牌第一屏
- [x] 入岛仪式（夜→月光聚合→芽芽→岛苏醒）
- [ ] 芽芽 Presence v0（R4）
- [ ] 玩法 / 家长模式

---

## 进行中

无

---

## 已完成（带证据）

| 项 | 证据 | 日期 |
|----|------|------|
| **R1** | `evidence/20260723-R1-*`；`1f96b73` | 2026-07-23 |
| **R2** | `evidence/20260723-R2-*`；`0005fd0` | 2026-07-23 |
| **R3** | `evidence/20260723-R3-{gather,sprout,awaken,alive,auto-alive}.png` + notes；`npm run build` 通过 | 2026-07-23 |

---

## 疗愈日志

- 客户端水合前截图易拍到 boot/night → `useLayoutEffect` + 等 `data-phase!==boot`；引入 `scripts/evidence-shot.mjs`
- 冻结阶段用 `?at=` 便于验收关键帧

---

## 进化笔记

- 本轮学到：动效验收需要「等水合」的真浏览器脚本，单次 headless 秒开不够
- 易碎点：dev indicator「N」角标会进截图 → `devIndicators: false`
- 流程：证据脚本可复用于后续里程碑

---

## 用户验证反馈（最新）

> 建议你打开 http://localhost:3000 完整看一遍约 5 秒入岛仪式

—

---

## 下一会话第一句指令

```text
你是 Lunara 研发团队。先读 PROMPT.md、STATE.md、ROADMAP.md、DECISIONS.md、VERIFY.md、LOOP.md。
只做 R4：芽芽 Presence v0——呼吸、欢迎、空闲微表情；可呼唤；本地记住孩子昵称（可先占位）；对白简体中文。不要做岛屿多区域探索（R5）。
完成门禁：浏览器真实操作并截图 evidence/ → 更新 STATE → 勾选 R4 → 一次 git commit。
失败按 LOOP 疗愈。禁止扩 scope。
```

---

## 风险与提醒

- 未要求前不要 `git push`。
