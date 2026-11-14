# Spec — v1.2 配方三件套 + AI 首渗透

状态：待批准
范围纪律：只加不动。不改 9 工具既有功能、不动 seeder、不动锁文件。
产物路径：新工具先落 `D:\SkinBuddy-Tools\`，再 `Copy-Item` 同步进 `resources\tools\`。

---

## 0. 已确认的现状（勘査结论，不再重复读文件）

| 事实 | 位置 |
| --- | --- |
| 工具清单双份：构建期读 JSON，渲染期读 TS | `resources/tools/manifest.json`、`src/renderer/pages/workbench/manifest.ts` |
| webview 只能用 `setAttribute` 设 `src`；当前**未设 preload**，**未监听 `ipc-message`** | `src/renderer/pages/workbench/WorkbenchPage.tsx:47-52`、`:80-86` |
| `workbench.open_tool` 返回 `{url,title}` | `src/shared/ipc/schemas/workbench.ts:10-16`、`src/main/ipc/handlers/workbench.ts:42-48` |
| guest preload 现状：仅注释桥 + 按键转发，未用 `contextBridge` | `src/preload/webview.ts` 全文 |
| preload 多入口产物为 `out/preload/[name].js` | `electron.vite.config.ts` preload inputs |
| 一次性 AI 调用：`ai.text.generate`，入参含 `uniqueModelId?/system?/prompt?/messages?`，handler 自动注入 `conversation:{id:'one-shot:uuid'}` | `src/shared/ipc/schemas/ai.ts:210-223`、`src/main/ipc/handlers/ai.ts:111-118` |
| 默认模型取法 | `PreferenceService.get('chat.default_model_id')`（参考 `src/main/ai/agents/ensureBuiltinAgent.ts:13`） |
| 变型引擎结果：`window.__last = res`，`res.recipe[i] = {name,inci,amt,cat,added,filler,raw,note}`；导出按钮行 | `resources/tools/form-transformer.html:1363-1368`、`:1383` |
| 配方工作台存储：`localStorage['cfw_formula_v1'] = {rows,hlb,meta}`，载入后必须 `render();hlbRender();save();` | `resources/tools/formula-workbench.html:3231-3310` |
| 生命周期看板：`LIB_KEY='chirileane.formula.library.v1'`、`cardHTML(p)`、产品字段含 `code` | `resources/tools/product-lifecycle.html:1074`、`:707-720` |

---

## 1. 架构决策（4 条，均已定，不留分支）

### D1 — 桥接用新增独立 preload，不改 `webview.ts`
新建 `src/preload/workbenchBridge.ts`，产物 `out/preload/workbenchBridge.js`。
理由：`webview.ts` 被全站 webview（含 miniAppBridge、注释桥）共用，改它属于"动既有"；新入口零耦合。

- `electron.vite.config.ts` 的 preload `input` 增加 `workbenchBridge` 一项（与 `webview` 同级，输出 `[name].js` 自动生效）。
- `workbench.open_tool` 输出增加 `bridgePreload: z.string().optional()`，由 handler 用
  `path.join(app.getAppPath(), 'out/preload/workbenchBridge.js')` 计算（与 `pathRegistry.ts:140` 的 `feature.webview.preload_file` 同一范式，避免改 pathRegistry 的键类型）。
- `WorkbenchPage` 在**设置 `src` 之前**用 `setAttribute('preload', active.bridgePreload)`。

### D2 — 桥协议：`ipcRenderer.sendToHost` 请求 / `webview.send` 应答
guest（`workbenchBridge.ts`）用 `contextBridge.exposeInMainWorld('sbBridge', ...)` 暴露：

```ts
window.sbBridge = {
  askAI(args: { ask: string; formulaContext: FormulaAiContext }): Promise<{ text: string }>,
  openTool(toolId: string, data?: unknown): Promise<void>
}
```

- guest → host：`ipcRenderer.sendToHost('sb:bridge:request', { id, method, args })`
- host → guest：`webview.send('sb:bridge:response', { id, ok, data?, error? })`
- guest 内维护 `Map<id, {resolve, reject}>`，10s 超时 reject。
- guest 未拿到桥（普通浏览器直开 HTML）时 `sbBridge` 不存在 → 各工具一律走 `location.hash` 兜底。

### D3 — 铁律 14 硬校验放在 IPC schema 层（拒绝，不是过滤）
新建 `src/shared/utils/formulaAiContext.ts`（纯函数 + zod，无副作用）：

- `FormulaAiIngredientSchema = z.strictObject({ role: string(1..40), tags?: string(24)[] max 6, band: 'trace'|'low'|'mid'|'high' })`
- `FormulaAiContextSchema = z.strictObject({ name?, dosageForm?, phBand?: 'lt4'|'4to5'|'5to6'|'6to7'|'gt7', goal?, ingredients: (...)[] max 40 }).refine(noExactAmount)`
- `EXACT_AMOUNT_PATTERN = /\d+(\.\d+)?\s*%/`
- `hasExactAmount(value: unknown): boolean` — 递归扫全部字符串
- `buildFormulaAiPrompt(ctx, ask)` — 档位用**中文语义**（痕量/低添加/中等添加/高添加），prompt 内不出现任何百分数
- `FORMULA_AI_SYSTEM_PROMPT` — 声明"输入不含精确含量，禁止臆造或输出任何具体百分比"

`strictObject` 直接拒绝多余字段（如客户端误传 `amt`），`.refine` 拒绝任何含 `N%` 的字符串，`ask` 字段同样加 refine。校验失败 = 请求被 IPC 边界拒绝，不会到达 provider。

### D4 — 跨工具传数据一律走 URL hash
`host` 打开工具时拼 `#sb=<encodeURIComponent(JSON.stringify(data))>`；目标工具启动读 `location.hash` 并 `history.replaceState` 清掉。
不依赖"跨 file:// 页面共享 localStorage"的假设。

