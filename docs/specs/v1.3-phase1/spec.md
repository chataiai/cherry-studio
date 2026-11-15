# SkinBuddy v1.3 · 任务书一 规格（文档门 v2 · 累加裁定版）

> 状态：**文档门待终审**。本文件为规格全文，交付用户转终审；终审通过前不写任何实现代码。
> 基线：分支 `skinbuddy-custom`，HEAD `0cc4a61`，v1.2.5 补六已交付，任务 0 脏树收编已完成。
> 纪律：不碰启动密码与免密、不碰 `lock.bypass`、不出安装包、不刷新 `latest.yml`、不宣称完成。
> 铁律 14（配方/成本精确值永不进 AI 请求）在本文件出现的每一处均沿用现有三层校验链，不新增旁路、不放宽正则、不删校验层。

## 0. v2 累加裁定与落点

| # | 11-15 晚拍板 | 落点 | 对 v1 规格的影响 |
| --- | --- | --- | --- |
| 1 | 功效码新增 `SW` 舒缓 / `FI` 紧致 / `AW` 抗皱；净颜不新增码，由 `CL+AC` 覆盖；封存码 `SO/NJ/JZ/KZ` 继续封存；在用码 9→12 | §3.5 | **改判**：`SO` 由「在用」转「封存」，v1 的「三域无在用码」阻塞项解除 |
| 2 | 方案引擎搭配规则数据源 = 花洲艾坊搭配方案库（13 方案 `FA-01~FA-13`，`FA-14+` 预留；113 行「图中称呼→SKU」映射） | §4.2/§4.3 | **新增**：v1 的「规则表由我们自拟」改为「以方案库为种子」 |
| 3 | 产品命名对照规则（标号=水光小瓶版、无编号=单瓶正装、套盒内单品写法、别名归一、四款水光 `HZA-001~004`） | §4.3 | **新增**：确定性解析器，禁止 AI 猜测 |
| 4 | 并入尾巴：补六 2 项 UI 瑕疵 + 补七 2 项小修 | §6 | **新增**：从「后续批」提到本批 |
| 5 | catalog「搭配方案」模块数据源 = 方案库，与档案库同为单一数据源，静态生成，`noindex` 不变 | §5.2 | **改判**：v1 的「按 concerns/mechanism 离线预计算」改为「按方案库生成」 |

---

## 1. 边界与前置

### 1.1 本批范围

| 任务 | 内容 | 本批产出 |
| --- | --- | --- |
| 任务 0 | 脏树收编 | 已完成（`a253df8` / `e3de025` / `9aff975` / `1d5fb5f` / `961d6a4`） |
| 任务 1 | 产品档案库（新增工具页） | 规格 §3 |
| 任务 2 | 出口 A · 方案引擎（新增工具页） | 规格 §4 |
| 任务 3 | catalog 构建脚本 + 详情页「搭配方案」模块 | 规格 §5 |
| 任务 4 | 配方金库 / 出口 B / 原料 A 级白名单 | 仅登记 §7 |
| 任务 5 | 并入的 UI 尾巴（补六 2 + 补七 2） | 规格 §6 |

### 1.2 硬前置（缺一停）

1. **产品档案库 17 列模板 / 飞书多维表格导出 TSV**（可脱敏）。字段名全部走 `field-map.json`，不硬编码。
2. **花洲艾坊搭配方案库 13 个方案（`FA-01~FA-13`）与 113 行「图中称呼→SKU」映射表**原件（TSV/XLSX 均可）。规格只定义结构与加载方式，不复述方案正文。
3. **`skinbuddy.cn/catalog/` 现有页面源码**（只读）：至少索引页 + 1 个详情页，用于模板基线。
4. **补七-2「版本号/setup 冻结」UI 落点确认**（设置-关于 或 工作台页脚，见 §6.4）。

### 1.3 非目标

药监局目录自动更新；线上站任何改动与部署；新增主进程 IPC 通道（除方案引擎校验 schema 外）；配方导出板块；启动密码/免密/`lock.bypass`。

---

## 2. 基线事实（设计依据）

