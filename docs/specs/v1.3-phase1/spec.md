# SkinBuddy v1.3 任务书一 · 配方库战役（规格批）

> 状态：**规格待批**（执行门未开）。本批只出本文档 + `tasks.md`，不实现、不改功能代码、不出包、不刷新 `latest.yml`。
> 基线：分支 `skinbuddy-custom`，v1.2.5 补六已收编；脏树已按「收编」原则归队（提交见文末）。
> 铁律 14（配方精确含量永不进 AI 请求）在本文档涉及 AI 的每一处均按现有三层校验链原样沿用，**不新增旁路、不放宽正则、不删校验层**。

---

## 0. 边界与前置

### 0.1 本批范围

| 任务 | 内容 | 本批产出 |
| --- | --- | --- |
| 任务 0 | 脏树收编 | 已执行，`git status` 干净 |
| 任务 1 | 产品档案库 | 规格（本文 §2） |
| 任务 2 | 出口 A · 方案引擎 | 规格（本文 §3） |
| 任务 3 | catalog 联动 | 规格（本文 §4） |
| 任务 4 | 配方金库 / 出口 B / 原料 A 级白名单 / 补七 UI 小修 | 仅登记（本文 §5），不出规格 |

### 0.2 硬前置（缺一不可）

1. **《花洲艾坊产品档案库模板.xlsx》或飞书多维表格导出的 TSV 原件**：17 列是本规格唯一无法自行推断的输入。未拿到前，字段名一律以 `field-map.json` 配置驱动，不硬编码（见 §2.2）。→ **随执行门一并向用户索取**。
2. **`skinbuddy.cn/catalog/` 现有站点文件**（至少 `index.html` + 1 个详情页）：任务 3 的模板改造必须以现有页面结构为基线，不能凭空重写。→ 只读参考，不改线上。
3. **功效码「在用」集合确认**：现有 13 码中 `NJ / JZ / KZ` 为**封存**（永不复用、永不改指、不参与自动匹配），实际「在用」只有 10 码。问题域「紧致 / 抗皱 / 净颜」目前**无在用码可用**（见 §3.2 阻塞项）。

### 0.3 非目标（本批明确不做）

- 药监局原料目录自动更新（已裁决：不做，只做导入体验）。
- 线上站任何改动、任何部署动作。
- 新增主进程 IPC 通道（方案引擎与档案库均走既有 `sbBridge` / localStorage 通路）。
- 配方导出板块、启动密码与免密链路、`lock.bypass` 相关任何改动。

---

## 1. 现状基线（本文档所有设计的事实来源）