---

## 2. 任务 1 — 打样工单 `sample-order.html`

新建 `D:\SkinBuddy-Tools\sample-order.html`（单文件、零外链、零网络）。

**结构**（照 9 工具规范）
1. 品牌头：复用 `form-transformer.html` 的 `.topbar` 结构（logo-box SVG + 标题 + 副标题 + 绿点 badge "本地运行 · 数据不出本机"）。
2. 工具栏：`导入配方 JSON` / `导入工单 JSON` / `导出工单 JSON` / `导出 PDF` / `清空`。3. 单据头：工单编号（`SO-YYYYMMDD-序号`，自动生成可改）、下单日期、产品名称、剂型、批量(g)、生产类型（打样/中试）。
4. 投料表：列 = 序号 / 相 / 成分中文名 / INCI / 添加量% / 投料顺序 / 操作要点 / 删除。相 = `A|B|C|D`，按 相→投料顺序 双层排序渲染；行可增删改。
5. 工艺参数卡：乳化温度（默认 **75** ℃，可改）、水相温度、油相温度、搅拌转速 r/min、均质转速 r/min、均质时间 min、真空度 MPa、出料温度 ℃、pH 目标。
6. **免责与复核声明**（不可编辑、不可折叠、强制进 PDF）：
   > 本工单为打样草案，不构成生产放行依据。投产前必须由配方工程师逐项复核投料量与工艺参数，并完成防腐挑战测试（CTFA/PIF 要求）及稳定性验证，合格后方可投产。
7. 明细表脚：合计添加量%、成分数、A/B/C/D 各相数量。

**相映射**（接收变型引擎 `res.recipe[].cat`）
- `水相` / `保湿剂` / `螯合剂` → **A**
- `油脂` / `乳化剂` → **B**
- `增稠剂` → **C**
- `功效成分` / `防腐体系` / 其余 → **D**

