# Tasks — v1.2 配方三件套 + AI 首渗透

执行顺序即下表顺序。P0 = 卡点线前必须完成（保任务 1+3），P1 = 次优先，P2 = 可顺延。

## 阶段 0 — 骨架与桥（阻塞后续全部）
- [x] T0.1 `src/shared/utils/formulaAiContext.ts`：schema + `hasExactAmount` + `buildFormulaAiPrompt` + `FORMULA_AI_SYSTEM_PROMPT`（P0）
- [x] T0.2 `src/preload/workbenchBridge.ts`：`contextBridge.exposeInMainWorld('sbBridge', {askAI, openTool})`，请求/应答 id 关联 + 10s 超时（P0）
- [x] T0.3 `electron.vite.config.ts` preload `input` 加 `workbenchBridge`（P0）
- [x] T0.4 `src/shared/ipc/schemas/workbench.ts`：`open_tool` 输出加 `bridgePreload?`；新增 `workbench.ask_ai`（P0）
- [x] T0.5 `src/main/ipc/handlers/workbench.ts`：返回 `bridgePreload`；实现 `ask_ai`（含 `logger.info` 自证日志）（P0）
- [x] T0.6 `WorkbenchPage.tsx`：`setAttribute('preload')` 先于 `src`；`ipc-message` 分发；`handleOpen(toolId, hashData)` 拼 `#sb=`（P0）
- [x] T0.7 编译闸：双 tsc 通过（P0）

## 阶段 1 — 打样工单（任务 1，第 10 工具）
- [x] T1.1 `D:\SkinBuddy-Tools\sample-order.html`：品牌头 + 本地运行 badge + 投料表（A/B/C/D 相 + 双层排序）+ 工艺参数（乳化温度默认 75）+ 免责声明（不可编辑/不可折叠/进 PDF）+ `sb_sample_order_v1` 持久化 + JSON 导入导出 + `@media print` 导出 PDF（P0）
- [x] T1.2 接收 `#sb=` 与变型引擎载荷（`res.recipe` → 相映射），导入后 `render()+save()`（P0）
- [x] T1.3 `form-transformer.html`：导出按钮行加 `生成打样工单`；桥优先、`window.open` 兜底（P0）

## 阶段 2 — AI 助理（任务 3）
- [x] T2.1 `formula-workbench.html`：`AI 助理` 按钮 + 面板（需求输入 / 结果可编辑 / 插入备注）（P0）
- [x] T2.2 本地降维：`role/tags/band` 生成逻辑，确认载荷不含 `amt`（P0）
- [x] T2.3 负例自证：含 `3%` 的 ask 被拒；正例打印实际请求体（P0）

## 阶段 3 — 专利空间（任务 2，第 11 工具）
- [x] T3.1 `D:\SkinBuddy-Tools\patent-defense.html`：品牌头 + 双模 tab + `sb_patent_v1` + JSON 导入导出（P1）
- [x] T3.2 撰写模式：输入表单 → 交底书 8 段框架 → 复制/下载 md/打印（P1）
- [x] T3.3 查新规避模式：`PATENT_DB`（RD-018/019 种子 + 扩展位）→ 区间重叠三级判定 → 风险表 + 新颖性布局建议 + 免责（P1）

## 阶段 4 — 数据打通（任务 4）
- [x] T4.1 `product-lifecycle.html`：`cardHTML` 加 `载入配方工作台` 按钮（有 `code` 匹配才渲染）+ 事件委托跳转（P2）
- [x] T4.2 `formula-workbench.html`：`#sb=` 载入 + 备份到 `cfw_formula_prev_v1` + toast + 恢复按钮（P2）

## 阶段 5 — 注册与同步
- [x] T5.1 `resources/tools/manifest.json` 插 2 条（sample-order 研发组第 5 槽，patent-defense 其后）（P0）
- [x] T5.2 `src/renderer/pages/workbench/manifest.ts` 同序插 2 条（含 desc）（P0）
- [x] T5.3 `Copy-Item` 两个 HTML 从 `D:\SkinBuddy-Tools\` 到 `resources\tools\`，校验哈希一致（P0）
- [x] T5.4 累加裁定守护：对被改动的 3 个既有工具跑「零删除行」判据；确认 `ingredient-database.html` 等 6 个未触碰工具 diff 为空；新工具 cherry 字样命中数 = 0（P0，失败即阻断构建）

## 阶段 6 — 验证门禁
- [x] T6.1 双 tsc（`NODE_OPTIONS=--max-old-space-size=8192`）（P0）
- [x] T6.2 eslint 改动文件全绿（P0）
- [x] T6.3 构建 + win-unpacked 冷启 25s 冒烟（P0）
- [x] T6.4 5 个工具逐页截图（P0）
- [x] T6.5 内存基线对比（主433/渲染221/Tab205/utility117，+67MB 内）（P1）
- [x] T6.6 `git status` 只加不动核对（P0）
- [x] T6.7 复跑 T5.4 累加裁定判据（构建后二次确认，防构建脚本改动工具目录）（P0）

## 阶段 7 — 出包
- [x] T7.1 `version: 1.2.0`（P1）
- [x] T7.2 `release-history` 中英条目（P1）
- [x] T7.3 打包（`npmRebuild:false`，node 直调）× 产物归档 `D:\SkinBuddy\releases\` + `dist` `/MIR`（P1）

## 砍范围触发
若阶段 0-2 在卡点线仍未闭环：冻结阶段 3（仅保留撰写模式框架）、顺延阶段 4，并在 release-history 记 known issues。