| 事实 | 位置 |
| --- | --- |
| 功效码注册表单一数据源，13 码 + 本机扩展 + 旧键迁移 | [sb-code-registry.js](file:///d:/dev/skinbuddy/resources/tools/sb-code-registry.js) |
| 原料追踪导入（CSV/TXT/XLSX，`headField` 表头识别、`normDate`、`fixStatus`、备案号去重） | [formula-workbench.html](file:///d:/dev/skinbuddy/resources/tools/formula-workbench.html#L4002-L4149) |
| 上传按钮 `accept=".csv,.txt,.xlsx,.xlsm"` | [formula-workbench.html](file:///d:/dev/skinbuddy/resources/tools/formula-workbench.html#L1718) |
| AI 载荷旁路：工具内 `AI_EXACT` 前置 → 桥接 → 主进程 | [formula-workbench.html](file:///d:/dev/skinbuddy/resources/tools/formula-workbench.html#L3658-L3708) |
| 铁律 14 `strictObject` + `hasExactAmount` 递归 + 档位映射 | [formulaAiContext.ts](file:///d:/dev/skinbuddy/src/shared/utils/formulaAiContext.ts) |
| 主进程一次性调用、150s 超时、请求体日志自证 | [workbench.ts](file:///d:/dev/skinbuddy/src/main/ipc/handlers/workbench.ts#L73-L125) |
| 桥接超时按方法（askAI 180s） | [workbenchBridge.ts](file:///d:/dev/skinbuddy/src/preload/workbenchBridge.ts#L16-L19) |
| 工具登记双份：运行时 manifest + 构建期内嵌 | [manifest.json](file:///d:/dev/skinbuddy/resources/tools/manifest.json)、[manifest.ts](file:///d:/dev/skinbuddy/src/renderer/pages/workbench/manifest.ts) |
| 产品看板主数据（`chirileane.product.board.v1`，5 阶段 + 阶段字段） | [product-lifecycle.html](file:///d:/dev/skinbuddy/resources/tools/product-lifecycle.html#L575-L674) |

**本机存储键盘点（档案库/方案引擎不得与既有键冲突）**

`cfw_formula_v1`、`cfw_formula_lib_v1`、`cfw_material_db_v1`、`cfw_formula_arch_v1`、`cfw_formula_track_v1`、`cfw_formula_prev_v1`、`cfw_newmat_v1`、`cfw_exp_info_v1`、`cfw_formula_versions_v1`、`cfw_lock_v1`、`cfw_tco_v1`、`sb_fw_formula_ver_v1`、`sb_fw_temp_no_v1`、`sb_fw_research_draft_v1`、`sb_fw_effect_codes_v1`、`sb_eff_registry_v1`、`sb_eff_registry_v1_migrated`、`sb_ai_history_v1`、`sb_research_notes_v1`、`chirileane.product.board.v1`、`chirileane.stage.entered.v1`、`sb_sample_order_v1`、`sb_patent_v1`、`shiruilan_crm_v1`、`shiruilan_compliance_*`、`leadcrm_*`、`rfd_draft_v1`。

新增键（本规格预留，命名不重复）：
`sb_product_archive_v1`（档案库主库）、`sb_scheme_case_v1`（方案引擎案例）、`sb_concern_map_v1`（问题词表本机扩展）。

---

## 2. 任务 1 · 产品档案库

### 2.1 数据源与字段契约

- **输入**：飞书多维表格「花洲艾坊产品档案库」导出 TSV（UTF-8，首行表头），字段集 = 《花洲艾坊产品档案库模板.xlsx》17 列。
- **17 列在拿到模板前不硬编码**。实现时先落地 `data/product-archive/field-map.json`：

```json
{
  "version": 1,
  "headerRow": 1,
  "columns": [
    { "index": 0, "header": "<模板表头原文>", "key": "code", "required": true },
    { "index": 1, "header": "<模板表头原文>", "key": "name", "required": true }
  ]
}
```

- 导入时**按表头文本匹配**优先，匹配失败再按 `index` 兜底；`required: true` 列缺失 → 整批拒收并逐行报错，不做部分落库。
- 建议的规范化 key（待模板确认后锁定，仅用于内部实现，不外显）：

| key | 含义 | 说明 |
| --- | --- | --- |
| `code` | 产品编号 | 必须命中 `CHR-<功效码>-<YYNN>` 形态，与看板同源 |
| `name` | 产品名称 | 唯一性仅提示，不强制 |
| `effCode` | 功效码 | 见 §2.5，**只存码，不存自由文本功效** |
| `category` | 品类 / 剂型 | 洁面 / 水 / 精华 / 乳霜 / 面膜 / 防晒 |
| `spec` | 规格 | 自由文本 |
| `incis` | 核心成分（INCI） | 分隔符统一 `、`，用于方案引擎 L2 命中 |
| `claims` | 功效宣称 | 供 catalog 与话术使用；与合规审核器口径一致 |
| `concerns` | 适用肌肤问题 | 词表见 §3.2，用于方案引擎 L1 反查 |
| `mechanism` | 作用机理 | 自由文本，用于 L3 命中 |
| `recordNo` | 备案号 | 与原料追踪的备案号不同表，不交叉去重 |
| `owner` | 委托方 / 持有方 | |
| `factory` | 生产方 | |
| `priceRetail` | 零售价 | **禁止进入任何 AI 请求体**（见 §3.5） |
| `priceSupply` | 供货价 / 底价 | 同上，且**仅本机存储，不进 catalog 产物** |
| `image` | 图片文件名 | 见 §2.6 |
| `status` | 状态 | 在售 / 待上市 / 停售 |
| `remark` | 备注 | |

> 若模板 17 列与本表不一致，以模板为准，仅调整 `field-map.json` 与规范化 key 的对应，不改导入代码。

### 2.2 存储格式与落盘位置

**两层，职责分离：**

| 层 | 载体 | 路径 | 是否进 git |
| --- | --- | --- | --- |
| 运行时主库 | localStorage `sb_product_archive_v1` | Electron userData 下 Chromium Local Storage（由运行时管理，不手工指路径） | **不进 git** |
| 交换快照 | JSON 文件 | `data/product-archive/archive.json` | **不进 git** |
| 导入原件 | TSV 原件 + 预警 txt | `data/product-archive/imports/` | **不进 git**（含供货价） |
| 图片 | jpg/png/webp | `data/product-archive/images/` | **不进 git** |
| 构建产物 | 静态页 | `build/catalog/` | **不进 git** |
| 契约文件 | 目录约定 / 字段映射 / 脱敏样例 | `data/product-archive/README.md`、`field-map.json`、`sample.tsv` | **进 git** |

**主库结构（localStorage）：**

```json
{
  "v": 1,
  "updatedAt": 1789000000000,
  "source": { "file": "<导入文件名>", "sha256": "<TSV 字节哈希>", "importedAt": 1789000000000, "rows": 128 },
  "items": [
    {
      "id": "pa_<code>",
      "code": "CHR-SO-2601",
      "name": "芮澜舒缓修护精华",
      "effCode": "SO",
      "category": "精华",
      "spec": "30ml",
      "incis": ["神经酰胺 NP", "泛醇"],
      "claims": "舒缓、保湿",
      "concerns": ["泛红", "刺痛"],
      "mechanism": "补充屏障脂质，降低经皮水分流失",
      "recordNo": "粤G妆网备字2026XXXXXX",
      "owner": "花洲艾坊",
      "factory": "",
      "priceRetail": "",
      "priceSupply": "",
      "image": "CHR-SO-2601-01.jpg",
      "status": "在售",
      "remark": ""
    }
  ]
}
```

**`.gitignore` 追加（实现批执行）：**

```gitignore
data/product-archive/*
!data/product-archive/README.md
!data/product-archive/field-map.json
!data/product-archive/sample.tsv
build/catalog/
```

**一致性约定：**
- 导入 = 全量替换 `items`（同一 `sha256` 重复导入给出「无变化」提示），不做增量合并，避免半更新。
- 导入前自动把上一版主库写入 `sb_product_archive_prev_v1`（单槽，便于回滚）。
- 产品看板 `chirileane.product.board.v1` **不回写**：档案库是主数据，看板继续只管阶段流转；两者以 `code` 弱关联，冲突时以档案库为准并提示。

### 2.3 导入链路顺化（新原料追踪页 · 上传表格文件）

目标是「原生直接吃」，不新增页面、不改 `importPaste` 与既有解析函数：

1. **扩展名**：`accept=".csv,.txt,.tsv,.xlsx,.xlsm,.txt"` → 实际写 `.csv,.txt,.tsv,.xlsx,.xlsm`；`.tsv` 走既有文本分支（`splitCells` 已支持 `\t` 优先切分），无需新解析器。
2. **编码**：仅承诺 UTF-8（含 BOM，现有 `replace(/^\uFEFF/,'')` 已处理）。GBK/ANSI 乱码 → 明确报错「请另存为 UTF-8 后重试」，不做编码嗅探。
3. **表头别名**：沿用 `headField()`，仅在 `HEADDEF` 内补常见别名（如「原料名称 / 标准中文名称」「INCI / INCI 名称」「备案号 / 备案编号」「持有人 / 备案人」「状态 / 目录状态」）。**不新增第二套表头逻辑**。
4. **预警 txt 串联（可选第二步）**：同一导入区再给一个「上传预警 txt」入口，格式约定 `备案号<TAB>提示文本`，逐行匹配 `m.no`：
   - 命中 → 写 `monitorNote`（新增字段，不影响 `MAT_ORDER` 六列渲染与既有导出）；
   - 未命中 → 汇总为「N 条预警未匹配到原料，已列入待核对清单」，只提示不阻断；
   - 文件缺失/格式不符 → 不影响主 TSV 导入结果。
5. **导入结果回执**：沿用 `pasteMsg` 文案模板（新增 / 跳过重复 / 跳过空行 / 已识别表头），追加「预警命中 N 条」。
6. **明确不做**：药监局目录抓取、自动比对更新、定时任务。

### 2.4 载体取舍：新增工具页 vs 挂现有页

**结论：新增第 12 个工具页 `product-archive.html`（研发组），不挂在看板或工作台内。**

| 维度 | 新增工具页（推荐） | 挂产品看板新页签 | 挂配方工作台新页签 |
| --- | --- | --- | --- |
| 文件体积 | 独立可控（新文件 ~1.2k 行） | 看板 1.3k 行 → 再涨 60%+ | 工作台已 5.7k 行，再涨会拖慢首屏（补六实测 DCL 已到 535ms） |
| 主数据职责 | 与看板（阶段流转）解耦，职责单一 | 看板同时管阶段与主数据，易双写打架 | 工作台是配方编辑器，不是主数据表 |
| 改动风险 | 新增文件，零回归面 | 改现有 1.3k 行看板，需全量回归 | 改 5.7k 行工作台，补六刚做过提速，不宜再动 |
| catalog 联动 | 导出快照天然解耦 | 需从看板内部再抽一次 | 同左 |
| 工具登记成本 | 双份 manifest 各加 1 条 | 0 | 0 |
| 原件仓 SOP | **不涉及**（原件仓只存 9 个老工具及 4 个已同步工具） | 涉及 | 涉及 |

**原件仓 SOP 判定**：`D:\SkinBuddy-Tools\` 为老工具唯一原件仓。新增工具**不进入原件仓**（无历史原件可比对）；但**必须**同步登记 `resources/tools/manifest.json` 与 `src/renderer/pages/workbench/manifest.ts`（含 `iconId`），并把新 HTML 放入 `resources/tools/`，随包 `app.asar.unpacked/resources/tools/` 校验 SHA256 一致。

**页面骨架（复用现有工具品牌头与 token，不新造视觉语言）**：
`品牌头（48px LOGO + 标题）` → `工具条（导入 TSV / 导入预警 txt / 导出快照 / 导出 JSON / 搜索）` → `档案表（17 列按需横向滚动，首列冻结：编号 + 名称 + 功效码徽标）` → `详情抽屉（编辑单条 + 图片预览）` → `底部状态条（上次导入时间 / 行数 / 快照哈希前 8 位）`。

### 2.5 功效码与 `sb-code-registry.js` 单一数据源对齐

**规则（全部通过 `window.SbCode` 调用，档案库内不得出现第二份码表）：**

1. **落库只存 `effCode`**。中文功效名一律 `SbCode.get(code).cn` 派生，不落自由文本，避免「美白 / 美白淡斑 / 提亮」三套说法。
2. **导入映射**：TSV 若给的是中文功效 → `SbCode.byCn(中文)`；
   - 命中且 `status === '在用'` → 落码；
   - 命中但 `status === '封存'` → **不落码**，进「待人工确认」队列，行级提示「封存码不可用于新产品」；
   - 0 命中 → 进「待人工确认」队列，提供「新增功效码」入口（走 `SbCode.validateNewCode` + `SbCode.add`，两字母、一码一功效、全表碰撞检查）；
   - 多命中（名称关键词）→ 复用 `SbCode.matchEffects(name)`，`needPick === true` 时禁止自动落码。
3. **已有行不改指**：`legacy: true` 的四个码（SO/NJ/JZ/KZ）在档案库中视为「合法存量」，允许保留在存量行上，但**不允许新增行使用**。
4. **编号生成**：档案库「新增产品」如需生成编号，必须走 `SbCode.planProductCode(name, products, effectCn)`，禁止本地拼串；与看板/研发记录/打样工单同源。
5. **快照导出时附带码表版本**：`source.registryUpdatedAt` + `effCode` 全量校验，任何一行 `SbCode.get(effCode) === null` → 导出失败并列出问题行。

### 2.6 图片字段（TSV 导不出附件）

**一期（本批实现范围）：文件名约定 + 本地目录，不做二进制上传。**

- 命名约定：`<产品编号>-<两位序号>.<jpg|png|webp>`，例 `CHR-SO-2601-01.jpg`；TSV 图片列写**文件名**（多图用 `;` 分隔）。
- 图片放 `data/product-archive/images/`，与快照同目录族，不进 git。
- 页面渲染：`file://` 相对路径直接引用；缺失文件 → 统一占位图 + 行级「图片缺失」徽标（不阻断编辑）。
- 导出快照时**不改写**图片字段，catalog 构建时按同名复制/引用。

**二期（不在本批）：** 拖拽上传 + Blob 存 IndexedDB、飞书附件 API 拉取、图片裁剪与 WebP 转换。

**明确不做：** 把 base64 图片塞进 localStorage（会撞 5MB 配额，且拖慢首屏）。

### 2.7 验收标准（任务 1）

- 同一 TSV 连续导入两次，第二次提示「无变化」，`items` 与 `updatedAt` 不变。
- 17 列任一 `required` 列缺失 → 整批拒收，错误信息含列名与行号，主库不受影响。
- 中文功效导入：命中在用码 → 落码；命中封存码 / 0 命中 / 多命中 → 全部进待确认队列，**0 条自动落码**。
- 导出快照：所有 `effCode` 通过 `SbCode.get()` 校验；`priceSupply` 不出现在 `build/catalog/` 任何产物中。
- 导入不产生未捕获异常；`sb_product_archive_prev_v1` 保留上一版可回滚。

---

## 3. 任务 2 · 出口 A · 方案引擎

**场景**：美容院 / 皮肤管理店输入客户肌肤问题一段话 → 输出「产品搭配方案 + 早晚护肤流程 + 使用话术」。

### 3.1 输入输出契约

**输入（人填）**：`concernText`（一段话，≤500 字）、`channel`（到店/家居，影响流程详略）、可选 `budgetBand`（低/中/高，仅用于排序加权，**不落任何价格**）、可选 `avoid`（禁忌成分关键词）。

**输出（结构化，可导出纯文本）**：

```
问题定位 → 核心单品（1–2 个）→ 配品逻辑 → 早晚流程 → 使用话术
```

**存储**：`sb_scheme_case_v1` = `{ v:1, cases:[{ id, at, concernText, effectCodes, picks, flow, script, edited:{...} }] }`，单案例上限 50，总量上限 200（超限按时间裁旧）。

### 3.2 问题 → 功效码映射（可解释规则，纯本地确定性）

**载体**：新增 `resources/tools/sb-concern-rules.js`（与 `sb-code-registry.js` 同风格的 IIFE，零依赖、零网络），暴露 `SbConcern.match(text)`。

**规则条目结构**：

```js
{ id:'rp-barrier', keywords:['泛红','刺痛','灼热','敏感','屏障','激素脸','术后'], effect:'RP', weight:3,
  reason:'屏障受损 / 敏感泛红类主诉' }
```

**匹配规则**：

1. 中文关键词子串命中（去空白、全半角归一），一条规则命中记一次，`weight` 累加。
2. 每个功效码汇总得分，按分数降序取前 3 个作为目标码；同分按码表顺序（`SbCode.list()` 顺序）稳定排序。
3. **可解释**：每条命中必须能在 UI 上展开为「客户原话片段 → 规则 id → 功效码 → 中文功效」三元组，禁止只给结论。
4. **封存码强制排除**：`NJ / JZ / KZ` 任何情况下不得成为目标码；对应问题域（净颜 / 紧致 / 抗皱）进入「待人工判定」，并提示「该功效域当前无在用码，请先在注册表新增」。
5. **0 命中兜底**：不猜码，输出「未能定位功效域，请人工选择」，并列出全部在用码供点选。
6. 用户可在 UI 上手动增删目标码；手动改动写入本案例 `edited`，**不回写** `sb_concern_map_v1` 规则库（规则库仅由「新增问题词」入口显式维护）。

**初始规则表（实现批落地，码仅限在用集合）：**

| 客户主诉关键词 | 目标码 | 依据 |
| --- | --- | --- |
| 泛红 / 刺痛 / 灼热 / 敏感 / 屏障 / 激素脸 / 术后 | RP 修护 | 屏障修复优先 |
| 干燥 / 紧绷 / 起皮 / 缺水 / 卡粉 | HY 保湿 | 补水锁水 |
| 出油 / 油腻 / 毛孔粗 / 脱妆 / 大油田 | OC 控油 | 控油调节 |
| 爆痘 / 闭口 / 粉刺 / 红肿痘 / 痘印 | AC 祛痘 | 痘痘肌 |
| 色斑 / 黄褐斑 / 晒斑 / 色素沉着 | DS 祛斑 | 色素类 |
| 暗黄 / 提亮 / 肤色不均 / 熬夜脸 | WH 美白 | 提亮类 |
| 角质厚 / 粗糙 / 鸡皮肤 / 搓泥 | EX 去角质 | 代谢类 |
| 黑头 / 油脂堵塞 / 深层清洁 | CL 清洁 | 清洁类 |
| 晒后 / 防晒 / 光老化 | SU 防晒 | 光防护 |
| 痘敏混合 / 又油又红 | AC + RP | 复合主诉取前 2 |
| 细纹 / 法令纹 / 松弛 / 初老 | **无在用码** | 待人工判定 / 新增功效码 |
| 净颜 / 净肤 | **无在用码**（NJ 封存） | 待人工判定 / 新增功效码 |

### 3.3 检索排序（成分 / 功效 / 机理三级命中）

**候选池**：档案库 `status === '在售'` 且 `effCode` 有效的全部产品；`priceSupply` 不参与任何计算。

**打分（确定性，无 AI）：**

| 层级 | 命中条件 | 加分 | 上限 |
| --- | --- | --- | --- |
| L1 功效命中 | `product.effCode` ∈ 目标码集合 | +100 / 每命中一个目标码 | 200 |
| L2 成分命中 | `product.incis` 与「问题→成分词表」交集（如 泛红→神经酰胺/泛醇/积雪草） | +10 / 条 | 30 |
| L3 机理命中 | `product.mechanism` 命中主诉机理关键词（如 屏障/经皮水分流失/皮脂） | +5 / 条 | 15 |
| 剂型适配 | `category` 与该主诉的适配置型一致（如 祛痘→精华/凝胶，防晒→防晒） | +8 | 8 |
| 预算档加权 | `budgetBand` 仅对**已在本机价格表内的零售价分档**加权（低→平价品 +3） | +3 | 3 |

**硬过滤**：`status !== '在售'` 直接排除；`effCode` 命中封存码的产品仅可作为「存量可推荐」显式标注，**不得**作为核心单品（见 §3.6）。

**排序**：总分降序 → `code` 升序（稳定）。同分且同为 L1 命中时，优先 `concerns` 与客户主诉重合更多者。

**可解释**：每个候选必须返回 `hits: [{layer:'L1'|'L2'|'L3', field, matched, weight}]`，UI 上「为什么推荐它」直接渲染该数组。

### 3.4 展示结构

| 区块 | 内容 | 数据来源 |
| --- | --- | --- |
| ① 问题定位 | 客户原话摘要 + 命中规则 + 目标功效码徽标（含释义 `RP = 修护`） | `SbConcern.match` |
| ② 核心单品 | 1–2 个，卡片 = 名称 / 编号 / 功效码 / 命中原因三条 / 「锁定为核心」按钮 | 打分 Top1–2 |
| ③ 配品逻辑 | 2–4 个配品，逐个给「为什么搭它」一句话（L1/L2/L3 命中翻译成人话） | 打分 Top3–6 |
| ④ 早晚流程 | 早：清洁 → 水 → 精华 → 乳霜 → 防晒；晚：卸妆清洁 → 水 → 精华 → 乳霜（可增删步骤、可调序） | 剂型/品类排序规则 + 人工编辑 |
| ⑤ 使用话术 | 门店可直接念的 3 段：问题共情 / 方案解释 / 使用叮嘱；**禁绝对化宣称与医疗断言** | 本地模板拼装 + 可选 AI 润色 |

空态：任一层 0 命中 → 该区块显示原因与下一步建议，不留空白卡。

### 3.5 AI 层边界（铁律 14）

**载荷白名单（仅这三类，逐键 `strictObject`）：**

```ts
export const SchemeAiContextSchema = z
  .strictObject({
    concern: z.string().min(1).max(300),                 // 问题描述（已脱敏，仅主诉原文）
    effectCodes: z.array(z.string().regex(/^[A-Z]{2}$/)).max(6), // 功效码
    bands: z.array(z.enum(FORMULA_AI_BANDS)).max(40)     // 档位数（trace/low/mid/high）
  })
  .refine((v) => !hasExactAmount(v), { message: '精确含量禁止进入 AI 请求（铁律 14）' })
```

**明确禁止出现在请求体的内容（任一命中即整单拒绝）：**
产品名称、产品编号、INCI 全成分表、精确含量 / 百分比 / 合计、零售价、供货价、底价、成本、毛利、报价、供应商名、备案号、客户姓名/电话。

**三层校验（一层不少，全部复用现有实现模式）：**

| 层 | 位置 | 机制 | 失败表现 |
| --- | --- | --- | --- |
| 第 1 层 | 工具内（`sb-scheme-engine.js`） | `AI_EXACT` 正则前置拦截 `concern` | 本地弹窗拦截，桥调用计数必须为 0 |
| 第 2 层 | IPC 边界 [workbench.ts](file:///d:/dev/skinbuddy/src/main/ipc/handlers/workbench.ts) | `z.strictObject` 拒绝多余字段；`hasExactAmount` 递归扫全载荷 | 抛错，请求不发出 |
| 第 3 层 | 工具内 | `aiHasExactAmount(payload)` 递归自检（与工作台同实现） | 同上，本地拦截 |

**价格护栏（铁律 14 的扩展，同属第 1/3 层）**：新增 `PRICE_HINT = /(?:¥|￥|RMB|元|报价|供货价|底价|成本|毛利)/i`，命中即拦。理由：价格泄漏与含量泄漏同属商业机密，且方案引擎会接触档案库价格字段，必须在发请求前切断。

**超时与日志（沿用现状）**：桥接 `askAI` 180s，主进程 150s 主动 abort；请求体全文日志保留作铁律 14 自证。

**AI 只做「话术润色」与「机理转述」，不做选品**：选品、排序、流程全部本地确定性计算，AI 不可改变 `picks` 与流程步骤，只允许改写 ⑤ 话术文本。AI 不可用时，⑤ 走本地模板，功能不降级为不可用。

### 3.6 人工可编辑位（人定 vs 引擎输出）

| 字段 | 归属 | 说明 |
| --- | --- | --- |
| 客户问题描述 | **人定** | 唯一输入源，引擎只读 |
| 禁忌成分 / 预算档 / 渠道 | **人定** | 参与过滤与加权 |
| 目标功效码 | **引擎建议 + 人可改** | 引擎给 1–3 个带理由；人工可增删，改动记 `edited.codes` |
| 核心单品锁定 | **人定** | 引擎给 Top1–2 建议，人工「锁定」后不再被重算覆盖 |
| 配品清单 | **引擎输出 + 人可增删** | 改动记 `edited.extras` / `edited.removed` |
| 早晚流程步骤 | **引擎草案 + 人可调序/增删** | 改动记 `edited.flow` |
| 使用话术 | **引擎/模板草稿 + 人可全文改写** | AI 润色仅作用于此处 |
| 存量为封存码产品 | **人定才可入方案** | 必须显式勾选「存量可推荐」，且 UI 标注，不进核心单品 |

所有人工改动随案例一起存 `sb_scheme_case_v1`；「重新计算」只覆盖未被锁定的部分。

### 3.7 验收标准（任务 2）

- 12 条主诉样例 → 期望码集合逐条比对通过；封存码 0 次命中（NJ/JZ/KZ）。
- 排序：构造 10 个产品（L1/L2/L3 各档），得分与顺序可人工复算一致；同分稳定。
- 铁律 14：含 `3%` 的主诉、含 `¥168` 的主诉、含 `供货价` 的载荷 → 全部本地拦截，`window.sbBridge.askAI` 调用计数 0。
- 正常案例：捕获桥接请求体 JSON，键集合严格等于 `{ask, schemeContext:{concern, effectCodes, bands}}`，无产品名、无价格、无备案号。
- AI 不可用（断桥）→ ⑤ 话术回落本地模板，其余区块正常。

---

## 4. 任务 3 · catalog 联动（只出规格，不动线上站）

### 4.1 构建脚本方案

**位置**：`scripts/catalog/build-catalog.mjs`（Node ESM，零第三方依赖）。
**输入**：`data/product-archive/archive.json`（§2.2 快照）+ `resources/tools/sb-code-registry.js`（只读，取码表）。
**输出**：`build/catalog/`（不进 git）

```
build/catalog/
  index.html                # 产品册索引（保持现有版式）
  <code>.html               # 每款产品详情页（现有模板 + 「搭配方案」模块）
  assets/                   # 复用现有静态资源，图片从 images/ 复制
  build-manifest.json       # { generatedAt, sourceSha256, pages:[{code, file, sha256}] }
```

**步骤**：
1. 读快照 → 校验每行 `effCode` 可被 `SbCode.get()` 解析（用 `node:vm` 在沙箱上下文加载 IIFE 取 `SbCode.SEED`，**不复制码表、不 require 浏览器全局**）。
2. 校验 `status === '在售'` 才生成详情页；其余生成 `noindex` 的存档页或跳过（默认跳过，写 manifest）。
3. 详情页模板 `scripts/catalog/templates/detail.html` 占位符替换（`{{code}} {{name}} {{claims}} {{incis}} {{category}} {{spec}} {{image}} {{scheme}}`），全部走 HTML 转义。
4. 「搭配方案」模块内容来自档案库 `concerns` + `mechanism`，按 §3.2/§3.3 的同源规则离线预计算并内联为静态 HTML（**运行时零 JS 请求、零网络**）。
5. 生成 `build-manifest.json`，写 `sourceSha256 = sha256(archive.json)`。
6. `--check` 模式：重算后与现有 `build/catalog/build-manifest.json` 比对 `sourceSha256` 与各页 `sha256`，不一致 exit 1（用于「改了档案库忘了重建」的拦截）。

**禁写清单**：`priceSupply`、`factory`（非公开）、`recordNo`、`remark`、任何内部备注，一律不进入产物；脚本内置字段白名单，白名单外字段不得渲染。

### 4.2 单一数据源一致性保障

| 风险 | 保障 |
| --- | --- |
| 档案库改了、catalog 没重建 | `--check` 哈希比对 + 构建产物顶部 HTML 注释 `<!-- source-sha256: xxx; generatedAt: ... -->` |
| 码表与页面口径不一致 | 构建时全量 `SbCode.get()` 校验，未注册码直接失败 |
| 两处各写一份搭配逻辑 | 搭配规则以 §3.2/§3.3 为准，构建脚本调用同一个 `sb-concern-rules.js` + 同一打分函数（抽成纯函数模块，工具与脚本共用） |
| 手工改了产物 | 产物目录不进 git、每次构建全量重建（先清空 `build/catalog/`），不做增量 |

**部署**：本批不部署。产物由人工上传到 `skinbuddy.cn/catalog/`，上传前跑一次 `--check`。

### 4.3 noindex 约束（不得改动）

- 每个详情页与索引页必须保留 `<meta name="robots" content="noindex,nofollow">`。
- 构建脚本**断言**产物含该 meta，缺失则整批失败退出（防止模板改版时被搜索引擎收录）。
- 不生成 `sitemap.xml`、不生成 `robots.txt` 覆盖线上现有文件、不提交任何搜索引擎站长平台。
- 站内链接仍为「仅链接可达」，不新增导航入口。

### 4.4 验收标准（任务 3）

- `node scripts/catalog/build-catalog.mjs --check` 在快照未变时 exit 0；手动改一行 `claims` 未重建 → exit 1 并指出差异页。
- 产物逐页 grep：`noindex` 命中 100%；`供货价|底价|成本|recordNo` 命中 0。
- 任一页 `effCode` 未注册 → 构建失败并列出行号。
- 本批对线上站 0 改动（只读拉取现有页面作模板基线）。

---

## 5. 任务 4 · 登记（本批不出规格）

| 编号 | 事项 | 归属批 | 关键约束（登记即生效） |
| --- | --- | --- | --- |
| 4-1 | 配方金库（存档 / 调出 / 对比） | 后续批 | 与 `cfw_formula_lib_v1`、`cfw_formula_versions_v1` 的边界需先定，避免三套存档并存 |
| 4-2 | 出口 B 贴牌定制（成本倒推 / 效果正推） | 后续批 | AI 只用**区间值**；铁律 14 三层链原样沿用；成本/底价禁入请求体 |
| 4-3 | 原料 A 级白名单补全（100–300 常用原料全字段） | 后续批 | 与 `ingredient-database` 内置字典、`cfw_material_db_v1` 去重，不新建第四份原料表 |
| 4-4 | 补七 UI 小修：历史条目数初始显 0 点开才刷新；历史按钮与归档徽标未对齐 | 后续批 | 仅 `formula-workbench.html` AI 面板；功能零改动 |

---

## 6. 开放问题（需用户拍板，随执行门一并回答）

1. **17 列模板**：请提供《花洲艾坊产品档案库模板.xlsx》或导出的 TSV 原件（可脱敏），否则任务 1 只能停在 `field-map.json` 骨架。
2. **紧致 / 抗皱 / 净颜 无在用码**：是新增功效码（如 `TN` 紧致 / `KZ` 解封不可行 / `NJ` 解封不可行），还是这三类问题暂不进入方案引擎？
3. **图片一期**是否接受「文件名约定 + 本地目录」？若要求直接吃飞书附件，需要另开 API 授权，超出本批。
4. **方案引擎载体**：独立工具页（第 13 个）还是并进「客户档案」页签？建议独立，理由同 §2.4。
5. **catalog 模板基线**：请提供 `skinbuddy.cn/catalog/` 现有页面源码（只读），否则 §4 的模板占位符只能是草案。
6. **档案库与看板弱关联**是否可接受（不做双向同步）？

---

## 7. 纪律与执行门

**执行门（本批到此为止，等用户明确授权后才开工实现）：**

- [ ] 用户确认任务 1–3 规格（含 §6 开放问题的取舍）
- [ ] 用户提供 17 列模板 / TSV、catalog 现有页面源码
- [ ] 授权后方可动功能代码；实现顺序按 `tasks.md`
- [ ] 实现批铁律：不改启动密码与免密、不碰 `lock.bypass`、不出包、不刷新 `latest.yml`、不宣称完成
- [ ] 每个实现批次结束跑 `node .verify/v125/smoke-ai-research.mjs`（必须 30/30）+ 本批新增 smoke

**任务 0 收编提交（已完成）：**

| commit | 内容 |
| --- | --- |
| `a253df8` | 构建与打包历史欠账（bridge preload 入口、`npmRebuild`、`dist-*` 排除、rebuild 闸门、发布说明） |
| `e3de025` | 品牌定制老底（内置助手人格文本、对话头像回退、欢迎页本地模型入口） |
| `9aff975` | 工作台工具页品牌头与卡片图标（含 `ingredient-database.html` 历史未提交样式 hunk） |
| `1d5fb5f` | 本地备份与本地模型历史欠账（备份目录与文件刷新、闲置卸载可配置、Ollama 面板与设备示意图） |
| `961d6a4` | 数据迁移兼容与旧品牌清洗（工作区重定位兜底、内置助手人格改写、助手/消息快照 seeder） |

> 收编原则：只提交、不改功能；hook 自动格式化的改动（`before-pack.js` 换行、TSX import 排序、`ProcessHost.ts` / `OllamaSettings.tsx` 排版）一并入库，无逻辑变更。
> 7 张历史 smoke 截图（`smoke-*.png`，v1.0.6c 遗留）已移出仓库根目录到 `.verify/legacy-smoke/`（gitignored），未删除。