**持久化**：`localStorage['sb_sample_order_v1'] = {meta, rows, params}`，`save()` 300ms 防抖，启动 `restore()`。
**导入 JSON**：兼容两种源 —— ①本工具自有 schema；②变型引擎载荷 `{recipe, meta}`（自动做相映射 + 补默认参数）。导入后 `render()` + `save()`（防历史"刷新就没了"回归）。
**导出 PDF**：`@media print` 隐藏工具栏/按钮，A4 纵向，`window.print()`。
**接收联动**：启动时解析 `location.hash` 的 `sb=` 载荷并按 ② 处理。

**累加裁定适配**：品牌文案只写 SkinBuddy（V9）；不含独立密码锁 —— 数据来源是已解锁的变型引擎/配方工作台（§11.1）；合规提示沿用"黄条"语义（打样阶段的"未做防腐挑战"必须显性告警）。

---

## 3. 任务 1 联动 — 变型引擎加按钮

改 `resources/tools/form-transformer.html`：在导出按钮行（`:1363-1368` 的 `#btnCopy/#btnCopyTbl/#btnMd/#btnXls` 之后）追加

```html
<button class="btn" id="btnOrder">生成打样工单</button>
```

处理器：
```js
// 优先级 1：工作台桥（同窗切换，数据完整）
if (window.sbBridge?.openTool) { await window.sbBridge.openTool('sample-order', payload); return }
// 优先级 2：新标签兜底
window.open('sample-order.html#sb=' + encodeURIComponent(JSON.stringify(payload)))
```
`payload = { recipe: window.__last.recipe, meta: { name, ph, ... } }`。
按钮图标用 `::before` 内联 SVG，与既有按钮风格一致；无 `#results` 内容时按钮禁用。

---

## 4. 任务 2 — 专利空间 `patent-defense.html`

新建 `D:\SkinBuddy-Tools\patent-defense.html`（单文件、零外链）。

**品牌头/本地运行 badge/localStorage(`sb_patent_v1`)/JSON 导入导出**：同任务 1 规范。

**双模（tab 切换）**

### 模式 A — 撰写模式
输入：发明名称、技术领域、待解决技术问题、现有技术缺陷、核心技术方案（多行）、关键参数与区间、有益效果、实施例要点。
输出「专利交底书框架」（渲染为结构化卡片 + Markdown 文本双视图）：
```
1 发明名称
2 技术领域
3 背景技术（现有技术综述 / 缺陷归纳）
4 发明内容
  4.1 要解决的技术问题
  4.2 技术方案（独立权利要求要点 ← 由输入自动抽取）
  4.3 有益效果
5 具体实施方式（实施例 1/2/3 骨架 + 参数区间占位）
6 权利要求布局建议（独权 / 从权 3-6 项 / 数值范围支撑）
7 附图说明（流程框图 / 组分关系图 占位）
8 交底材料清单（勾选表：实验数据 / 对比例 / 稳定性 / 图谱）
```
操作：复制 Markdown / 下载 `.md` / 导出 PDF。

### 模式 B — 查新规避模式
输入：成分组合表（成分名 / 区间下限 / 区间上限 / 单位，行可增删）+ 连续相 pH 区间 + 载体体系说明。
内置 `PATENT_DB`（留扩展位，结构如下）：

```js
const PATENT_DB = [
  { id:'RD-018', owner:'三衡因', title:'…连续相 pH 4.5-6.0 的三成分协同组合',
    claims:[
      { k:'ingredient', name:'成分一', min:…, max:…, unit:'%' },
      { k:'ingredient', name:'成分二', min:…, max:…, unit:'%' },
      { k:'ingredient', name:'成分三', min:…, max:…, unit:'%' },
      { k:'ph', min:4.5, max:6.0 }
    ] },
  { id:'RD-019', owner:'三衡因', title:'…脱羧肌肽 10%-90% 载体微环境',
    claims:[ { k:'ingredient', name:'脱羧肌肽', min:10, max:90, unit:'%' },
             { k:'carrier', note:'载体微环境' } ] }
  // ← 新增专利只往此数组追加，UI 自动多出一组判定
]
```
判定：对每条 claim 做「区间重叠 + 完全落入」二分判定，输出三级风险
- `落入`（输入区间 ⊆ 权利区间）→ 高风险，红
- `部分重叠` → 中风险，橙
- `无交集` → 低风险/绿

