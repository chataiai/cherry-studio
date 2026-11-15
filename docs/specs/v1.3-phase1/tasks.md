# SkinBuddy v1.3 任务书一 · 任务拆解（规格批交付）

> 配套：[spec.md](file:///d:/dev/skinbuddy/docs/specs/v1.3-phase1/spec.md)
> 当前状态：**待授权**。以下 T1–T3 为实现批任务清单，T0 已完成，T4 仅登记。
> 通用铁律：铁律 14 三层校验链一字不动；不改启动密码/免密；不碰 `lock.bypass`；不做 `pnpm install`（钩子安装用 `PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=none`）；pre-commit 全过不得跳过；执行非沙箱。

---

## T0 脏树收编（已完成）

- [x] `git status` 全量盘点，按 5 组归队
- [x] 每组 commit 信息含「收编」，pre-commit 全过
- [x] 遗留 7 张根目录 smoke 截图移入 `.verify/legacy-smoke/`（未删除）
- [x] 工作树干净：`git status --porcelain` 0 行

**验收**：`git log --oneline -5` 可见 5 条「收编」提交；`git status` 干净。

---

## T1 产品档案库

### T1-1 契约先行（无代码也能做）

- 产出 `data/product-archive/field-map.json`（17 列，`header` 待模板）
- 产出 `data/product-archive/README.md`（目录约定 + 不进 git 清单）
- 产出 `data/product-archive/sample.tsv`（3 行脱敏样例）
- `.gitignore` 追加 4 条（见 spec §2.2）

**依赖**：用户提供 17 列模板 / TSV。
**验收**：`git check-ignore -v data/product-archive/archive.json` 命中；`sample.tsv` 可被工具导入。

### T1-2 主库读写与回滚

- localStorage `sb_product_archive_v1`：读、全量写、导入前备份到 `sb_product_archive_prev_v1`
- 快照导出/导入 JSON（`archive.json`），带 `source.sha256` 与 `registryUpdatedAt`
- 同 `sha256` 重复导入 → 「无变化」提示，不写库

**验收**：连续导入两次，第二次 `updatedAt` 不变；回滚按钮可恢复上一版。

### T1-3 新工具页 `product-archive.html`

- 品牌头 / 工具条 / 档案表 / 详情抽屉 / 状态条（spec §2.4 骨架）
- 双份 manifest 登记：`resources/tools/manifest.json`（研发组，desc 一句话）+ `src/renderer/pages/workbench/manifest.ts`（含 `iconId`）
- `resources/**` 不受 oxfmt 管辖（已确认 `.oxfmtrc.json` ignore），无需担心格式化重排

**验收**：工作台卡片可见并打开；`app.asar.unpacked/resources/tools/product-archive.html` SHA256 与源一致。

### T1-4 导入链路顺化（原料追踪页）

- `#matFile` 的 `accept` 增加 `.tsv`
- `HEADDEF` 补别名（原料名称 / INCI 名称 / 备案编号 / 持有人 / 目录状态）
- 新增「上传预警 txt」：`备案号<TAB>提示` → 写 `monitorNote`；未匹配汇总提示
- **不动** `importPaste`、`matImportRows` 的既有校验口径

**验收**：TSV 双列/六列均可导入；重复备案号跳过；预警 txt 命中数与提示一致；GBK 文件给出明确报错。

### T1-5 功效码对齐

- 导入中文功效 → `SbCode.byCn`；封存码 / 0 命中 / 多命中 → 待确认队列
- 新增行禁用在用集合外码；存量行保 `legacy` 码
- 编号生成只走 `SbCode.planProductCode`

**验收**：构造 6 行（在用 / 封存 / 未知 / 多义 / 空 / 大小写）→ 自动落码仅在用 1 行，其余 5 行进待确认。

### T1-6 图片字段（一期）

- 文件名约定 `<code>-<NN>.<ext>`；渲染 + 缺失占位
- 快照不改写；catalog 构建按名复制

**验收**：缺图行显示占位与徽标；有图行正常渲染；不产生 base64 入 localStorage。

### T1-7 回归

- 新增 smoke：`node .verify/v130/smoke-product-archive.mjs`
- 回归：`node .verify/v125/smoke-ai-research.mjs` → 30/30
- 页面 0 未捕获异常

---

## T2 出口 A · 方案引擎

### T2-1 规则库 `sb-concern-rules.js`

- IIFE 零依赖，暴露 `SbConcern.match(text) / listRules() / addRule()`
- 初始 12 条规则（spec §3.2 表），封存码 0 引用
- 单元测试脚本 `node .verify/v130/test-concern-rules.mjs`

**验收**：12 条主诉样例逐条比对通过；`NJ/JZ/KZ` 命中次数 = 0。

### T2-2 打分与排序纯函数

- `scoreProduct(product, targetCodes, opts) → {score, hits[]}`
- L1 100 / L2 10（cap 30）/ L3 5（cap 15）/ 剂型 8 / 预算 3
- 稳定排序：分数 desc → code asc

**验收**：构造 10 产品矩阵，得分可人工复算；同分顺序稳定；封存码产品不得成为核心单品。

### T2-3 引擎页面与展示

- 独立工具页（建议第 13 个，待 §6-4 拍板）或挂客户档案页签
- 五区块：问题定位 / 核心单品 / 配品逻辑 / 早晚流程 / 使用话术
- 每个推荐项可展开「命中原因」三元组

**验收**：空态有原因与建议；区块顺序与 spec §3.4 一致；纯文本导出可用。

### T2-4 AI 边界接线

- 工具内：`AI_EXACT` 前置 + `aiHasExactAmount` 递归 + `PRICE_HINT` 价格护栏
- IPC：`schemeContext` 走 `z.strictObject({concern, effectCodes, bands})`（新增 schema，**复用** `hasExactAmount`）
- 主进程沿用 150s abort；请求体全文日志保留

**验收**：三类拦截用例桥调用计数 0；正常用例请求体键集合严格 `{ask, schemeContext:{concern, effectCodes, bands}}`。

### T2-5 人工编辑位与案例存储

- `sb_scheme_case_v1`；`edited.{codes, picks, extras, removed, flow, script}`
- 「重新计算」不覆盖已锁定核心单品

**验收**：锁定后重算，核心单品不变；人工改写话术后重算不丢。

### T2-6 回归

- 新增 smoke：`node .verify/v130/smoke-scheme-engine.mjs`（含铁律 14 三用例）
- `node .verify/v125/smoke-ai-research.mjs` → 30/30
- 断桥降级：AI 不可用时话术走本地模板

---

## T3 catalog 联动

### T3-1 构建脚本

- `scripts/catalog/build-catalog.mjs`（ESM 零依赖）
- `node:vm` 加载 `sb-code-registry.js` 取 `SbCode.SEED`，不复制码表
- 输出 `build/catalog/`：`index.html` + 每款详情页 + `build-manifest.json`
- `--check` 哈希比对模式（快照未变 exit 0，变了没重建 exit 1）

**验收**：快照改动后 `--check` exit 1 并指认差异页；未注册码构建失败并列行号。

### T3-2 详情页模板

- `scripts/catalog/templates/detail.html`，占位符 `{{code}} {{name}} {{claims}} {{incis}} {{category}} {{spec}} {{image}} {{scheme}}`
- 字段白名单渲染；`priceSupply / factory / recordNo / remark` 禁出

**验收**：产物 grep `供货价|底价|成本|recordNo` 命中 0；HTML 转义抽查通过。

### T3-3 搭配方案模块（离线预计算）

- 复用 T2-1 / T2-2 纯函数，构建期算好内联静态 HTML
- 运行时 0 网络、0 JS 请求

**验收**：断网打开产物，「搭配方案」完整可见。

### T3-4 noindex 断言

- 每页必须含 `noindex,nofollow`；缺失整批失败
- 不生成 sitemap / robots.txt

**验收**：产物逐页 grep `noindex` 命中 100%；失败用例（删掉 meta）构建 exit 1。

### T3-5 部署（本批不做）

- 人工上传到 `skinbuddy.cn/catalog/`；上传前跑 `--check`
- 本批对线上站 0 改动

---

## T4 登记（不排期、不出规格）

| 编号 | 事项 | 备注 |
| --- | --- | --- |
| T4-1 | 配方金库（存档/调出/对比） | 先定与 `cfw_formula_lib_v1` / `cfw_formula_versions_v1` 边界 |
| T4-2 | 出口 B 贴牌定制（成本倒推 / 效果正推） | AI 只用区间值；铁律 14 原链 |
| T4-3 | 原料 A 级白名单（100–300 条全字段） | 不新建第四份原料表 |
| T4-4 | 补七 UI 小修（历史条目数 0 刷新 / 按钮与徽标对齐） | 仅 AI 面板，功能零改动 |

---

## 执行门（收到用户明确授权后才可开工）

**开工前置（缺一停）：**

1. 用户确认 spec §6 六个开放问题的取舍
2. 拿到 17 列模板 / TSV
3. 拿到 `skinbuddy.cn/catalog/` 现有页面源码（只读）
4. 用户确认 T1-3 / T2-3 的载体选择（新增工具页 vs 挂现有页）

**实现批纪律：**

- 每完成一个 T 编号 → 跑对应验证脚本，结果贴原文
- 每个实现 commit 前 `git status` 盘点，精确 `git add`，pre-commit 全过
- 不出安装包、不刷新 `latest.yml`、不宣称完成
- 不碰启动密码 / 免密 / `lock.bypass`；`lock.bypass` 不进安装包、不进 git、不写日志
- 配方导出板块冻结不动；主进程 / preload 除 T2-4 必要 schema 外不改

**本批结论文本：** 规格已出齐，执行门已弹出，等待用户授权。
