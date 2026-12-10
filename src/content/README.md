# Content Packs · 如何扩展月芽岛

新玩法请：

1. 在 `src/content/packs.ts` 登记元数据  
2. 在 `src/world/` 新增场景组件（勿把逻辑塞进 ParentGate）  
3. 在 `MoonIsland` 用 `place` 分支挂载  
4. 年龄门槛走 `Age Adaptive` / `packsForAge`  
5. 留下 `evidence/` 浏览器实拍后再勾 ROADMAP  

内核三层保持稳定：

- Companion（芽芽）
- World（岛 / 氛围 / 记忆）
- Play Runtime（可插拔 place）