输出：风险总表（专利号/命中权利要求/重叠区间/结论）+「新颖性布局建议」规则生成（错开数值区间、改变连续相体系、增加区别技术特征、以用途限定切入）+ 免责声明（非法律意见，须专利代理师复核）。

**种子数据诚实性**：`PATENT_DB` 内每条标注 `claim` 为"要点摘要（非原文）"，UI 顶部固定提示"仅用于内部风险自查，不替代官方检索"。

**累加裁定适配**：品牌文案只写 SkinBuddy（V9）；不含独立密码锁（§11.1）；含黄条式合规提示（"查新结论不构成 FTO 意见"）。

---

## 5. 任务 3 — AI 通道 + 配方工作台 AI 助理

### 5.1 主进程新增路由 `workbench.ask_ai`
`src/shared/ipc/schemas/workbench.ts`：
```ts
'workbench.ask_ai': defineRoute({
  input: z.strictObject({
    formulaContext: FormulaAiContextSchema,          // D3 的严格 schema
    ask: z.string().min(1).max(500).refine(noExactAmount)
  }),
  output: z.object({ text: z.string() })
})
```
`src/main/ipc/handlers/workbench.ts`：
```ts
'workbench.ask_ai': async ({ formulaContext, ask }) =>
  exposeAiError('workbench.ask_ai', async () => {
    const modelId = (application.get('PreferenceService').get('chat.default_model_id') ?? null) as UniqueModelId | null
    if (!modelId) throw new Error('未配置默认对话模型，请先在设置中选择默认模型')
    const system = FORMULA_AI_SYSTEM_PROMPT
    const prompt = buildFormulaAiPrompt(formulaContext, ask)   // 只含角色/标签/档位
    logger.info('workbench.ask_ai request body (铁律14 自证)', { modelId, system, prompt })
    const { text } = await application.get('AiService').generateText({
      uniqueModelId: modelId, system, prompt,
      conversation: { id: `one-shot:${randomUUID()}` }
    })
    return { text }
  })
```
`logger.info` 打印的 `prompt` 即为「实际请求体贴出来自证」的证据来源。

### 5.2 宿主渲染层桥处理器
`WorkbenchPage` 新增 `ipc-message` 监听（在设置 `src` 前的同一 effect 内）：
- `method==='openTool'` → `handleOpen(args.toolId, args.data)`（`data` 进 hash）
- `method==='askAI'` → `window.api.ipcApi.request('workbench.ask_ai', args)` → `webview.send('sb:bridge:response', {id, ok, data:{text}, error})`

### 5.3 配方工作台 AI 助理
`resources/tools/formula-workbench.html`：
- 头部 `.h-right` 加按钮 `AI 助理`，点击展开右侧/底部面板：需求输入框（placeholder 用任务书例句）+ 发送 + 结果文本域（**可编辑**）+ 插入到备注。
- 发送时**本地降维**：
  - `role` ← 行 `作用` 列（空则取 `功效简述` 首段）
  - `tags` ← `功效简述` 按 `、/,/；` 切分取前 4
  - `band` ← `添加量%` 分档：`0`→不入列表；`<0.1`→`trace`；`0.1~1`→`low`；`1~5`→`mid`；`>5`→`high`
  - **绝不携带 `amt` 数值**；构造完的载荷先 `console.debug` 一次，便于验收比对
- 结果回填到可编辑 textarea，用户可改后再复制/插入备注。

---

