# 补八 · UI 打磨批（规格草案，待终审）

- 状态：**草案 v2 / 5 项决策已回填（见 §7），只出规格不落码**，等规格全文终审后再开工
- 范围：`resources/tools/product-archive.html`、`resources/tools/scheme-engine.html` 两个单文件工具页
- 前置批次：v1.3 T3（目录构建）/ T5（图片字段）/ 功效码多选修复（087cc1c）均已通过
- 原则：只改表现层与交互反馈，**不动**数据契约、localStorage 键、评分逻辑、AI 边界与既有铁律

---

## 1. 现状与问题

### 1.1 产品档案库表格列宽失控

- 表头 10 列（[product-archive.html](file:///d:/dev/skinbuddy/resources/tools/product-archive.html#L276-L286)）：`SKU/产品名称/功效码`（sticky 首列）、产品系列、产品类别、规格净含量、适用肌肤问题、使用流程位置、搭配角色、建议零售价、备案编号、状态。
- 首列被死锁在 `min-width:300px;max-width:360px`（[L105](file:///d:/dev/skinbuddy/resources/tools/product-archive.html#L105)），其余列宽度完全由内容撑开。
- 全表 `td{white-space:nowrap}`（[L104](file:///d:/dev/skinbuddy/resources/tools/product-archive.html#L104)，表头同 L101）：`适用肌肤问题`、`使用流程位置`、`搭配角色` 这类长文本只能一路拉宽，导致右侧短列（价格、状态）被挤到视口外，横向滚动条出现但列宽分布毫无规律。

### 1.2 方案引擎页单列纵向堆叠

- 现行结构（[scheme-engine.html](file:///d:/dev/skinbuddy/resources/tools/scheme-engine.html#L164-L271)）：顶栏 → `.ds-bar` 数据源状态条 → `.input-panel` 输入区 → `.content` 五区块。
- 输入区 + 状态条占据首屏上部约 260–320px，生成方案后必须向下滚动才能看到结果；结果区与外层 `.content`（[L79](file:///d:/dev/skinbuddy/resources/tools/scheme-engine.html#L79) `flex:1;overflow:auto`）共用同一根滚动条，滚动结果时输入区一起被带走。
- 五区块 `sec-locate / sec-core / sec-pair / sec-flow / sec-script` 各自独立成卡，但没有折叠能力。

### 1.3 交互反馈缺口

| 场景 | 现状 | 问题 |
| --- | --- | --- |
| 数据源缺失时点「生成方案」 | `btnGen.disabled = !(archive && scheme)`（[L316](file:///d:/dev/skinbuddy/resources/tools/scheme-engine.html#L316)） | 按钮灰掉，点击**完全无反应**，用户不知道缺什么 |
| 生成过程 | 同步计算，无 loading | 数据量大时按钮无变化，疑似卡死 |
| 空问题描述 | `showBanner('请输入客户肌肤问题描述')`（[L623](file:///d:/dev/skinbuddy/resources/tools/scheme-engine.html#L623)） | 提示在输入区顶部 banner，滚动后不可见；无焦点回落 |
| 区块展开/收起 | 无此能力 | 结果长时无法收纳已完成区块 |

---

## 2. 需求一：产品档案库表格列宽重排

### 2.1 方案

1. 表格改 `table-layout:fixed` + 显式 `<colgroup>`，用权重百分比分配列宽（总和 100%），首列独立固定：
   - sticky 首列：`width:320px`（保持 `min-width:300px;max-width:360px` 现状约束）
   - 长文本列（产品系列 / 适用肌肤问题 / 使用流程位置 / 搭配角色）：各 9%–12%
   - 短列（产品类别 / 规格净含量 / 建议零售价 / 备案编号 / 状态）：各 7%–9%
2. 长文本列解除 `nowrap`：`white-space:normal` + `overflow-wrap:anywhere` + 最多 2 行（`-webkit-line-clamp:2`），完整内容进 `title` 属性，hover 可看全文。
3. 短列保持 `nowrap` 定宽，价格/状态不换行。
4. 表格总宽小于容器时按权重铺满；小于最小可读宽度（约 1120px）时容器横向滚动，不压缩 sticky 列。

### 2.2 验收标准

- 1440 与 1280 两种窗口宽度截图各 1 张，无列错位、无行高跳动。
- `适用肌肤问题` 取样本中最长值，渲染不超过 2 行且不撑出列宽。
- 横向滚动时 sticky 首列保持不动、阴影不丢。
- 表头与单元格列宽逐列一致（计算样式断言）。

---

## 3. 需求二：方案引擎页改左右布局

### 3.1 参照对象

客户档案页的左右结构（[customer-archive.html](file:///d:/dev/skinbuddy/resources/tools/customer-archive.html#L89-L92)）：

```
.layout{flex:1;min-height:0;display:flex;gap:16px}
.list-panel{flex:0 0 30%;min-width:290px;max-width:420px}
.detail-panel{flex:1 1 70%;min-width:0}
.list{flex:1;overflow-y:auto}      .detail-body{flex:1;overflow-y:auto}
```

窄屏（`<760px` 量级，原 L314-319）退回上下堆叠。

### 3.2 方案

- 顶栏保持横跨整宽。
- 新增 `.engine-layout{display:flex;gap:16px;flex:1;min-height:0;padding:16px 24px 24px}`：
  - **左栏（固定）** `flex:0 0 360px; width:360px`（**不可拖拽**，本批不做调宽），内部纵向排列、自身独立滚动：
    1. 客户肌肤问题 textarea
    2. 预算档 / 适配置型
    3. 操作按钮组（生成 / 重新计算 / 保存 / 导出 / 案例）
    4. **数据源状态灯**：原 `.ds-bar` 三枚 chip（产品档案库 / 方案库 / 命名对照表）搬进左栏底部，与 `#dsStatus` 合并为「状态区」
    5. 种子导入两个按钮
  - **右栏（结果）** `flex:1 1 auto; min-width:0; display:flex; flex-direction:column`：内部 `.sections{overflow-y:auto}` 独立滚动，滚动右栏时左栏纹丝不动。
- 案例列表面板（`#casePanel`）留在左栏内，作为可折叠抽屉，避免挤压结果区。
- 响应式：`<1180px` 时 `.engine-layout` 改纵向，左栏取消固定宽度、`max-height:45vh` 内部滚动；右栏最小高度 420px。

### 3.3 验收标准

- 1366×768：首屏同时可见左栏完整操作区和右栏「问题定位」区块。
- 生成方案后把右栏滚到第 5 区块，左栏 top/高度不变（`getBoundingClientRect` 断言前后一致）。
- 数据源灯三枚 chip 的 ok 态与 `btnGen` 可用态严格一致。
- 1180px 以下纵向堆叠，无横向溢出。

---

## 4. 需求三：交互反馈补全

### 4.1 生成按钮 loading 态

- 点击后立即：`btnGen` 加 `.loading`（禁用 + 旋转图标 + 文案「生成中…」），同时 `btnRecalc/btnSave/btnExport` 临时禁用，防止重入。
- 因为 `generate()` 是同步计算，需在计算前让出一帧（`requestAnimationFrame` 后接 `setTimeout(0)` 或 `await new Promise(r=>setTimeout(r,0))`）保证 loading 被绘制。
- 结束分支统一收敛：成功、无命中、异常三种路径都必须在 `finally` 里恢复按钮态。
- 计算超过 1200ms 时追加副文案「方案较复杂，请稍候」。

### 4.2 空数据时点击给出可见提示

- **禁用态改为可点击**：`btnGen` 移除原生 `disabled`，用 `.is-idle` 弱化样式（视觉上仍像不可用），但保留点击响应，点击时按原因给提示：
  - 档案未加载 → 「产品档案库未加载：请到「产品档案库」页导入 TSV 建立档案」
  - 方案库未加载 → 「方案库未加载：请点击下方「导入方案库种子」」
  - 问题为空 → 「请先填写客户肌肤问题」，同时 textarea 聚焦 + 一次 300ms 抖动 + 红色描边
- 提示渲染在**按钮正下方的 inline hint**（不依赖顶部 banner，避免滚出视口），6 秒后淡出；同时保留 banner 作为冗余提示。
- 左栏状态区对应 chip 同步高亮一次（呼吸动画 1 次），形成「提示 → 去哪修」的闭环。

### 4.3 区块展开/收起 + 过渡

- `sec-head` 变为可点击按钮（`role="button"`、`tabindex="0"`、回车/空格可切换），右侧加 chevron，展开时旋转 180°。
- 收起动画用 `grid-template-rows: 1fr → 0fr` + `opacity` 过渡，时长 180ms、`var(--ease)`；不做 `height` 数值动画，避免重排抖动。
- 状态持久化到 `sb_engine_fold_v1`（**localStorage，跨会话保留**），生成后保留用户折叠偏好。
- 「全部展开 / 全部收起」按钮本批**不做**（终审未纳入）。

### 4.4 验收标准

- 点击生成期间按钮文案为「生成中…」且不可再次触发；结束后恢复。
- 数据源缺失时点击生成，1 秒内出现 inline 提示且 chip 高亮，页面不滚动。
- 空问题点击生成：textarea 获得焦点、有抖动、有提示。
- 连续点击某个 sec-head 3 次无高度抖动；折叠后仍可正常生成并保留折叠状态；刷新页面保持上次折叠状态。

---

## 5. 影响面与约束

| 文件 | 变更性质 | 需同步 |
| --- | --- | --- |
| `resources/tools/product-archive.html` | 仅表格 CSS + `<colgroup>` + 单元格类名 | 无（TSV/快照契约不变） |
| `resources/tools/scheme-engine.html` | 布局重构 + 交互状态机 | 无（localStorage 键、`SbScheme/SbScore/SbCaseStore` 调用不变） |

- 保持零依赖 IIFE 与 `global.SbXxx` 暴露方式不变。
- 不新增业务数据键；仅新增 UI 偏好键 `sb_engine_fold_v1`。
- 封存码 SO/NJ/JZ/KZ 零引用、`priceSupply` 不参与评分、AI 只润色话术——本批不触碰。
- Oxfmt 会格式化 HTML/CSS，提交前需跑 pre-commit。

---

## 6. 交付与验收集

1. `.verify/v131/` 新增三个 CDP 验收脚本：
   - `table-columns.mjs`：列宽计算样式、长文本 clamp 行数、sticky 首列
   - `engine-layout.mjs`：左右栏 boundingBox、独立滚动、响应式断点
   - `engine-feedback.mjs`：loading 文案、inline 提示、折叠动效与持久化
2. 回归：`smoke-product-archive.mjs`（71 项）、`smoke-boost5.mjs`（32 项）必须 0 failed。
3. 截图：1440/1280 表格各 1 张；1366×768 方案引擎折叠前后各 1 张。
4. 全部通过后按 `git status → 精确 git add → pre-commit` 提交，附验收原始输出。

---

## 7. 终审结论（已回填）

| # | 决策点 | 结论 |
| --- | --- | --- |
| 1 | 左栏宽度 | 固定 360px，**不可拖拽**，不做调宽 |
| 2 | 折叠持久化 | `localStorage` 键 `sb_engine_fold_v1`，跨会话保留；不做「全部展开/收起」按钮 |
| 3 | 禁用态策略 | 改为**可点击 + 点击提示缺什么数据**，用 `.is-idle` 弱化样式 |
| 4 | 长文本展示 | **2 行截断 + 省略号 + hover 全文**（`title`） |
| 5 | 响应式断点 | **1180px** 退回纵向堆叠 |

以上五条已写回 §2–§4，验收标准以 §2.2 / §3.3 / §4.4 为准；**规格全文待终审通过后才落码**。
