# Lunara · 月芽

给一位小女孩的 **Digital Companion（数字成长伙伴）**，目标陪伴 2→6 岁。  
不是小游戏合集——是会呼吸的月芽岛，与伙伴「芽芽」。  
**语言：仅简体中文**（后期再考虑多语言）。

## 从这里开始（给人类与 AI）

| 文件 | 作用 |
|------|------|
| [`PROMPT.md`](./PROMPT.md) | 产品宪法与愿景 |
| [`STATE.md`](./STATE.md) | **当前真相**（做到哪了） |
| [`ROADMAP.md`](./ROADMAP.md) | 唯一有序任务来源 |
| [`DECISIONS.md`](./DECISIONS.md) | 已拍板决策 |
| [`VERIFY.md`](./VERIFY.md) | 验收（**强制浏览器实测**） |
| [`YEAR_ROADMAP.md`](./YEAR_ROADMAP.md) | 四年内容演进蓝图 |
| [`src/content/`](./src/content/) | Content Pack 扩展约定 |

新开 AI 会话时，粘贴 `STATE.md` 里的「下一会话第一句指令」。

## 本地运行

```bash
npm install
npm run dev
```

浏览器打开 [http://localhost:3000](http://localhost:3000)。  
推荐用平板或桌面宽屏查看第一屏（单一世界构图）。

## 里程碑纪律（摘要）

1. 只做当前 R 项  
2. 浏览器真实点验 + 截图  
3. 更新 STATE / ROADMAP  
4. **一项一次 commit**  
5. 失败则 LOOP 疗愈；通过则继续下一项  

## 当前进度

见 [`STATE.md`](./STATE.md) 与 [`ROADMAP.md`](./ROADMAP.md)。


## 冒烟回归

```bash
npm run smoke:r37
npm run smoke:portals
```

需本机 Chrome，且 `npm run dev` 已在 http://localhost:3000 运行。