## 6. 任务 4 — 看板 → 配方工作台

`resources/tools/product-lifecycle.html`：
- `cardHTML(p)` 在卡片底部追加 `<button class="jump-fw" data-jump="${p.id}">载入配方工作台</button>`（仅在 `formulaLib` 中存在 `code === p.code` 时渲染，避免空跳）。
- 事件委托（沿用现有卡片点击容器的代理方式）：`data-jump` → 按 `p.code` 从 `formulaLib` 取 `{rows, meta}` →
  `sbBridge.openTool('formula-workbench', payload)`，无桥时 `location.href='formula-workbench.html#sb=…'`。

`resources/tools/formula-workbench.html`：
- 启动解析 `#sb=`；命中则：①把当前 `cfw_formula_v1` 备份到 `cfw_formula_prev_v1`；②写入新 `rows/meta`；③`render();hlbRender();save();`；④toast「已载入配方：<名称>（原配方已备份）」；⑤`replaceState` 清 hash。
- 顶部提供「恢复上一份配方」小按钮（仅当 `cfw_formula_prev_v1` 存在时显示）。

---

## 7. 注册与出包

1. `resources/tools/manifest.json`：`sample-order` 插在 `form-transformer` 之后（研发组第 5 槽），`patent-defense` 紧随其后；字段 `{id, file, title}`。
2. `src/renderer/pages/workbench/manifest.ts`：同序插入 `{id,file,title,group:'研发组',desc}`。
3. `D:\SkinBuddy-Tools\*.html` → `Copy-Item` 到 `resources\tools\`。
4. `package.json` `version: "1.2.0"`；`release-history` 中英各一条（新工具 2 个 / AI 助理 / 数据打通）。
5. 打包：`npmRebuild:false`，node 直调（不用 pnpm），产物归档 `D:\SkinBuddy\releases\`，`dist` 用 `/MIR` 同步。

---

## 8. 验证门禁（全部必须绿）

| # | 项目 | 命令/判据 |
| --- | --- | --- |
| V1 | 双 tsc | `$env:NODE_OPTIONS='--max-old-space-size=8192'; npx tsc --noEmit -p tsconfig.node.json` 与 `tsconfig.web.json`，均 exit 0 |
| V2 | eslint | 改动的 `src/**` 文件 `npx eslint <files>` 无 error |
| V3 | 铁律 14 自证 | ①用 `node --experimental-strip-types` 直接跑 `formulaAiContext.ts`，打印 `buildFormulaAiPrompt` 产物全文，确认无 `%` 数值；②主进程 `workbench.ask_ai request body` 日志原文贴出；③负例：构造含 `3%` 的 `ask`，确认被 schema 拒绝 |
| V4 | 启动冒烟 | win-unpacked 冷启 25s，主窗口可见、无 uncaught |
| V5 | 逐工具截图 | formula-workbench / form-transformer / sample-order / patent-defense / product-lifecycle 各 1 张 |
| V6 | 内存基线 | 主进程 433MB / 渲染 221MB / Tab 205MB / utility 117MB，允许 +67MB 上浮 |
| V7 | 只加不动核对 | `git status` 仅含本 spec 列出的文件；9 工具中除 form-transformer/formula-workbench/product-lifecycle 的**增量**外无 diff |
| V8 | 累加裁定零删除 | 对 3 个被改动的既有工具执行 `git diff -U0 -- resources/tools/<file>`，输出中不得出现任何以 `-` 开头、且非 `---` 文件头的行（判据见 §11） |
| V9 | 品牌文案终检 | `Select-String -Pattern 'cherry\|Cherry\|CHERRY'` 扫 `sample-order.html`、`patent-defense.html`，命中数必须为 0 |

## 9. 砍范围预案（触发条件：卡点线仍做不完）
保任务 1 + 任务 3；任务 2 降级为「仅撰写模式」；任务 4 顺延并记入 release-history 的 known issues。

## 10. 风险与对策

| 风险 | 对策 |
| --- | --- |
| `AiService.generateText` 入参类型比推测更严（如 `conversation` 需更多字段） | 编译期报错即对齐；若无法满足，退化为宿主调用既有 `ai.text.generate`（不改 ai.* 任何代码） |
| `out/preload/workbenchBridge.js` 在 asar 内 preload 加载失败 | 该 preload 极薄（只做 contextBridge + ipc），先按 `app.getAppPath()` 试跑；失败则改 `app.asar.unpacked` 路径（打包配置已 unpack `resources/**`，必要时加 `out/preload/**`） |
| 打印 PDF 在 webview 内被拦 | `window.print()` 兜底失败时提示"用快捷键 Ctrl+P"；不引入任何 PDF 库（保零网络） |
| 生命周期 `formulaLib` 与产品 `code` 对不上 | 仅在有匹配时渲染按钮，避免无效入口 |

---

## 11. 累加裁定守护（硬约束，不可协商）

`PROJECT_CONTEXT.md:11-12` 已裁定：`D:\SkinBuddy-Tools\` 是唯一原件仓，改工具必须走「改原件 → 同步 → diff 核对累加裁定」，且以下四项**永保留**。本 spec 把这四项从"人肉自觉"升级为**可机械判定的构造性约束**。

### 11.1 逐项锚点与守护方式

| 裁定项 | 实际载体 | 守护方式 |
| --- | --- | --- |
| CS → SkinBuddy 品牌文案 | 全部工具的品牌头/标题/文案 | 新工具**只写 SkinBuddy**；V9 扫 cherry 命中数 = 0。既有工具不动文案行 → 由"零删除行"保证 |
| 原料库 B1 提醒 | `resources/tools/ingredient-database.html` | **本次完全不触碰该文件**（V8 判据：该文件 git diff 必须为空） |
| 黄合规条 | `formula-workbench.html:1932-1941` 的 `push('合规提示','warn'\|'info'\|'ok', …)` 分支 | 本次对 `formula-workbench.html` 的改动全部以**新增块**形式插在文件末尾/独立行，不重写这些分支 → "零删除行"保证逐字保留 |
| 双锁（启动锁 + 配方/原料工具密码锁） | 启动锁在 main；工具密码锁在 `formula-workbench.html:375`、`:1255-1291`、`:4390-4512+` | 启动锁代码零改动；工具密码锁块零删除行。**新工具不复刻独立密码锁**——它们只接收已解锁工具传出的数据，避免出现第二套口径不一致的锁（这本身即"只加不动"） |

### 11.2 机械判据（阶段 6 必跑）

```powershell
# 被改动的 3 个既有工具：必须零删除行
foreach ($f in 'form-transformer.html','formula-workbench.html','product-lifecycle.html') {
  $bad = git diff -U0 -- "resources/tools/$f" | Select-String '^-[^-]'
  if ($bad) { Write-Host "FAIL 累加裁定被破坏: $f"; $bad } else { Write-Host "PASS $f" }
}
# 未触碰的既有工具：必须零 diff
git diff --name-only -- resources/tools | Select-String -Pattern 'ingredient-database|compliance-checker|efficacy-dashboard|lead-crm|customer-archive|competitor-deconstructor'
# ↑ 必须无输出
```

判据为"零删除行"而非"行数不变"，含义是：新增功能只能**追加**，任何既有行的内容都不得被改写或删除。

### 11.3 同步流程（SOP，顺序不可颠倒）

1. 在 `D:\SkinBuddy-Tools\<tool>.html` 上改/建（原件仓）。
2. `Copy-Item` 原件 → `resources\tools\<tool>.html`（覆盖）。
3. `Get-FileHash` 比对两侧哈希，必须一致（防"改了原件忘了同步"或半覆盖）。
4. 跑 §11.2 判据。
5. 只有 1-4 全绿，才允许进入构建/出包。
