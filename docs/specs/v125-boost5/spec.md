# v1.2.5 补五 · 看板编号自动化 + 打样工单 drift 守卫 + 研发笔记/AI 历史存档

> 分支：`skinbuddy-custom` ｜ FileVersion：`1.2.5`（不动）｜ 范围：仅 `resources/tools/` 工具资产，主进程 / preload 零改动
> 纪律：不刷新 `latest.yml`、不出正式 setup、配方导出冻结、pre-commit 全过、非沙箱执行、禁止 `pnpm install`

## 0. 勘查结论（已确认）

| 事实 | 位置 |
| --- | --- |
| 产品看板 = `product-lifecycle.html`，存储键 `chirileane.product.board.v1` | [product-lifecycle.html](file:///d:/dev/skinbuddy/resources/tools/product-lifecycle.html#L522-L522) |
| 看板卡片渲染 `cardHTML(p)`、新增入口 `openNew(stage)`、新增按钮 `#btnNew` | `cardHTML` / `openNew` / `bindCards`（约 L715 / L815 / L750） |
| 研发记录 + 编号生成 + 「新建产品并关联」弹窗 + AI 助理均在 `formula-workbench.html` | `buildProductCode` / `prodConfirm` / `aiInsertNote` / `aiSend` |
| 旧功效码表 `EFF_BUILTIN` 与种子表冲突（旧表 `MB=美白`、`BS=保湿` 等），必须整体替换 | `formula-workbench.html` |
| 打样工单 `sample-order.html` 已有 `checkDrift` / `srcSig` / `renderSource` / `importFromCfw` / `genOrderSuffix`（`KEY_code_seq` 按编号计 SO 后缀） | `sample-order.html` |
| 工具为纯静态 `file://` 单文件、无 CSP、无外部脚本；`resources/**` 全量打包并 asarUnpack | `electron-builder.yml`、`resolveToolsDir()` |
| 三工具同源 localStorage（工作台已直接读看板键 `chirileane.product.board.v1`） | `formula-workbench.html` |

## 1. 设计决策

**D1（单一数据源落地方式）**：新增共享脚本 `resources/tools/sb-code-registry.js`，由看板、工作台、打样工单三处 `<script src="sb-code-registry.js">` 引入。
- 该文件只含功效码注册表 + 编号生成纯函数，无第三方依赖、无 Node API。
- 这是「共享函数 + 单一数据源」的唯一可行实现：三个工具是独立 HTML，若各自实现一遍即违反任务书「禁止复制两套实现」。
- 属于工具资产新增，不触碰主进程 / preload；若打包后 webview 禁止同目录相对脚本（预期不会，无 CSP），**立即停止并报告**，不改为双份内联。

**D2（注册表存储）**：键 `sb_eff_registry_v1` = `{v:1, updatedAt, items:[...]}`。
- 字段：`code / cn / en / status(在用|封存) / cls(法规分类) / legacy(bool) / note`。
- 种子（一字不改）：
  - 存量：`SO 舒缓 soothe 在用`、`NJ 净颜 封存`、`JZ 紧致 封存`、`KZ 抗皱 封存`（四码 `legacy:true`，永不复用、永不改指）
  - 新增：`WH 美白 whitening 祛斑美白类`、`DS 祛斑 dark spot 祛斑美白类`、`AC 祛痘 acne`、`RP 修护 repair`、`HY 保湿 hydrating`、`OC 控油 oil control`、`SU 防晒 sunscreen`、`CL 清洁 cleansing`、`EX 去角质 exfoliating`（均 `在用`）
- 一次性兼容迁移：读旧键 `sb_fw_effect_codes_v1`，仅当 `code` 与 `cn` 均不与种子冲突时追加为 `legacy:false, note:'历史自定义'`；冲突项丢弃并在返回值 `dropped` 中留痕。迁移写迁移标记 `sb_eff_registry_v1_migrated`，不再重复。

**D3（编号规则）**：`品牌前缀-功效码-年序+流水`，流水 = **全库最大流水 + 1（跨功效码全局）**。
- 前缀：取看板现有编号的前缀（缺省 `CHR`）。
- 年序：当前年份后两位（`yy`）。
- 流水：扫描看板全部产品编号，取形如 `PREFIX-Code-YYNN` 的 `NN` 最大值 +1；无同年后取 `01`；三位数自然溢出（`100`）。现有 2601–2605 → 下号 `2606`。
- 去掉旧的「按功效码分别计数」与 `QT` 兜底。

**D4（模糊必须停下）**：名称匹配规则 = 产品名包含注册表 `cn` 且 `status=在用`。
- 命中 1 个 → 自动选定；
- 命中 0 个或多个 → 不预选，弹窗内下拉由用户选择，未选定期「确认」禁用、禁止落码；
- 补发编号与新增产品同一套 `planProductCode`，禁止任何自动补码路径。

**D5（打样工单 drift 守卫）**：以「工单来源配方编号」（`state.source.code`）对比「工作台当前配方编号」（`cfw` 载荷 `meta.code`）。
- 一致：完全维持现状（差额弹窗 + 「同步最新配方/工艺」）。
- 不一致：不弹差额弹窗；来源横幅文案改为「配方工作台当前是另一配方（当前：CHR-XX-XXXX-FXX）」；`#btnSyncSrc` 禁用；显示「以当前配方新建工单」。
- 新建工单复用现有清空 + `importFromCfw(false)` 路径，编号由 `genOrderSuffix()` 按新编号重新生成（`SO01`）。

**D6（笔记 / 历史）**：
- AI 历史键 `sb_ai_history_v1`：`{归档键: [{id, at, code, ask, answer}]}`；归档键 = 规范化配方编号，未关联 = `未关联`；每键上限 30 条、全局上限 200 条（超出丢最旧）。
- 研发笔记键 `sb_research_notes_v1`：`[{id, at, code, src:'AI 助理'|'手动', text}]`，上限 300 条。
- 「插入研发笔记」改为只写笔记库（不再追加备注框）；存量 `cfw_formula_v1.meta.note` 原样保留，不迁移、不清空。
- 「再发送」= 回填问题 + 调用原 `aiSend()`，三层硬校验（`AI_EXACT` 本地拦截 / IPC strictObject / `hasExactAmount`）**一行不改**。

## 2. 任务 1：看板编号自动化 + 功效码注册表

### 2.1 新增文件 `resources/tools/sb-code-registry.js`
导出 `window.SbCode`：

| API | 行为 |
| --- | --- |
| `REGISTRY_KEY` / `NOTE` | 键名常量 |
| `list()` | 合并种子 + 已入库项（含迁移），返回副本 |
| `get(code)` / `byCn(cn)` | 精确查 |
| `matchEffects(name)` | 返回 `{hits:[item], needPick:boolean}`，仅 `在用` |
| `nextSerial(products)` | 全库全局最大流水 +1（D3） |
| `brandPrefix(products)` | 现有编号前缀，缺省 `CHR` |
| `planProductCode(name, products, effectCn?)` | `{effect, effCode, code, serial, needPick, hits, hint}` |
| `describe(code)` | `WH = 美白 whitening`（未知返回空串） |
| `tableHTML(opts)` | 「功效码对照」表格：码 / 中文 / 英文 / 法规分类 / 状态（一行一条，封存灰显） |
| `validateNewCode(code, cn)` | 全表碰撞检查（一码一功效），返回 `{ok, reason}` |

### 2.2 `product-lifecycle.html`
1. `<head>` 末尾引入 `<script src="sb-code-registry.js"></script>`。
2. 新增统一弹窗 `#pmMask`（新增 / 补发共用）：
   - 标题、产品名称（补发为只读）、功效码下拉（`在用` 项，含 `WH 美白 whitening` 文案）、编号预览行、`功效码对照` `<details>`（`SbCode.tableHTML()`）、取消 / 确认。
   - 预览行格式：`将生成：CHR-WH-2606` + 小字 `WH = 美白 whitening`。
   - 名称或功效未定时预览显示「请先确定功效码」，确认按钮禁用。
3. `openNew(stage)` 改为先开弹窗；确认后创建 `{name, code, stage, ...}` 并打开抽屉（不再先落空卡片）。`#btnNew`、`.col-add`、看板拖拽等既有路径保持。
4. `cardHTML(p)`：无编号产品（`!String(p.code||'').trim()`）在编号位置渲染「补发编号」按钮（`data-fix`），`bindCards` 绑定并 `stopPropagation`，防止误开抽屉。
5. 补发确认：写入 `code` → `save()` → `renderBoard()` → toast「已补发编号 CHR-XX-YYYY」。
6. 手动抽屉里仍可改编号（保持旧能力），但不再自动生成。

### 2.3 `formula-workbench.html`（研发记录）
1. 引入同一共享脚本；删除 `EFF_BUILTIN` 与 `suggestInitials` 相关旧码逻辑（保留文件内其他用途时需甄别，无用则删）。
2. `buildProductCode` / 编号预览改为调用 `SbCode.planProductCode`；「新建产品并关联」弹窗新增功效下拉（模糊时必选）与「功效码对照」入口，预览行附 `WH = 美白 whitening` 小字。
3. 关联产品无编号时不再静默生成：toast「该产品还没有编号，请先到产品看板补发编号」，保持当前编号不变。
4. `#mCodeRule` 编号规则小字后追加「功效码对照」按钮，打开同一表格弹窗 `#effMask`（数据来自 `SbCode.tableHTML()`）。

## 3. 任务 2：打样工单 drift 编号守卫

### 3.1 `sample-order.html`
1. 新增 `workbenchCode()`：读 `cfw_formula_v1`（沿用现有 `cfwRaw()`）取 `meta.code` 规范化。
2. 新增 `sourceCodeMismatch()`：`state.source && state.source.code && workbenchCode() && state.source.code !== workbenchCode()`。
3. `renderSource()`：
   - 不一致 → 横幅文案「配方工作台当前是另一配方（当前：` + workbenchCode() + `）」+ 补充「当前工单来源：` + state.source.code + `」；`#btnSyncSrc.disabled = true`；显示 `#btnNewFromCfw`。
   - 一致 → 恢复原文案与按钮，`disabled = false`，隐藏新建按钮。
4. `checkDrift()`：先判 `sourceCodeMismatch()` → 关闭 drift 弹窗、`renderSource()`、`return`（消除误报）；一致时走原逻辑。
5. `#btnNewFromCfw` 点击：只读守卫 → `confirm` → 重置 `state`（同 `clearAll` 但不清理 localStorage 之外的东西）→ `importFromCfw(false)` → `genOrderSuffix()` → `renderAll()/save()` → toast「已按当前配方新建工单 CHR-XX-YYYY-SO01」。
6. 引入 `sb-code-registry.js`，在关联配方编号输入下增加只读小字 `WH = 美白 whitening`（无匹配不显示），体现工单共用注册表。

### 3.2 用例（smoke 必测）
| 用例 | 断言 |
| --- | --- |
| A 同编号有差额 | drill 弹窗出现，列出变更项，同步按钮可用 |
| B 不同编号 | 无 drift 弹窗；横幅为新文案且含当前编号；同步禁用；新建按钮可见 |
| C 新建工单 | 工单 `meta.code` = 工作台当前编号；单号为 `-SO01`；来源快照更新 |
| D 同编号同步后幂等 | 同步后 `checkDrift` 不再弹窗，`srcSig` 稳定 |

## 4. 任务 3：研发笔记 + AI 历史存档

### 4.1 AI 历史
1. `aiSend()` 成功回调内（渲染后）调用 `aiHistAdd(ask, answerText)`，失败不记录。
2. AI 卡片工具栏新增「历史」按钮 → 展开 `#aiHistPane`：标题（当前归档键）+ 列表（时间倒序，问题摘要 40 字）。
3. 每条 3 个操作：查看（`aiRenderResult` 只读渲染）、复制（纯文本）、再发送（回填 + `aiSend()`）。
4. `mCode` 变化时重渲染列表；未关联时提示「当前配方未关联，历史归档到「未关联」」。

### 4.2 笔记库
1. 研发记录卡内加页签：`研发记录` / `研发笔记 (N)`，默认记录页。
2. 笔记页：手动笔记输入 + 保存；列表按时间倒序，每条显示时间 / 配方编号 / 来源徽标（AI 助理 / 手动）/ 内容摘要，支持「查看」（展开全文）与「复制」。
3. `aiInsertNote()` 改为 `notesAdd(text,'AI 助理')` + toast「已存入研发笔记库（研发笔记页签）」，不写 `mNote`。
4. 存储仅 localStorage；无网络请求。

## 5. 兼容与红线
- 存量 `cfw_formula_v1`、`chirileane.product.board.v1`、`sb_sample_order_v1` 结构不变；新增键全部可缺省。
- 编号：已有编号永不被改写；补发必须人工确认；存量四码永不复用/改指。
- 铁律 14、AI 桥接、配方导出、`latest.yml`、正式 setup 全部不动。

## 6. 验证计划
1. **纯函数单测** `.verify/v125-boost5/test-registry.mjs`（vm + 假 `window/localStorage`）：种子完整性与顺序、2601–2605→2606、封存码不参与匹配、名称唯一/多义/未命中、碰撞检查、`describe`。
2. **工具 smoke**（沿用 `.verify/v125/smoke-sample-order.mjs` 的 Chromium/桩 harness）：
   - 任务 1：新增弹窗自动编号（唯一命中）、多义时确认禁用、补发写入、对照表三处入口存在、预览释义小字。
   - 任务 2：A/B/C/D 四用例。
   - 任务 3：历史写入/排序/摘要/查看/复制/再发送、`3%` 本地拦截（桥调用 0）、笔记入库与列表、备注框未被改写。
3. **截图**：编号预览+对照小字、drift 两状态、笔记列表、AI 历史列表（`.verify/v125-boost5/shots/`）。
4. **构建/出包**：`electron-vite build`（CN）+ `electron-builder --dir --config electron-builder.cn.config.cjs`；解包 `app.asar` 校验 `sb-code-registry.js` 与三份 html 的 SHA256 与源码一致；exe FileVersion / LastWriteTime / SHA256。
5. **提交**：`PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=none` 下 pre-commit 全过；只暂存本批文件；commit message 按任务书。

## 7. 停止条件
- 共享脚本在 webview 内无法加载 → 停止报告（不改双份内联）。
- 任何改动被迫触及主进程 / preload → 停止报告。
- 发现看板/工作台数据结构需要破坏性迁移 → 停止报告。