| 事实 | 位置 |
| --- | --- |
| 功效码单一数据源，现 13 码 | [sb-code-registry.js](file:///d:/dev/skinbuddy/resources/tools/sb-code-registry.js) |
| 原料追踪导入（`headField` 表头识别、`normDate`、`fixStatus`、备案号去重） | [formula-workbench.html](file:///d:/dev/skinbuddy/resources/tools/formula-workbench.html#L4002-L4149) |
| 上传按钮 `accept=".csv,.txt,.xlsx,.xlsm"` | [formula-workbench.html](file:///d:/dev/skinbuddy/resources/tools/formula-workbench.html#L1718) |
| 工具内 `AI_EXACT` 前置拦截 → 桥接 → 主进程 | [formula-workbench.html](file:///d:/dev/skinbuddy/resources/tools/formula-workbench.html#L3658-L3708) |
| 铁律 14 `strictObject` + `hasExactAmount` 递归 + 档位映射 | [formulaAiContext.ts](file:///d:/dev/skinbuddy/src/shared/utils/formulaAiContext.ts) |
| 主进程 150s abort、请求体日志自证 | [workbench.ts](file:///d:/dev/skinbuddy/src/main/ipc/handlers/workbench.ts#L73-L125) |
| 桥接按方法超时（`askAI` 180s） | [workbenchBridge.ts](file:///d:/dev/skinbuddy/src/preload/workbenchBridge.ts#L16-L19) |
| 工具登记双份 manifest | [manifest.json](file:///d:/dev/skinbuddy/resources/tools/manifest.json)、[manifest.ts](file:///d:/dev/skinbuddy/src/renderer/pages/workbench/manifest.ts) |
| 产品看板主数据 `chirileane.product.board.v1` | [product-lifecycle.html](file:///d:/dev/skinbuddy/resources/tools/product-lifecycle.html#L575-L674) |

**本机存储键（新增键不得冲突）**：`cfw_*` 12 键、`sb_fw_*` 5 键、`sb_eff_registry_v1`、`sb_ai_history_v1`、`sb_research_notes_v1`、`chirileane.product.board.v1`、`sb_sample_order_v1`、`sb_patent_v1`、`shiruilan_*`、`leadcrm_*`、`rfd_draft_v1`。

本批新增：`sb_product_archive_v1`、`sb_product_archive_prev_v1`、`sb_scheme_lib_v1`、`sb_name_map_v1`、`sb_scheme_case_v1`。

---

## 3. 任务 1 · 产品档案库

### 3.1 数据源与字段契约

- 输入：飞书多维表格「花洲艾坊产品档案库」导出 TSV（UTF-8，首行表头，17 列）。
- 实现前落地 `data/product-archive/field-map.json`，按**表头文本**匹配、`index` 兜底：

```json
{ "version": 1, "headerRow": 1, "columns": [
  { "index": 0, "header": "<模板表头原文>", "key": "sku", "required": true },
  { "index": 1, "header": "<模板表头原文>", "key": "code", "required": true }
] }
```

- `required: true` 列缺失 → **整批拒收**，逐行报错，不做部分落库。
- 规范化 key（待模板确认后锁定）：`sku`（`HZA-00x` 等对外 SKU）、`code`（`CHR-<功效码>-<YYNN>` 内部编号）、`name`、`effCode`、`category`、`spec`、`incis`、`claims`、`concerns`、`mechanism`、`recordNo`、`owner`、`factory`、`priceRetail`、`priceSupply`、`image`、`status`、`remark`。
- **编号双体系并存**：`HZA-001~HZA-004` 为水光四款固定 SKU，由命名对照表固定，**不自动生成**；`CHR-*` 由 `SbCode.planProductCode` 生成，禁止本地拼串。两者均需全表唯一。

### 3.2 存储与落盘

| 层 | 载体 | 路径 | 进 git |
| --- | --- | --- | --- |
| 运行时主库 | localStorage `sb_product_archive_v1` | Electron userData（Chromium 管理） | 否 |
| 上一版备份 | localStorage `sb_product_archive_prev_v1`（单槽） | 同上 | 否 |
| 交换快照 | JSON | `data/product-archive/archive.json` | 否 |
| 导入原件 | TSV + 预警 txt | `data/product-archive/imports/` | 否 |
| 图片 | jpg/png/webp | `data/product-archive/images/` | 否 |
| 构建产物 | 静态页 | `build/catalog/` | 否 |
| 契约 | `README.md` / `field-map.json` / 脱敏 `sample.tsv` | `data/product-archive/` | **是** |

主库结构：`{ v:1, updatedAt, source:{file,sha256,importedAt,rows,registryUpdatedAt}, items:[…] }`；`items[]` 字段同 §3.1 规范化 key。
一致性：导入 = **全量替换**（同 `sha256` 提示「无变化」不写库）；导入前把旧主库写入 `_prev_v1`；档案库为主数据，产品看板 `chirileane.product.board.v1` 不回写、不双向同步（按 `code`/`sku` 弱关联）。

`.gitignore` 追加：

```gitignore
data/product-archive/*
!data/product-archive/README.md
!data/product-archive/field-map.json
!data/product-archive/sample.tsv
build/catalog/
```

### 3.3 导入链路顺化（原料追踪页「上传表格文件」）

1. `accept` 增加 `.tsv`（`.csv,.txt,.tsv,.xlsx,.xlsm`），`.tsv` 走既有文本分支（`splitCells` 已优先按 `\t` 切分），**不新增解析器**。
2. 编码只承诺 UTF-8（含 BOM）；GBK/ANSI 给出「请另存为 UTF-8」明确报错，不做嗅探。
3. `HEADDEF` 只补别名（原料名称 / INCI 名称 / 备案编号 / 持有人 / 目录状态），不新增第二套表头逻辑。
4. **预警 txt（可选第二步）**：格式 `备案号<TAB>提示文本`，逐行匹配 `m.no`：命中 → 写 `monitorNote`（新增字段，不影响 `MAT_ORDER` 六列渲染与导出）；未命中 → 汇总「N 条未匹配，已列入待核对」；文件缺失/格式不符不影响主 TSV 导入。
5. 回执沿用 `pasteMsg` 模板，追加「预警命中 N 条」。
6. 不做：药监局抓取、自动比对、定时任务。

### 3.4 载体取舍：新增第 12 工具页

**结论**：新增 `resources/tools/product-archive.html`，不挂看板、不挂工作台。

| 维度 | 新增工具页（采用） | 挂看板页签 | 挂工作台页签 |
| --- | --- | --- | --- |
| 体积 | 独立新文件 | 看板 1.3k 行再涨 60%+ | 工作台 5.7k 行，补六刚提速（DCL 535ms），不宜再动 |
| 职责 | 主数据表，单一职责 | 阶段流转与主数据双写风险 | 配方编辑器不是主数据表 |
| 回归面 | 新文件零回归 | 需全量回归看板 | 需全量回归工作台 |
| 原件仓 SOP | 不涉及 | 涉及 | 涉及 |

**原件仓 SOP**：`D:\SkinBuddy-Tools\` 只存老工具，新工具**不进原件仓**；必须双份 manifest 登记（`manifest.json` 研发组 + `manifest.ts` 含 `iconId`），并校验 `app.asar.unpacked/resources/tools/` SHA256 与源一致。
**骨架**：品牌头 → 工具条（导入 TSV / 导入预警 txt / 导出快照 / 导出 JSON / 搜索）→ 档案表（首列冻结：SKU + 名称 + 功效码徽标）→ 详情抽屉（编辑 + 图片预览）→ 状态条（上次导入时间 / 行数 / 快照哈希前 8 位）。

### 3.5 功效码注册表 v1.3（16 码：在用 12 / 封存 4）

**目标状态（本次拍板后）：**

| 码 | 中文 | 英文词源 | 状态 | 备注 |
| --- | --- | --- | --- | --- |
| `WH` | 美白 | whitening | 在用 | |
| `DS` | 祛斑 | dark-spot | 在用 | |
| `AC` | 祛痘 | acne | 在用 | 与 `CL` 组合覆盖「净颜」 |
| `RP` | 修护 | repair | 在用 | |
| `HY` | 保湿 | hydrating | 在用 | |
| `OC` | 控油 | oil-control | 在用 | |
| `SU` | 防晒 | sun-care | 在用 | |
| `CL` | 清洁 | cleansing | 在用 | 与 `AC` 组合覆盖「净颜」 |
| `EX` | 去角质 | exfoliating | 在用 | |
| **`SW`** | **舒缓** | **soothing** | **在用（新增）** | 新增行首选 |
| **`FI`** | **紧致** | **firming** | **在用（新增）** | |
| **`AW`** | **抗皱** | **anti-wrinkle** | **在用（新增）** | |
| `SO` | 舒缓 | soothing | **封存** | 存量沿用、新行禁用 |
| `NJ` | 净颜 | — | 封存 | 不新增替代码，由 `CL+AC` 覆盖 |
| `JZ` | 紧致 | firming | 封存 | |
| `KZ` | 抗皱 | anti-wrinkle | 封存 | |

**实现要点（改 `sb-code-registry.js`，全工具共用）：**

1. **入库前全表碰撞检查**：`SbCode.validateNewCode(code, cn)` 必须校验 ①两字母、非保留字 ②与在用码/封存码/历史自定义码**码值唯一** ③中文名允许与封存码同名（`SW舒缓`↔`SO舒缓`、`FI紧致`↔`JZ紧致`、`AW抗皱`↔`KZ抗皱`），但**码值不得重复**。
2. **`byCn` 消歧**：默认只返回**在用码**；封存码需显式 `byCn(cn, { includeSealed: true })`。避免导入时把「舒缓」误落到 `SO`。
3. **`SO` 状态改判**：由「在用」→「封存」；`legacy: true` 保留。存量 `SO` 产品在看板/研发记录/打样工单中仍正常显示与派生编号，仅**自动匹配不再产出 `SO`**，新增行禁用。
4. **净颜**：`NJ` 不替代；问题域「净颜/净肤」在方案层映射为 `CL + AC` 双码组合（见 §4.4），不新增码。
5. **旧键迁移**：`sb_fw_effect_codes_v1` 仍按 v1.2.5 规则迁移（码与中文均无冲突才迁），新增三码与封存码同名场景**一律不迁移**。
6. **UI 文案**：徽标统一「码 + 中文」，封存码附「封存」小字，例 `SW = 舒缓`、`SO = 舒缓（封存）`。

### 3.6 图片字段

- 一期：文件名约定 `<sku>-<NN>.<jpg|png|webp>`（多图 `;` 分隔），文件放 `data/product-archive/images/`；页面相对引用，缺失 → 占位图 + 「图片缺失」徽标，不阻断编辑。
- 快照不改写图片字段；catalog 构建按名复制。
- 二期（不在本批）：拖拽上传 + IndexedDB、飞书附件 API、裁剪/WebP。
- 明确不做：base64 塞 localStorage（撞 5MB 配额、拖慢首屏）。

### 3.7 验收（逐条可勾选）

- [ ] 同一 TSV 连导两次，第二次提示「无变化」，`items` 与 `updatedAt` 不变
- [ ] 任一 `required` 列缺失 → 整批拒收，错误含列名与行号，主库不变
- [ ] 中文功效「舒缓 → 默认落 `SW`，不落 `SO`；显式选择封存才落 `SO`（存量行）
- [ ] 封存码作为新增行 `effCode` → 拒绝并提示
- [ ] 新增 `SW/FI/AW` 入库前碰撞检查通过（码值唯一），重复码被拒
- [ ] 导出快照：全部 `effCode` 通过 `SbCode.get()`；`priceSupply` 不出现在任何 `build/catalog/` 产物
- [ ] `.tsv` 可直接导入；重复备案号跳过；GBK 文件报错明确
- [ ] 预警 txt 命中数、未匹配数提示正确，主表数据不受影响
- [ ] 页面 0 未捕获异常；`_prev_v1` 可回滚

---

## 4. 任务 2 · 出口 A · 方案引擎

**场景**：美容院 / 皮肤管理店输入客户肌肤问题一段话 → 产品搭配方案 + 早晚护肤流程 + 使用话术。

### 4.1 三层数据源

| 层 | 数据源 | 作用 |
| --- | --- | --- |
| 规则层 | **花洲艾坊搭配方案库**（`FA-01~FA-13`，`FA-14+` 预留） | 种子规则：肌肤分型 → 阶段结构 / 早晚流程 / 周期加强 / 护理方向 / 配品逻辑 |
| 产品层 | **产品档案库**（§3） | SKU、功效码、成分、剂型、状态 |
| 命名层 | **113 行「图中称呼→SKU」映射** + 命名解析规则（§4.3） | 方案文案里的俗称 → 档案 SKU |

### 4.2 方案库结构（种子数据）

存储：`sb_scheme_lib_v1` = `{ v:1, updatedAt, source:{file,sha256}, cases:[FACase] }`；导入原件放 `data/product-archive/schemes/`（不入 git）。

```json
{
  "faId": "FA-01",
  "name": "油敏痘肌稳定期方案",
  "skinType": "油敏 / 痘肌",
  "stages": [{ "phase": "1 稳定", "weeks": "1-2", "goal": "降红止痒" }],
  "amFlow": ["清洁", "舒缓水", "修护精华", "防晒"],
  "pmFlow": ["卸妆清洁", "舒缓水", "修护精华", "乳霜"],
  "boost": [{ "weeks": "3-4", "item": "周期加强项" }],
  "direction": "屏障优先，控油其次",
  "pairLogic": ["核心单品 → 舒缓修护", "配品 → 控油+清洁"]
}
```

规则：
- `faId` 唯一，格式 `FA-\d{2}`；**`FA-14` 及以后为预留续补位**，编号只增不复用，删除后空号不回收。
- 每条案例必须能落到 ≥1 个在用功效码（可多码），否则导入时进「待人工确认」。
- 方案库是**种子**而非硬编码：引擎优先用方案库案例，未覆盖的问题域才走 §4.4 关键词规则。
- 方案库「人工可编辑位」与 §4.8 一致：人工可改选中方案、增删配品、调整流程、改写话术；**不改方案库原件**（改动只进案例 `edited`）。

### 4.3 产品命名对照（确定性解析，禁止 AI 猜测）

**载体**：`resources/tools/sb-name-map.js`（IIFE 零依赖），暴露 `SbName.resolve(text) → { sku, form, spec, kit, confidence, reason } | { unresolved: true, reason }`。

**数据表（`sb_name_map_v1`，以用户提供的 113 行为初始种子）：**

| 表 | 内容 | 示例 |
| --- | --- | --- |
| `hza4` | 四款水光编号 | `01`→御龄紧致 `HZA-001`；`02`→焕彩 `HZA-002`；`03`→舒缓 `HZA-003`；`04`→净肤 `HZA-004` |
| `kits` | 套盒内单品（套盒名 + 位次 + 单品） | `御韵祛斑美白套盒·精华液(内单品)` |
| `aliases` | 别名归一 | `疗伤绒毛花凝露` → 标准名/SKU |
| `forms` | 形态与规格 | 标号=水光小瓶版 `5ml×8瓶/盒`；无编号=单瓶正装 `30ml`（净肤线 `100ml`） |

**解析顺序（命中即停，顺序不可换）：**

1. **归一化**：去空白、全半角统一、引号/书名号剥离、`号` 后缀归一。
2. **R1 套盒内单品**：含 `·` 且含 `(内单品)` / `（内单品）` → 拆「套盒名 + 单品位次」→ 查 `kits`。
3. **R2 标号**：命中 `01~04号` → 查 `hza4`，形态固定为**水光小瓶版 5ml×8瓶/盒**。
4. **R3 别名**：查 `aliases`（精确匹配）；一个输入命中多个别名 → `unresolved`。
5. **R4 无编号**：视为**单瓶正装**；规格按线别：净肤线 `100ml`，其余 `30ml`。
6. **R5 未命中/歧义** → `unresolved`，进「待人工确认」队列；**禁止模糊匹配自动落库、禁止 AI 推断**。

**冲突规则**：R1 优先于 R2（套盒写法优先于裸标号）；同一输入同时命中 `hza4` 与 `aliases` 且指向不同 SKU → `unresolved`。

**可解释**：每次解析输出 `reason`（命中哪张表、哪条规则、原值→标准值），UI 可展开，供人工核对 113 行映射质量。

### 4.4 问题 → 功效码映射

**优先级**：①方案库 `skinType` 命中（字符串归一后精确/包含匹配）→ ②关键词规则 → ③ 0 命中转人工。

**关键词规则（在用码，封存码 0 引用）：**

| 主诉关键词 | 目标码 |
| --- | --- |
| 泛红 / 刺痛 / 灼热 / 敏感 / 屏障 / 激素脸 / 术后 | `RP` 修护 |
| 干燥 / 紧绷 / 起皮 / 缺水 / 卡粉 | `HY` 保湿 |
| 出油 / 油腻 / 毛孔粗 / 脱妆 | `OC` 控油 |
| 爆痘 / 闭口 / 粉刺 / 红肿痘 / 痘印 | `AC` 祛痘 |
| 色斑 / 黄褐斑 / 晒斑 / 色素沉着 | `DS` 祛斑 |
| 暗黄 / 提亮 / 肤色不均 / 熬夜脸 | `WH` 美白 |
| 角质厚 / 粗糙 / 鸡皮肤 / 搓泥 | `EX` 去角质 |
| 黑头 / 油脂堵塞 / 深层清洁 | `CL` 清洁 |
| 晒后 / 防晒 / 光老化 | `SU` 防晒 |
| **净颜 / 净肤** | **`CL` + `AC`（双码组合，不新增码）** |
| 细纹 / 松弛 / 初老 | `FI` 紧致 |
| 皱纹 / 表情纹 / 抬头纹 | `AW` 抗皱 |
| 又油又红 / 痘敏混合 | `AC` + `RP` |

规则：每码按命中权重累加取前 3；同分按 `SbCode.list()` 顺序稳定；每条命中可展开「原话片段 → 规则 → 码 → 中文」；**封存码 `SO/NJ/JZ/KZ` 任何情况下不得成为目标码**；0 命中不猜码，列出在用码供点选。

### 4.5 检索排序（成分 / 功效 / 机理三级命中）

候选池：档案库 `status === '在售'`；`priceSupply` 不参与任何计算。

| 层级 | 条件 | 加分 | 上限 |
| --- | --- | --- | --- |
| L1 功效 | `product.effCode` ∈ 目标码 | +100/码 | 200 |
| L2 成分 | `incis` 与「问题→成分词表」交集 | +10/条 | 30 |
| L3 机理 | `mechanism` 命中主诉机理词 | +5/条 | 15 |
| 剂型 | `category` 与主诉适配置型一致 | +8 | 8 |
| 预算档 | 按零售价分档加权（低→平价 +3） | +3 | 3 |

硬过滤：非在售排除；封存码产品**不得**成为核心单品（可显式勾选为「存量可推荐」）。
排序：总分 desc → `sku`/`code` asc（稳定）。
可解释：返回 `hits:[{layer,field,matched,weight}]`，UI 直接渲染为「为什么推荐它」。

### 4.6 展示结构

| 区块 | 内容 |
| --- | --- |
| ① 问题定位 | 客户原话摘要 + 命中方案（`FA-xx`）/规则 + 目标码徽标（含释义） |
| ② 核心单品 | 1–2 个：SKU / 名称 / 码 / 命中原因三条 /「锁定为核心」 |
| ③ 配品逻辑 | 2–4 个，每个一句「为什么搭它」（把 L1/L2/L3 译成人话），来源优先方案库 `pairLogic` |
| ④ 早晚流程 | 早/晚两列，来源方案库 `amFlow` / `pmFlow`，可增删调序 |
| ⑤ 使用话术 | 3 段：问题共情 / 方案解释 / 使用叮嘱；禁绝对化与医疗断言 |

空态必须写原因与下一步建议，不留空白卡。

### 4.7 AI 边界（铁律 14）

```ts
export const SchemeAiContextSchema = z.strictObject({
  concern: z.string().min(1).max(300),
  effectCodes: z.array(z.string().regex(/^[A-Z]{2}$/)).max(6),
  bands: z.array(z.enum(FORMULA_AI_BANDS)).max(40)
}).refine((v) => !hasExactAmount(v), { message: '精确含量禁止进入 AI 请求（铁律 14）' })
```

**禁止进入请求体**：产品名称、SKU/编号、INCI 全成分表、精确含量/百分比/合计、零售价、供货价、底价、成本、毛利、报价、供应商、备案号、客户姓名/电话。

| 层 | 位置 | 机制 | 失败表现 |
| --- | --- | --- | --- |
| 1 | 工具内 | `AI_EXACT` 正则前置拦截 `concern` | 本地拦截，桥调用计数 0 |
| 2 | IPC 边界 | `z.strictObject` 拒多余字段 + `hasExactAmount` 递归 | 抛错，请求不发出 |
| 3 | 工具内 | `aiHasExactAmount(payload)` 递归自检 | 同上 |

**价格护栏（第 1/3 层扩展）**：`PRICE_HINT = /(?:¥|￥|RMB|元|报价|供货价|底价|成本|毛利)/i`，命中即拦。
**AI 只做**：⑤ 话术润色与机理转述；**不得改选品、排序、流程**；AI 不可用时话术走本地模板，其余功能不降级。
**超时/日志**：桥 `askAI` 180s，主进程 150s abort；请求体全文日志保留作铁律 14 自证。

### 4.8 人工可编辑位

| 字段 | 归属 |
| --- | --- |
| 客户问题描述 / 禁忌成分 / 预算档 / 渠道 | **人定**（引擎只读） |
| 目标功效码 | 引擎建议 + 人可增删（记 `edited.codes`） |
| 核心单品锁定 | **人定**（锁定后重算不覆盖） |
| 配品清单 | 引擎输出 + 人可增删（`edited.extras/removed`） |
| 早晚流程 | 引擎草案 + 人可调序增删（`edited.flow`） |
| 使用话术 | 草稿 + 人可全文改写（`edited.script`） |
| 封存码存量产品入选 | **必须人工勾选**，UI 标注，不进核心单品 |

案例存 `sb_scheme_case_v1`（上限 50 条 / 200 总量，超限裁旧）；「重新计算」只覆盖未锁定部分。

### 4.9 验收

- [ ] `SW/FI/AW` 在规则表中生效；「细纹/松弛」→`FI`、「皱纹」→`AW`、「净颜」→`CL+AC`
- [ ] 封存码 `SO/NJ/JZ/KZ` 命中次数 = 0（规则、排序、核心单品全链）
- [ ] 方案库 13 条可加载；`FA-14` 空位可续补，删除后空号不复用
- [ ] 113 行命名映射解析：逐行给出 `sku/form/spec/reason`；歧义行全部 `unresolved` 且不进方案
- [ ] 标号 `01~04号` → 小瓶版 `5ml×8瓶/盒`；无编号 → 单瓶正装 `30ml`（净肤 `100ml`）
- [ ] 套盒内单品 `套盒名·位次(内单品)` 解析正确；`疗伤绒毛花凝露` 别名归一命中
- [ ] 排序矩阵可人工复算，同分稳定；`priceSupply` 未参与计算
- [ ] 铁律 14：含 `3%`、含 `¥168`、含 `供货价` 三种输入全部本地拦截，`askAI` 调用 0
- [ ] 正常请求体键集合严格 `{ask, schemeContext:{concern, effectCodes, bands}}`
- [ ] 断桥 → ⑤ 话术回落模板，其余区块正常

---

## 5. 任务 3 · catalog 联动（只出规格，不动线上站）

### 5.1 构建脚本

`scripts/catalog/build-catalog.mjs`（Node ESM，零第三方依赖）。
输入：`data/product-archive/archive.json` + `sb_scheme_lib_v1` 快照 `data/product-archive/schemes/scheme-lib.json` + `sb-name-map` + `sb-code-registry.js`（只读）。
输出：`build/catalog/`（不进 git）

```
build/catalog/
  index.html
  <sku>.html
  assets/
  build-manifest.json   # { generatedAt, sourceSha256:{archive,schemes}, pages:[{sku,file,sha256}] }
```

步骤：
1. 读快照 → 用 `node:vm` 在沙箱上下文加载 `sb-code-registry.js`，取 `SbCode.SEED` 校验全部 `effCode`（**不复制码表**）。
2. 只对 `status === '在售'` 生成详情页；其余跳过并记入 manifest。
3. 模板 `scripts/catalog/templates/detail.html` 占位符替换（`{{sku}} {{name}} {{claims}} {{incis}} {{category}} {{spec}} {{image}} {{scheme}}`），全部 HTML 转义。
4. 写入源码指纹注释：`<!-- source-sha256: xxx; generatedAt: … -->`。
5. `--check`：重算后与 `build-manifest.json` 比对 `sourceSha256` 与各页 `sha256`，不一致 exit 1。
6. 字段白名单：`priceSupply / factory / recordNo / remark` **一律不渲染**（白名单外字段不得进模板）。

### 5.2 详情页「搭配方案」模块（数据源 = 方案库）

- 模块内容固定四段：**问题（肌肤分型）→ 早晚流程 → 核心单品 → 配品逻辑**，来源 = 方案库 `FA-xx` 对应字段 + 命名解析后的 SKU 展示名。
- 匹配规则：按产品 `effCode` / `concerns` 命中方案库 `skinType` 与 `pairLogic`；一条产品可挂 0–2 个方案；0 命中则不渲染该模块（不留空壳）。
- **构建期静态生成**：模块 HTML 在构建时算好并内联，运行时 0 网络、0 JS 请求。
- 与档案库同为单一数据源：产品字段取自档案库快照，方案字段取自方案库快照；两处都不允许在模板里手写业务内容。

### 5.3 一致性保障

| 风险 | 保障 |
| --- | --- |
| 档案库改了没重建 | `--check` + 页面 `source-sha256` 注释 |
| 方案库改了没重建 | 同上（`sourceSha256.schemes`） |
| 码表口径不一致 | 构建全量 `SbCode.get()`，未注册码失败并列行号 |
| 两处各写一份搭配逻辑 | 构建脚本与方案引擎共用 `sb-name-map.js` + 同一打分/映射纯函数，不复制 |
| 手工改产物 | 产物不进 git，每次全量重建（先清空目录） |

部署：本批不部署；人工上传前跑一次 `--check`。

### 5.4 noindex 约束（不得改动）

- 每页保留 `<meta name="robots" content="noindex,nofollow">`，构建脚本**断言**存在，缺失整批失败。
- 不生成 `sitemap.xml`、不改 `robots.txt`、不提交搜索引擎、不新增站内导航入口。

### 5.5 验收

- [ ] 快照未变时 `--check` exit 0；改一行 `claims` 未重建 → exit 1 并指认差异页
- [ ] 产物逐页 `noindex` 命中 100%；`供货价|底价|成本|recordNo` 命中 0
- [ ] 未注册 `effCode` → 构建失败并列行号
- [ ] 「搭配方案」模块四段齐全；0 命中产品不渲染该模块
- [ ] 断网打开产物，模块完整可见
- [ ] 本批对线上站 0 改动

---

## 6. 任务 5 · 并入的 UI 尾巴

| 编号 | 项 | 落点 | 并入判定 |
| --- | --- | --- | --- |
| 5-1 | 补六：历史条目数初始显 0，点开才刷新 | `formula-workbench.html` AI 面板历史按钮徽标 | **并入**：改为首屏从 `sb_ai_history_v1` 计算条目数；展开不再触发重算 |
| 5-2 | 补六：历史按钮与归档徽标未对齐 | 同面板历史行 | **并入**：同一基线、`gap:8px`、窄屏不换行；只动样式 |
| 5-3 | 补七：单位下拉顺序可编辑态确认项 | `sample-order.html` 单位下拉 | **并入**：可编辑态与只读态顺序一致（`ml/g/kg`），选中后不重排；仅 UI 与顺序，不改单位语义与投料计算 |
| 5-4 | 补七：版本号/setup 冻结待议项的 UI 部分 | 设置「关于」区或工作台页脚（待终审定点） | **条件并入**：只读展示 `FileVersion` + 「本轮不刷新 `latest.yml`、不出安装包」状态说明；不触发更新检查、不改版本号、不动打包配置。落点未定则本项排到实现批最后 |

约束：5-1/5-2 仅改排版与首屏计数，`aiSend` 通路、归档键、铁律 14 本地拦截零改动；5-3 不改 `phaseOfCat` / `readAmt` / 投料算法；5-4 不产生任何构建或发版副作用。
验收：冷开页面徽标数 = 归档条目数，新增条目即时 +1；1366/1920 宽下两徽标同一水平线；单位下拉两态顺序一致；5-4 展示文案与版本号一致且无网络请求。

---

## 7. 任务 4 · 登记（本批不出规格）

| 编号 | 事项 | 关键约束 |
| --- | --- | --- |
| 4-1 | 配方金库（存档/调出/对比） | 先定与 `cfw_formula_lib_v1`、`cfw_formula_versions_v1` 边界，避免三套存档并存 |
| 4-2 | 出口 B 贴牌定制（成本倒推/效果正推） | AI 只用区间值；铁律 14 三层原样；成本/底价禁入请求体 |
| 4-3 | 原料 A 级白名单（100–300 条全字段） | 与 `ingredient-database` 内置字典、`cfw_material_db_v1` 去重，不新建第四份原料表 |

---

## 8. 开放问题（终审一并拍板）

1. 档案库 17 列模板与导出 TSV 原件何时提供（缺此任务 1 仅能落地 `field-map.json` 骨架）。
2. 方案库 13 个方案与 113 行映射表原件何时提供。
3. `HZA-001~004` 在档案库中占 `sku` 还是 `code`（本规格按 `sku` 设计，`code` 另存 `CHR-*`）。
4. 补七-2 的 UI 落点：设置-关于 / 工作台页脚 / 其他。
5. catalog 现有页面源码（只读）用于模板基线。
6. 任务 5-1/5-2 是否可越过「补六已交付文件冻结」例外（只动样式与首屏计数）。

---

## 9. 执行门与纪律

- [ ] 终审（Kimi）通过本文档与 `tasks.md`
- [ ] 用户授权开工，且 §8 前 3 项输入到位
- [ ] 实现按 `tasks.md` 顺序，每完成一个编号跑对应验证脚本并贴原文
- [ ] 每 commit 前全量 `git status` 盘点、精确 `git add`、pre-commit 全过（不跳过）
- [ ] 不碰启动密码/免密/`lock.bypass`；`lock.bypass` 不进安装包、不进 git、不写日志
- [ ] 不出包、不刷新 `latest.yml`、不宣称完成

## 10. 任务 0 收编记录（已完成）

| commit | 内容 |
| --- | --- |
| `a253df8` | 构建与打包历史欠账（bridge preload 入口、`npmRebuild`、`dist-*` 排除、rebuild 闸门、发布说明） |
| `e3de025` | 品牌定制老底（内置助手人格文本、对话头像回退、欢迎页本地模型入口） |
| `9aff975` | 工作台工具页品牌头与卡片图标（含 `ingredient-database.html` 历史样式 hunk） |
| `1d5fb5f` | 本地备份与本地模型历史欠账（备份目录刷新、闲置卸载可配置、Ollama 面板与设备示意图） |
| `961d6a4` | 数据迁移兼容与旧品牌清洗（工作区重定位兜底、人格改写、快照 seeder） |

`git status --porcelain` = 0 行；7 张 v1.0.6c 遗留 `smoke-*.png` 已移入 `.verify/legacy-smoke/`（未删除）。
