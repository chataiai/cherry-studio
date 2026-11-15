# SkinBuddy v1.3 · 任务拆解（文档门 v3 · 终审通过版）

> 配套 [spec.md](file:///d:/dev/skinbuddy/docs/specs/v1.3-phase1/spec.md)。状态：**Kimi 终审通过（2026-11-15）· 已获开工授权**，按编号顺序执行。
> 通用铁律：铁律 14 三层校验链零改动；不碰启动密码/免密/`lock.bypass`；不做 `pnpm install`（钩子安装设 `PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=none`）；pre-commit 全过不得跳过；一切执行非沙箱；不出包、不刷新 `latest.yml`。

## 依赖顺序

```
T0（已完成）
 └─ T1-1 契约 → T1-2 注册表 v1.3 → T1-3 主库 → T1-4 档案页 → T1-5 导入顺化 → T1-6 码对齐 → T1-7 图片 → T1-8 回归
      └─ T2-1 方案库 → T2-2 命名解析 → T2-3 规则 → T2-4 打分 → T2-5 引擎页 → T2-6 AI 接线 → T2-7 人工位 → T2-8 回归
           └─ T3-1 构建脚本 → T3-2 模板 → T3-3 搭配模块 → T3-4 noindex → T3-5 校验 → T3-6 交付（不部署）
T5（UI 尾巴，可与 T1 并行；T5-4 待定点）
T4 仅登记
```

---

## T0 脏树收编（已完成）

- [x] 全量 `git status` 盘点并按 5 组归队
- [x] 每个 commit 信息含「收编」，pre-commit 全过
- [x] 根目录 7 张遗留 `smoke-*.png` 移入 `.verify/legacy-smoke/`（未删除）
- [x] `git status --porcelain` = 0 行

**提交**：`a253df8` / `e3de025` / `9aff975` / `1d5fb5f` / `961d6a4`（规格提交 `0cc4a61`）。

---

## T1 产品档案库

### T1-1 契约与目录（无业务代码）

- [ ] `data/product-archive/field-map.json`：**17 列中文表头已锁定**（`sku`/`name` 必填；`series`/`flowPos`/`posterImage` 为新 key；模板无 `code` 列 → 可空）
- [ ] `data/product-archive/README.md`（目录约定 + 不进 git 清单）
- [ ] `data/product-archive/sample.tsv`（3 行脱敏，17 列，`HZAF-` 前缀）
- [ ] `.gitignore` 追加 4 条（`data/product-archive/*` 白名单 + `build/catalog/`）
- [ ] `git check-ignore -v data/product-archive/archive.json` 命中

**依赖**：17 列模板已存在（不阻塞）。**验收**：`sample.tsv` 可被工具导入；契约文件均进 git。

### T1-2 功效码注册表 v1.3（16 码：在用 12 / 封存 4）

- [ ] `sb-code-registry.js` 新增 `SW 舒缓 / FI 紧致 / AW 抗皱`，`status:"在用"`
- [ ] `SO` 由「在用」改判「封存」（`legacy:true` 保留），`NJ/JZ/KZ` 维持封存
- [ ] `validateNewCode` 全表碰撞检查：码值唯一 + 两字母 + 中文名允许与封存码同名
- [ ] `byCn` 默认只返回在用码；`{includeSealed:true}` 才返回 `SO/JZ/KZ`
- [ ] `SbCode.list()` 输出 16 条，`在用` 12 / `封存` 4
- [ ] 旧键 `sb_fw_effect_codes_v1` 迁移：同名场景（舒缓/紧致/抗皱）不迁移
- [ ] 徽标文案：`SW = 舒缓`、`SO = 舒缓（封存）`

**依赖**：无。**风险点**：看板/研发记录/打样工单共同消费该文件，须三点回归。
**验收**：`node .verify/v130/test-registry-v13.mjs` 全通过；存量 `SO` 产品编号派生仍正常，自动匹配不再产出 `SO`。

### T1-3 主库读写与回滚

- [ ] `sb_product_archive_v1`：读、全量写、导入前备份到 `_prev_v1`
- [ ] 快照导出/导入 JSON（`archive.json`，含 `source.sha256`、`registryUpdatedAt`）
- [ ] 同 `sha256` 重复导入 → 「无变化」提示，不写库
- [ ] 全量替换语义（不做增量合并）

**验收**：连导两次第二次 `updatedAt` 不变；回滚可恢复上一版。

### T1-4 新工具页 `product-archive.html`

- [ ] 品牌头 / 工具条 / 档案表（首列冻结）/ 详情抽屉 / 状态条
- [ ] `resources/tools/manifest.json` 研发组登记 1 条
- [ ] `src/renderer/pages/workbench/manifest.ts` 登记 1 条（含 `iconId`）
- [ ] **不进原件仓**：第 12/13 工具页不写入 `D:\SkinBuddy-Tools\`、不建双扩展名，本仓库为唯一原件
- [ ] 打包后 `app.asar.unpacked/resources/tools/product-archive.html` SHA256 与源一致（唯一性保障）

**验收**：工作台卡片可见可打开；`resources/**` 不受 oxfmt 管辖（已在 `.oxfmtrc.json` 确认）。

### T1-5 导入链路顺化（原料追踪页）

- [ ] `#matFile` 的 `accept` 增加 `.tsv`
- [ ] `HEADDEF` 补别名（原料名称 / INCI 名称 / 备案编号 / 持有人 / 目录状态）
- [ ] 「上传预警 txt」：`备案号<TAB>提示` → 写 `monitorNote`；未匹配汇总
- [ ] GBK/ANSI 明确报错「请另存为 UTF-8」
- [ ] **不动** `importPaste` 与既有去重/日期/状态口径

**验收**：TSV 双列/六列均可导入；重复备案号跳过；预警命中数与提示一致；主表不受预警文件影响。

### T1-6 档案与功效码对齐

- [ ] 中文功效 → `SbCode.byCn`（默认在用码）
- [ ] 封存码 / 0 命中 / 多命中 → 「待人工确认」队列，0 条自动落码
- [ ] 新增行禁用封存码；存量行保留 `legacy` 码
- [ ] `CHR-*` 编号只走 `SbCode.planProductCode`；`HZAF-00x` 由命名表固定不生成

**验收**：构造 6 行（舒缓/封存/未知/多义/空/大小写）→ 仅在用码 1 行自动落码，其余 5 行待确认。

### T1-7 图片字段（一期）

- [ ] 文件名约定 `<sku>-<NN>.<ext>`，多图 `;`
- [ ] 缺失 → 占位图 + 「图片缺失」徽标，不阻断编辑
- [ ] 快照不改写图片字段；不产生 base64 入库

### T1-8 回归

- [ ] `node .verify/v130/smoke-product-archive.mjs` 新增用例全过
- [ ] `node .verify/v125/smoke-ai-research.mjs` → 30/30
- [ ] 页面 0 未捕获异常

---

## T2 出口 A · 方案引擎

### T2-1 方案库加载（种子数据）

- [ ] `sb_scheme_lib_v1` 结构：`faId / name / skinType / stages / amFlow / pmFlow / boost / direction / pairLogic`
- [ ] `FA-01~FA-13` 可加载；`FA-14+` 预留，编号只增不复用、删号不回收
- [ ] 每条案例必须落到 ≥1 个在用码，否则进待确认
- [ ] 原件存 `data/product-archive/schemes/`（不入 git），快照 `scheme-lib.json`
- [ ] 种子已就位：`schemes/scheme-lib.seed.json`、`data/product-archive/name-map.seed.tsv`；加载时把 `sha256` 写入 `source.sha256`（供 T3 `--check`）
- [ ] 引擎优先方案库，未覆盖才走关键词规则

**依赖**：种子已就位（不阻塞）。

### T2-2 命名解析器 `sb-name-map.js`

- [ ] 四张表：`hzaf4` / `kits` / `aliases` / `forms`（113 行映射为初始种子）
- [ ] R1 套盒内单品 `套盒名·位次(内单品)` 优先于 R2 标号
- [ ] R2 `01~04号` → `HZAF-001~004` + 小瓶版 `5ml×8瓶/盒`
- [ ] R3 别名精确匹配（如 `疗伤绒毛花凝露`）；多命中 → `unresolved`
- [ ] R4 **仅四款水光品名族**（御龄紧致/焕彩/舒缓/净肤）无编号 → 单瓶正装 `30ml`（净肤线 `100ml`）；其余未命中品名一律走 R5，不得套用 R4
- [ ] R5 未命中/歧义 → `unresolved`，禁止模糊匹配自动落库、禁止 AI 推断
- [ ] 每次解析输出 `reason`（命中表 + 规则 + 原值→标准值）

**验收**：`node .verify/v130/test-name-map.mjs` 对 113 行逐行给出解析结果；歧义行全部 `unresolved`。

### T2-3 问题 → 功效码规则

- [ ] `sb-concern-rules.js`：`SbConcern.match(text)` 零依赖
- [ ] 13 条规则（含净颜 → `CL+AC`、细纹/松弛 → `FI`、皱纹 → `AW`）
- [ ] 封存码 0 引用；同分按 `SbCode.list()` 顺序稳定；取前 3
- [ ] 每条命中可展开「原话片段 → 规则 → 码 → 中文」

**验收**：`node .verify/v130/test-concern-rules.mjs` 全过；封存码命中 0。

### T2-4 打分与排序纯函数

- [ ] `scoreProduct(product, codes, opts) → {score, hits[]}`
- [ ] L1 `+100/码`（cap 200）｜L2 `+10`（cap 30）｜L3 `+5`（cap 15）｜剂型 `+8`｜预算 `+3`
- [ ] 排序：分数 desc → `sku/code` asc；非在售排除；封存码产品禁核心单品
- [ ] `priceSupply` 不参与任何计算

**验收**：10 产品矩阵得分可人工复算；同分顺序稳定。

### T2-5 引擎页（第 13 工具页）

- [ ] 五区块：问题定位 / 核心单品 / 配品逻辑 / 早晚流程 / 使用话术
- [ ] 推荐项可展开「命中原因」；空态有原因与建议
- [ ] 纯文本导出（含流程与话术）
- [ ] 双份 manifest 登记；不进原件仓

### T2-6 AI 边界接线

- [ ] 工具内 `AI_EXACT` 前置 + `aiHasExactAmount` 递归 + `PRICE_HINT` 价格护栏
- [ ] IPC 新增 `SchemeAiContextSchema`（`strictObject` 三键 + `hasExactAmount` refine）
- [ ] 主进程 150s abort、请求体全文日志保留
- [ ] AI 只润色话术，不改 `picks` 与流程

**验收**：`3%` / `¥168` / `供货价` 三输入本地拦截、`askAI` 调用 0；正常请求体键集合严格 `{ask, schemeContext:{concern, effectCodes, bands}}`。

### T2-7 人工可编辑位与案例

- [ ] `sb_scheme_case_v1`：`edited.{codes,picks,extras,removed,flow,script}`
- [ ] 「重新计算」不覆盖已锁定核心单品
- [ ] 上限 50 条 / 总量 200，超限裁旧

### T2-8 回归

- [ ] `node .verify/v130/smoke-scheme-engine.mjs`（含铁律 14 三用例）
- [ ] `node .verify/v125/smoke-ai-research.mjs` → 30/30
- [ ] 断桥降级：话术走本地模板，其余正常

---

## T3 catalog 联动（不部署）

### T3-1 构建脚本

- [ ] `scripts/catalog/build-catalog.mjs`（ESM 零依赖）
- [ ] `node:vm` 加载 `sb-code-registry.js` 取码表，**不复制**
- [ ] 输出 `build/catalog/`：`index.html` + `<sku>.html` + `build-manifest.json`
- [ ] `--check` 比对 `sourceSha256{archive,schemes}` 与各页 `sha256`
- [ ] 全量重建（先清空目录），不做增量

### T3-2 详情页模板

- [ ] `scripts/catalog/templates/detail.html`，占位符 **9 个**：`{{sku}}` `{{name}}` `{{claims}}` `{{incis}}` `{{concerns}}` `{{category}}` `{{spec}}` `{{image}}` `{{scheme}}`
- [ ] 字段白名单渲染；`priceSupply / factory / recordNo / remark` 禁出
- [ ] 全部 HTML 转义

### T3-3 「搭配方案」模块（数据源 = 方案库）

- [ ] 四段：问题（肌肤分型）→ 早晚流程 → 核心单品 → 配品逻辑
- [ ] 按 `effCode` / `concerns` 匹配方案库，一条产品挂 0–2 个方案
- [ ] 0 命中不渲染模块（不留空壳）
- [ ] 构建期静态内联，运行时 0 网络、0 JS 请求
- [ ] 与方案引擎共用 `sb-name-map.js` 与打分纯函数，不复制逻辑

### T3-4 noindex 断言

- [ ] 每页必须含 `noindex,nofollow`，缺失整批失败
- [ ] 不生成 `sitemap.xml`、不改 `robots.txt`、不新增导航入口

### T3-5 校验

- [ ] 快照未变 `--check` exit 0；改一行未重建 → exit 1 并指认差异页
- [ ] 产物逐页 `noindex` 100%、禁出字段命中 0
- [ ] 未注册 `effCode` → 失败并列行号
- [ ] 断网打开产物，模块完整可见

### T3-6 交付

- [ ] 产物 + `build-manifest.json` 交用户手工上传（本批不部署）
- [ ] 线上站 0 改动

---

## T5 并入的 UI 尾巴

### T5-1 补六：历史条目数初始显 0

- [ ] 首屏徽标数从 `sb_ai_history_v1` 直接计算（**允许触碰补六已交付文件**，范围限表列样式）
- [ ] 展开不再触发重算；新增条目即时 +1
- [ ] `aiSend` 通路 / 归档键 / 铁律 14 本地拦截零改动
- [ ] 改完重跑补六 smoke 回归

### T5-2 补六：历史按钮与归档徽标未对齐

- [ ] 同一基线、`gap:8px`、窄屏不换行（**允许触碰补六已交付文件**，仅样式）
- [ ] 只动样式，不动 DOM 语义与数据
- [ ] 改完重跑补六 smoke 回归

### T5-3 补七：单位下拉顺序（可编辑态）

- [ ] 可编辑态与只读态顺序一致（`ml/g/kg`），选中后不重排
- [ ] 不改 `phaseOfCat` / `readAmt` / 投料算法与单位语义

### T5-4 补七：版本号/setup 冻结的 UI 呈现

- [ ] 落点 **设置-关于**（终审定点）
- [ ] 只读展示 `FileVersion` + 「本轮不刷新 `latest.yml`、不出安装包」说明
- [ ] 不触发更新检查、不改版本号、不动打包配置、不写日志

---

## T4 登记（不排期、不出规格）

| 编号 | 事项 | 约束 |
| --- | --- | --- |
| T4-1 | 配方金库（存档/调出/对比） | 先定与 `cfw_formula_lib_v1` / `cfw_formula_versions_v1` 边界 |
| T4-2 | 出口 B 贴牌定制（成本倒推/效果正推） | AI 只用区间值；铁律 14 原链；成本/底价禁入 |
| T4-3 | 原料 A 级白名单（100–300 条） | 不新建第四份原料表 |

---

## 执行门

- [x] 终审（Kimi）通过 spec.md + tasks.md 全文（2026-11-15）
- [x] 输入降级不阻塞：17 列模板已存在、方案种子已就位、catalog 源码延后（T3 自建模板）
- [x] 已拍板：`HZAF-00x` 占 `sku`（`code` 可空）、T5-4 落设置-关于、5-1/5-2 可动补六文件
- [x] 用户明确授权开工
- [ ] 实现批每个 commit：全量 `git status` 盘点 → 精确 `git add` → pre-commit 全过
- [ ] 不出 setup、不刷新 `latest.yml`、不宣称完成；`win-unpacked` 自测须实跑 exe 到锁屏界面
