# CHANGES

## v1.2.5 补六 · AI 助理面板排版精修 + 工具页打开提速（2026-11-15）

> 范围：仅改 `resources/tools/formula-workbench.html`、`resources/tools/ingredient-database.html`；主进程 / preload / 铁律 14 三层校验 / 配方导出均未动。仅出 `win-unpacked`，`latest.yml` 未刷新（仍为 2026-11-13 21:23）、未生成 setup；FileVersion 维持 1.2.5。

### 任务 1 AI 助理面板排版精修（仅排版与样式）
- 1a 操作区改 3 列等宽网格：主按钮独占首行，「复制结果 / 复制纯文本 / 插入研发笔记」同行等宽（`grid-template-columns:repeat(3,1fr)` + 单行省略），消除「插入研发笔记」独占一行的空白
- 1b 历史记录行：按钮内「历史记录 + 条目数徽标」；归档状态徽标独立展示 —— 已关联配方编号绿底（`is-linked`）、未关联临时键灰底（`is-temp`）
- 1c 历史条目：时间（等宽数字）+ 归档编号徽标 + 需求摘要单行截断（`nowrap/ellipsis`，hover 显全文）+ 查看 / 复制 / 再发送
- 1d 功能与数据结构零改动：`aiHistScope/aiHistAdd`、归档键（未关联临时键）、`aiSend` 通路、铁律 14 本地拦截一字未动

### 任务 2 配方工作台 + 原料数据库打开提速（实测驱动）
- 基线（HEAD 副本 vs 当前，Edge headless + CDP，同场景 3 轮中位数）：配方 heavy navTTI 356ms；原料 heavy navTTI 739ms、DCL 639ms、load 651ms
- 瓶颈定位：两页 JS 初始化仅 14–101ms，localStorage 读写非瓶颈；主耗时是单文件 HTML 解析与首屏布局（配方 193–221ms、原料 248–316ms）。原料 300 行整表同步插入额外增加约 100ms 的 DCL/负载
- 手段：`render()` 拆出 `buildRow()`；`>100` 行时首帧同步 100 行、其余每帧 80 行 `requestAnimationFrame` 追加，`RGEN` 代际令牌防止筛选/重渲染时旧批次串入；`<=100` 行仍一次同步渲染。布局、字段、监听与计算口径不变
- 复测（同场景 3 轮中位数）：原料 heavy navTTI 739→695（-44ms / -6.0%）、DCL 639→535（-104ms / -16.3%）、load 651→543（-108ms / -16.6%）、FCP 684→632（-52ms）；5 轮复测 DCL 618→509、load 630→517 同向
- 配方页：实测无安全可裁剪项（水印构建/分片/缩小、`content-visibility` 均无复现收益，探针已全部还原），保持零改动；虚拟滚动会改变行高与自动完成定位，超出「界面与功能不变」边界，未采用

### 验证与证据
- 静态：两页内联脚本语法检查通过
- 新增 smoke：`node .verify/v125-boost6/smoke-boost6.mjs` → **15/15**（三按钮同行等宽 + 主按钮整行、绿/灰归档徽标、条目时间 + 编号 + 单行省略 + 三操作、300 行首帧 100 行与分批补齐、重渲染代际、小列表同步、行编辑仍生效）
- 铁律 14 回归：`node .verify/v125/smoke-ai-research.mjs` → **30/30**
- 未捕获异常：两页均 0
- 截图：`.verify/v125-boost6/shot-ai-panel.png`、`shot-ai-history.png`、`shot-ingredient-heavy.png`；生产包锁屏实跑 `.verify/v125-hotfix/lock-screen-real.png`
- 包内一致性：`app.asar.unpacked/resources/tools/` 两份 HTML 的 SHA256 与源文件一致
- `dist/win-unpacked/SkinBuddy Studio.exe`：FileVersion `1.2.5`，LastWriteTime `2026-11-15 17:53:23`，SHA256 `D8616568DBF36FAE5BE9FB738CAB2C9A11AC538F92E3FEDA81B3876CDF4BB6BA`；窗口启动正常、截图后 6 进程全部退出（`remaining=0`）
- 源文件 SHA256：`formula-workbench.html` `0AB0555CAAA70232FF9D02CA087718D781781E334937F543DFEC90CC2DA96D87`；`ingredient-database.html` `E8AE58D429745CE68D4445EDE77CF50F4ECA3C7A53C78C185250F7864D191AAA`
- 提速原始记录：`.verify/v125-boost6/perf-before-final.json`、`perf-after-final.json`、`perf-base-h1.json`、`perf-after-h1.json`

### 未做 / 手动项
- 未刷新 `latest.yml`、未生成正式 setup / portable；配方导出仍冻结
- 原件仓由用户手动同步（HTML 双扩展名，js 保持原名）：
  - `Copy-Item d:\dev\skinbuddy\resources\tools\formula-workbench.html D:\SkinBuddy-Tools\formula-workbench.html.html -Force`（期望 SHA256 `0AB0555CAAA70232FF9D02CA087718D781781E334937F543DFEC90CC2DA96D87`）
  - `Copy-Item d:\dev\skinbuddy\resources\tools\ingredient-database.html D:\SkinBuddy-Tools\ingredient-database.html.html -Force`（期望 SHA256 `E8AE58D429745CE68D4445EDE77CF50F4ECA3C7A53C78C185250F7864D191AAA`）

## v1.2.5 补五 · 看板编号自动化 + 工单 drift 守卫 + 研发笔记/AI 历史（2026-11-15）

> 范围：新增 `resources/tools/sb-code-registry.js`，改动 `product-lifecycle.html`、`formula-workbench.html`、`sample-order.html`；主进程 / preload / 配方导出均未改。仅出 `win-unpacked`，未刷新 `latest.yml`（仍为 2026-11-13 21:23）、未生成正式 setup；FileVersion 维持 1.2.5。

### 任务 1（P1）看板编号自动化 + 功效码注册表
- 1a 新增产品：`#pmMask` 弹窗按名称关键词自动匹配功效码并实时预览 `CHR-<功效码>-<YYNN>`；0 命中或多个命中一律不落码、确认禁用，须人工选功效；流水取全库全局最大 +1（种子库 2601–2605 → 2606）。与研发记录「新建产品并关联」共用 `SbCode.planProductCode`，不存在第二套生成实现
- 1b 补发编号：无编号卡片显示「补发编号」，流程 = 名称匹配 → 候选编号预览 → 确认落码；匹配不出或多候选时确认禁用；确认仅写 `code`，不改其他字段
- 1c 注册表：`sb-code-registry.js` 为看板 / 研发记录 / 工单共用的单一数据源。13 码 = 存量 SO 舒缓（在用）/ NJ 净颜、JZ 紧致、KZ 抗皱（封存）+ 新增 WH 美白 / DS 祛斑 / AC 祛痘 / RP 修护 / HY 保湿 / OC 控油 / SU 防晒 / CL 清洁 / EX 去角质；存量四码永不复用、永不改指，封存码不参与自动匹配；旧键 `sb_fw_effect_codes_v1` 仅在码与中文均无冲突时迁移为「历史自定义」
- 1d 三处小字：看板新增 / 补发弹窗可展开「功效码对照」（码 / 中文 / 英文词源 / 法规分类 / 状态）；工作台编号规则小字的「功效码对照」入口打开同一张表；编号预览随码显示释义（`WH = 美白 whitening`）
- 工作台关联产品无编号时只提示「请先到产品看板补发编号」，不再静默补码；新建产品弹窗改写名称后，若原功效已不在新名称命中集内则强制重判，避免沿用旧码

### 任务 2（P1）打样工单 drift 编号守卫
- 2a `checkDrift()` 先比较「工单来源配方编号」与「工作台当前配方编号」
- 2b 编号一致：保持原差额清单与「从配方工作台同步最新配方 / 工艺」入口
- 2c 编号不一致：抑制差额弹窗，横幅改为「⚠ 配方工作台当前是另一配方（当前：CHR-XX-XXXX-FXX），与本工单来源（…）不一致；为避免串码，同步已禁用…」；同步按钮禁用，显示「以当前配方新建工单」，新建复用清空 + `importFromCfw(true)` + `genOrderSuffix`，自动带对编号
- 关联配方编号下新增功效码释义小字（如 `NJ = 净颜`）

### 任务 3（P2）研发笔记 + AI 历史存档
- 3a `sb_ai_history_v1`：按配方编号归档，未关联使用临时键；历史列表时间倒序 + 问题摘要，支持查看 / 复制 / 再发送；再发送走同一 `aiSend`，铁律 14 三层校验一字未动
- 3b `sb_research_notes_v1`：「插入研发笔记」只写独立笔记库（来源 AI 助理 / 手动、时间、配方编号、内容）；研发记录新增「研发笔记」页签，支持手动新增、查看与复制；备注框 `#mNote` 存量内容不被追加或改写
- 3c 仅本机 localStorage；新增键与旧备注键并存，不迁移、不删除存量备注

### 验证与证据
- 静态：`node .verify/v125-boost5/check-syntax.mjs` 全 PASS；`node .verify/v125-boost5/test-registry.mjs` → 22/22
- 浏览器 smoke：`node .verify/v125-boost5/smoke-boost5.mjs` → **32/32**；含任务 1（自动带号 / 多义与零命中拦截 / 补发 / 工作台同源预览 / 对照表 / 释义小字）、任务 2（2d A/B/C/D 四用例）、任务 3（历史归档 / 查看复制再发送 / 3% 本地拦截且桥调用 0 / 笔记入库且备注不动 / 未关联临时键）
- AI 桥 + 铁律 14：`node .verify/v125/smoke-ai-research.mjs` → **30/30**（A~G，含 3% 本地拦截、桥调用 0、外发日志不变）
- 截图：`.verify/v125-boost5/shots/`（编号预览 + 对照表、补发预览、工作台同源预览、drift 一致 / 不一致两态、AI 历史、研发笔记）
- 包内一致性：`dist/win-unpacked/resources/app.asar.unpacked/resources/tools/` 四份文件 SHA256 与源文件逐一相同
- `dist/win-unpacked/SkinBuddy Studio.exe`：FileVersion `1.2.5`，LastWriteTime `2026-11-15 16:00:39.830`，SHA256 `7ABA511E18577F98E78713A631D45C2A376192F5EA8949D99299980F709452D9`
- 源文件 SHA256：`sb-code-registry.js` `2E968207C609C5719784E0CF8BC546BA5A26090EA29459C83209324DF11D7694`；`product-lifecycle.html` `A791E35C0972498AAC7B6C9F705F834164CFBF6433099613B27475A8641345EC`；`formula-workbench.html` `8CC4E2848704F26432644078CCEE6C32D5F0232D6887F8EFAE3FC868642663A4`；`sample-order.html` `C1586FC6DB7C3B46306525D540723A4E92E0E73B3F1B02F40B8E6D90A5136700`

### 未做 / 手动项
- 未刷新 `latest.yml`、未生成正式 setup / portable；配方导出仍冻结
- 原件仓由用户手动同步（注意原件仓为双扩展名）：
  - `Copy-Item d:\dev\skinbuddy\resources\tools\product-lifecycle.html D:\SkinBuddy-Tools\product-lifecycle.html.html -Force`
  - `Copy-Item d:\dev\skinbuddy\resources\tools\formula-workbench.html D:\SkinBuddy-Tools\formula-workbench.html.html -Force`
  - `Copy-Item d:\dev\skinbuddy\resources\tools\sample-order.html D:\SkinBuddy-Tools\sample-order.html.html -Force`
  - `Copy-Item d:\dev\skinbuddy\resources\tools\sb-code-registry.js D:\SkinBuddy-Tools\sb-code-registry.js -Force`


## v1.2.5 身份专项 · AUMID 改 com.chirileane.skinbuddy + 免密开关修复（2026-11-15）

> 范围：主进程应用身份、CN 打包配置 `appId`、启动密码免密状态与设置页取消入口。未改任何工具 html（`sample-order.html`、`formula-workbench.html` 及其余工具本批均未动）、未改配方导出、未刷新 `latest.yml`；仅出 `win-unpacked`，未生成正式 setup。FileVersion 维持 1.2.5。

### 任务 1（P0）AUMID 改 com.chirileane.skinbuddy
- 根因：CN 包内 `package.json#cherryEdition="cn"` → `getApplicationId()` 返回 Cherry Studio 上游身份 `com.cherryai.cherrystudio.cn`，与本机已安装 Cherry Studio 开始菜单快捷方式 AUMID 相同；Windows 按 AUMID 分组，SkinBuddy 运行窗口被并入 Cherry Studio 分组并显示樱桃图标
- 修复：`src/main/utils/appEdition.ts` 的 `APPLICATION_IDS.cn` 改为 `com.chirileane.skinbuddy`；`electron-builder.cn.config.cjs` 的 `appId` 同步改为 `com.chirileane.skinbuddy`，达成「运行时 AUMID = 安装包快捷方式 AUMID = `com.chirileane.skinbuddy`」三方一致
- dev 分支未动：`electronApp.setAppUserModelId` 在 `!app.isPackaged` 时仍使用 `process.execPath`；`resolveAppEdition()` 的 `CHERRY_EDITION` 判定逻辑未改
- 残留核查：运行时代码 `com.cherryai` 命中 0（main / preload / 身份 chunk）；`setAppUserModelId` 仅 `main.ts:80` 一个调用点；通知使用 Electron 原生 `Notification`（继承进程 AUMID）、跳转列表未自定义（由快捷方式 AUMID 决定）、协议注册未硬编码 AUMID，均无需改；`AppUpdaterService` 的 edition → channel 映射与更新 URL 不含 AUMID，未改
- 回归证据：缓存目录 `.verify/v125-identity/`（任务栏 UIA 分组、`Get-StartApps`、任务栏截图、asar 解包证据）

### 任务 2（P1）免密开关修复
- 核查结论：免密唯一真实存储为 `~/.cherrystudio/lock-config.json#bypassUntil`，启动门禁与设置页均经 `lock.status.get` 读取，代码中不存在第二个存储键；本次重出包内 verify 亦指向同一文件
- 统一与迁移：`LockConfigService.read()` 增加旧值归一（兼容历史 `bypass_until` 蛇形键、数字字符串、日期字符串），首次读取写回 `bypassUntil` 并移除旧键；设置页只展示未过期的免密
- 新增 `lock.bypass.clear`：无需密码、只清 `bypassUntil`，salt/hash 原样保留并返回最新状态
- 设置页：显示本地化可读截止时间（yyyy/MM/dd HH:mm）；新增「立即取消免密」按钮与生效说明，点击后即时刷新为「本机未设置免密」
- 门禁红线：未新增 bypass 通道、未延长 7 天默认值、未留测试后门；`lock.unlock` 普通解锁逻辑未改

### 验证与出包
- 单测：`LockConfigService` 7/7（含 clearBypass 保哈希、旧键迁移）；`GeneralSettings` 27/27（含免密截止展示、立即取消、过期不误显）
- asar 解包证据：`APPLICATION_IDS = { global: "com.chirileane.skinbuddy", cn: "com.chirileane.skinbuddy" }`；调用点 `electronApp.setAppUserModelId(require_reasoningSerializers.getApplicationId())`；`lock.bypass.clear` 路由与 handler 均在包内；`com.cherryai` 命中 0（main / preload）
- 出包：`dist/win-unpacked/SkinBuddy Studio.exe`，FileVersion `1.2.5`，LastWriteTime `2026-11-15 14:18:50.194`，SHA256 `DB2BFA261993BF1CE4C3E7D9CDBB495E7B9BCF5566EEB7606B3B32AAFEADF6C3`
- 手动项：任务栏固定链路（固定 → 关闭 → 从固定图标启动）与通知 / 跳转列表归属需在解锁后的真机会话目视确认

## v1.2.5 补二余项 · AI 输出锁模板 + 研发记录 UX + 窗口图标统一（2026-11-15）

> 范围：`resources/tools/formula-workbench.html` 单文件；`sample-order.html` 与配方导出板块本批未动；主进程 / preload 未改。仅出 `win-unpacked`，未刷新 `latest.yml`、未生成正式 setup。

### 任务 1（P1）AI 助理输出锁模板
- 提示词契约：`AI_TPL` 追加六段骨架（一句话开场 / 机理要点 ≤4 条 / 门店转述 / 合规红线 / 待核实清单 / 一句话总结），禁 Markdown 表格与代码块，禁精确含量与精确合计（只谈痕量/低/中等/高）；契约随 `ask` 一并发送，发送前做 500 字上限本地预检
- 输出侧校验：`aiRenderResult` 渲染前剥离表格线 / 代码块 / `#*|` 符号；命中「数字+%」时在 `#aiPreview` 标黄并显示顶部提示条「含 AI 推测数值，一切以配方工作台实际数据为准」，只提示不阻断（pH 等通用数值不硬拦）
- 新增「复制纯文本」按钮：`aiStrip` 去 Markdown 后写剪贴板，保留六段文本层级
- 结构校验：缺任一段标题时显示「结构异常」提示与「重新生成」按钮，仅手动重试，不自动重发
- 铁律 14 输入侧链路（`AI_EXACT` 前置拦截 / IPC `z.strictObject` / `hasExactAmount`）一字未动

### 任务 2（P1）研发记录 UX 五项
- 2a 临时研发号在详情输入框与版本列表卡片旁显示「临时研发号」徽标（`isTempCode` + 兼容历史 `TMP-YYMM-NN` 形态的 `sbIsTempCode`）；hover 提示维持原状
- 2b「从当前配方生成草稿」：无草稿时为主按钮，生成后降为次要按钮文案改为「重新生成研发记录草稿」
- 2c「+新建」改为「新建产品并关联」弹窗：预填当前配方名，实时预览编号（`将生成：CHR-XX-YYNN（功效码 XX）· 配方编号 CHR-XX-YYNN-F01`），确认后建产品档案并关联，临时号自动转正
- 2d 编号规则小字：研发记录编号提示与新建弹窗内各附一行规则说明（主码 + F 版次 / SO 工单 / SV 批次后缀构成）
- 2e 草稿漂移：草稿存 `sig`（rows + pH + 名称 + 工艺 FNV-1a）；`save()` 后 120ms 去抖比对，来源变更时显示「来源配方已更新」提示条 +「刷新草稿」按钮；手动刷新才覆盖，未刷新不触碰用户编辑内容

### 任务 3（P3）窗口图标统一（只排查，不改代码）
- 生产 Windows 分支未设置显式窗口 icon（仅 `isDev && isWin` 与 Linux 分支设置），运行中主窗口 `WM_GETICON` 大/小图标句柄均为 0，任务栏图标回退到 exe 内嵌图标（`build/icon.ico`，已为品牌图标）
- 另发现：CN 版 `getApplicationId()` 仍为 `com.cherryai.cherrystudio.cn`，与开始菜单中 Cherry Studio 快捷方式同 AUMID（`Get-StartApps` 实测），任务栏图标可能与此关联图标同源；改 AUMID 属主进程改动，本批按纪律不动，挂账下批
- 本批未改窗口图标代码；清缓存操作步骤见交付说明

### 验证与出包
- 工具级 smoke `.verify/v125/smoke-ai-research.mjs`：30/30（A~G 全覆盖，含铁律 14 本地拦截、桥调用 0、外发日志不变）
- 截图证据：`.verify/v125/shots/`（六段应答 + 提示条、标黄预览、纯文本复制、TMP 徽标、新建关联弹窗编号预览、草稿漂移提示条）
- `dist/win-unpacked/SkinBuddy Studio.exe`：FileVersion 1.2.5，LastWriteTime 2026-11-15 12:24:33，SHA256 `D09B7B13CE747AA591E200D0DEA9371F84A5F63574E936B9290EDD8E84EBE508`
- `resources/tools/formula-workbench.html` SHA256 `E7510812F8AEE750E767197802C52FF0A86D44EABBED52D9B8C2BC028CE97984`，与 `app.asar` 内副本一致

## v1.2.5 补四 · 打样工单实战验收修复批次（2026-11-15）

> 范围：`resources/tools/sample-order.html` 与工作台 PDF / webview 桥接；配方工作台与配方导出板块本批未改。仅出 `win-unpacked`，未刷新 `latest.yml`、未生成正式 setup。

### Bug-1（P0）温度解析与来源一致
- `parsePhaseTemps()` 按相名归属步骤文本，优先绑定该相「加热至」温度；后续「降温至」不再错作加热温度，多相温度不串相
- 行文案动作与提取来源一致；无「加热至」时取该相首个温度并标注「取自工艺文本」，完全无温度则留空并提示，不编造
- 兼容半角 / 全角连接符与 `℃ / °C`；未调整建议阈值、未硬编码本案温度

### Bug-2（P0）PDF 桥接与真实文件
- 三处键名固定为 guest `printToPdf` → renderer `window.api.workbench.savePdf` → 主进程 `workbench.save_pdf`；修正 `savePdf` 在 preload 中的所属层级
- `MainWindowService` 对本地工作台 webview 固定注入 `resolveBridgePreload()` 并打印实际路径；启动输出主窗口与 guest bridge 键清单
- 修复真机验收新发现的字节编码问题：`webview.printToPDF()` 返回 `Uint8Array`，renderer 改为分块二进制字符串 + `btoa`，不再误用 Node `Buffer.toString('base64')` 生成损坏 PDF
- 保留应用内预览、原生保存对话框及桥接失败后的打印降级与留痕

### Bug-3 / Bug-4（P1）签署、状态与只读
- 三方有效签齐后即时允许下达；草稿 → 已下达 → 已打样 → 已归档顺序解锁，状态变更全部留痕
- 任一签署后变更投料行、添加量、投料量、批量、密度或工艺参数，全部已有签名灰显作废并禁止下达；重新签署后方可继续
- 已下达起整单只读；退回草稿恢复编辑、签名全部作废并入留痕；操作人为空时不显示「未署名·」

### 改进-5 / Bug-6 单位与 PDF 版式
- 打样批量单位顺序改为 `ml / g / kg`
- 兜底打印与直导共用自然流式打印 DOM：首页紧跟投料表，每页单套页眉页脚且页脚沉底；相组优先不拆页，超长相组允许行级拆分、重复列头并标「相名（续）」
- 页眉工单号与页脚编号均使用等宽字体；温度区间、数值与单位 nowrap；两段免责声明完整，签署区保留

### 验证与证据
- 工具 smoke：`node .verify/v125/smoke-sample-order.mjs` → **48/48**；含 Bug-1 A～E、D2 与相别 / 小计 / 投料量回归，及真实 Chromium 普通 PDF、5 页超长相组 PDF（重复列头、相名（续）、每页页眉页脚、两段免责声明）
- preload 契约：`node node_modules/vitest/vitest.mjs run --project preload src/preload/__tests__/preload.test.ts --silent` → **12/12**
- 生产真机：`node .verify/v125/live-acceptance.mjs` → **29/29，completed=true**；使用真实默认 profile 的完整副本，仅通过生产 UI 控件与真实桥事件验收，未注入假业务数据
- 真机温度链：工作台保存工艺 → 工单来源更新仅列工艺步骤 / 参数 → 同步后水相参数及 9 行均为 `加热至 70-80℃`，红色误警 0，同步留痕更新
- 真机 PDF：应用内预览 → 原生保存对话框 → `CHR-NJ-2603-F03-SO01_打样工单_20261115.pdf`；2 页、213094 字节，SHA256 `D0F646E80DE6A6156EE82384EC7206297093BE44891E3740684C769B8807B04B`；每页单套页眉页脚、页脚沉底、等宽页眉、两段免责声明完整、首页含投料表，无 toast / 降级文字
- 真机状态链：三签、签后改批量作废并禁下达、重签、下达、只读、已打样、已归档、退回草稿全部通过
- 铁律 14：精确含量需求本地拦截，真实桥事件 `0`、主进程外发日志 `11 → 11`；普通提问真实返回 2297 字，桥事件 `1`、外发日志 `11 → 12`，载荷无精确百分比
- 最新 `app.asar` 已解包搜索，`savePdf / printToPdf / workbench.save_pdf` 与 renderer `printToPDF` 均命中；证据 `.verify/v125/asar-bridge-evidence.txt`、`51-production-console.png`、`52-production-guest-console.png`
- `resources/tools/sample-order.html` 与包内副本 SHA256 均为 `743A665E53E5E1BC8FF208B073B4BD1D2A29ADACC31F63B815F698182E751713`
- `dist/win-unpacked/SkinBuddy Studio.exe`：FileVersion `1.2.5`，LastWriteTime `2026-11-15 01:05:11.403 +08:00`，SHA256 `80A66BE53944AB492376E9EA4139DC6968F22EE51269B379D317AF4362A6C219`

### 未做 / 手动项
- 未刷新 `latest.yml`（仍为 2026-11-13 21:23 旧文件）、未生成正式 setup / portable
- 原件仓由用户手动同步：`Copy-Item d:\dev\skinbuddy\resources\tools\sample-order.html D:\SkinBuddy-Tools\sample-order.html.html -Force`，核对上述源文件 SHA256

## v1.2.5 补三 · 打样工单实战验收修复（2026-11-14）

> 范围：仅 `resources/tools/sample-order.html` + 工作台桥接（`printToPdf`）；配方工作台 / 配方导出继续冻结。未刷新 `latest.yml`、未出正式 setup。

### P0-1 来源配方同步提示实战修复
- `srcSig()` 每次比对前 `archLoad()` 刷新 ARCHTXT，并把 `ph / form / proc / arch / updatedAt` 纳入哈希，避免用旧快照误判
- `boot()` 新增三类监听：`window.focus`、`document.visibilitychange`（非 hidden）、`window.storage`，均以 120ms 防抖触发 `checkDrift`
- 差额清单区分：成分新增 / 成分移除 / 添加量变更 / 相别变更 / 标准工艺步骤 / 工艺参数已修改 / 目标 pH 变更
- 手动同步后投料行「加入时点 / 温度」文案按同步结果重算，不再残留旧温度

### P0-2 PDF 三宗罪修复
- 调试提示泄漏：`@media print` 与 `body.pdf-exporting` 双重隐藏 `#toast` / `.modal-mask`，`exportPrint()` 不再弹「正在调起打印」
- 新增「直接导出 PDF」：经桥接 `sbBridge.printToPdf()` → 宿主 `webview.printToPDF` → 主进程 `workbench.save_pdf` 弹保存对话框；默认文件名 `CHR-NJ-2603-F03-SO01_打样工单_YYYYMMDD.pdf`；桥接不可用时降级 `window.print` 并 toast 注明
- 导出前应用内预览：`#previewMask` 模态弹窗按打印样式渲染整单，确认后再打印或直接导出
- 打印版式：A4、`table-layout:fixed`、`thead{display:table-header-group}` 跨页重复表头、`tr{page-break-inside:avoid}` + `tr.grp{page-break-after:avoid}` 相别分组不拆页、每页单套页眉（工单号 + 单据名 + 日期）与页脚（完整编号 + 页码）
- 页脚编号字符精确：`@media print` 强制等宽字体 + `tabular-nums`，F03 数字 0 不被渲染成字母 O
- 免责与复核声明 `.pnote{page-break-inside:avoid}` 不截断

### P1 修复
- P1-1 投料操作列：`placeholder=""`，按原料类别生成默认指引（卡波姆「撒入并搅拌，防止结团」等），无指引留空，禁止显示占位文本
- P1-2 目标 pH 默认值：`paramBad()` 新增区间解析 `/^(\d+)\s*[-~至到]\s*(\d+)$/`，`5.0-6.0` 不再红标
- P1-3 温度三处统一：工作台工艺步骤 / 工单水相温度参数 / 投料行文案均来自 `parsePhaseTemps()` 解析的 ARCHTXT，`importFromCfw()` 同步设置 `waterTemp / oilTemp` 为 `inherit`
- P1-4 批量单位 ml：`batchUnit` 新增 `ml`，选 ml 时显示「密度 g/ml」字段（默认 1.00），`batchGrams()` 按 `质量 = 体积 × 密度` 换算
- P1-5 复制按钮：`.copy{white-space:nowrap;line-height:28px}` 单行横排，点击后变「已复制」高亮 1.2s + toast「已复制完整编号」
- P1-6 截断悬停：point / op / remark input 加 `title` 属性，行内编辑时 `setAttribute('title', value)` 同步

### 验证（工具级）
- `node .verify/v125/smoke-sample-order.mjs` → 25/25 通过（含补三新增 7 项：温度同源、op 无占位、title 悬停、复制按钮单行、pH 区间不红标、ml+密度换算、打印无调试文案）
- win-unpacked 冷启：6 进程存活、主进程 25s 无崩溃；包内 `sample-order.html` 与源文件 SHA256 一致（`0AFCE198…DB5AAB8`）
- 桥接产物：`out/preload/workbenchBridge.js` 含 `printToPdf`、`out/main/main.js` 含 `save_pdf`、renderer workbench asset 含 `printToPdf`

### 未做 / 待用户
- 原件仓同步被 Trae FS 过滤器拦截（`D:\SkinBuddy-Tools` 不在可写目录），需用户手动执行：
  `Copy-Item d:\dev\skinbuddy\resources\tools\sample-order.html D:\SkinBuddy-Tools\sample-order.html.html -Force`
- 真机验收（工作台改温度 → 工单出提示 → 同步 → PDF 直导）需解锁进主界面，待用户补验
- 未刷新 `latest.yml`、未生成正式 setup / portable

## v1.2.5 补二 · 打样工单重做（2026-11-14）

> 范围：仅 `resources/tools/sample-order.html` 单文件重写；「配方导出」板块本轮冻结、未改界面与功能（硬编码日期、脱敏开关作用域两项挂账下一轮，本轮不宣称修复）。

### P0 交付
- P0-1 来源配方卡：产品名称 / 关联配方编号（主码 + 后缀徽章）/ 版次 / 同步时间；「从配方工作台同步最新配方 / 工艺」与「返回配方导出」两个入口；来源配方变更时打开工单弹「来源配方已更新」并列出差额（新增 / 移除 / 添加量变更 / 相别变更 / 标准工艺步骤已修改），可同步或忽略
- P0-2 相别控制行：投料表按相别分组，相别与顺序继承配方工作台标准工艺步骤；每组上方控制行含 相名 / 项数 / 本相小计 / 控制条件（可编辑，默认按相别给出）
- P0-3 序号去重：只保留一个主顺序列，含义固定为「相内投料顺序」，相内从 1 起排
- P0-4 列结构固定：顺序｜原料 / INCI｜类别 / 作用｜添加量｜投料量｜加入时点 / 温度｜投料操作｜备注（类别作用与投料操作分列）
- P0-5 批量必填与自动换算：批量必填、支持 g / kg；每行自动算投料量，表底显示合计添加量、理论总量、已分配；显示 0.01g、内部 0.001g；PDF 同时输出添加量与投料量
- P0-6 工艺参数按剂型裁剪：无油相不显示油相温度；非乳化体系不显示乳化温度 / 均质转速 / 均质时间；每字段标注来源（默认 / 继承配方 / 手动修改）；「重置为模板」；超范围红标但不锁死
- P0-7 合计偏差闭环：偏差条显示具体偏差值与阈值，「回配方工作台归一」跳转；超阈值时 PDF 默认拦截，须勾选「已知偏差仍导出」
- P0-8 编号显示：底层完整编号不变（`CHR-NJ-2603-F03-SO01` / `…-SV01`）；界面显示主码 + 后缀徽章，每字段旁复制按钮复制完整编号；PDF 页眉工单号、页脚完整编号
- P0-9 时间统一：新建 / 同步 / 导出 / 打印一律取本机当前时间，工具内无硬编码日期
- P0-10 状态与签名：草稿 → 已下达 → 已打样 → 已归档；三方（配方工程师 / 生产负责人 / 质量负责人）未签齐只能草稿；状态变更与签署写留痕（谁 / 何时 / 改了什么）

### P1 打印
- A4 打印版：按块测量分页，同一相别分组不跨页拆分；每页页眉含工单号与单据日期，页脚含完整编号与「第 N 页 / 共 M 页」；签名区固定于末页

### 验证（工具级）
- `node .verify/v125/smoke-sample-order.mjs` → 18/18 通过（来源配方卡、参数裁剪、分组与相内序号、控制条件、批量必填、投料量换算与理论总量、变更提示、偏差门禁、状态门禁、参数红标、打印分页 / 页眉 / 页脚 / 块数、PDF 导出）
- 证据：`.verify/v125/40-sample-order.png`、`41-sample-order-print.png`、`42-sample-order-print.pdf`、`smoke-sample-order.txt`、`sample-order.original.bak.html`
- 原件仓同步：`D:\SkinBuddy-Tools\sample-order.html.html` 已更新，与 `resources/tools/sample-order.html` SHA256 一致（`E1500834…68E24D`）
- 出包：`electron-builder --dir` 成功，包内 `app.asar.unpacked/resources/tools/sample-order.html` 同哈希

### 未做 / 不宣称
- 未刷新 `latest.yml`、未生成正式 setup/portable；`D:\SkinBuddy\dist` 仍是 v1.2.3 旧镜像
- 需解锁进主界面的真机验收（工作台入口 → 打样工单 → 同步 / PDF）待用户自行补验，见 `.verify/v125/win-unpacked-verify-checklist.md`

## v1.2.5 修正批（2026-11-13）

### P0-1 标题栏固定回滚
- `resources/tools/*.html`（11 个）— 删除 v1.2.4 注入的 `<style id="sb-hdr-unify">`；配方工作台、原料数据库、专利空间、打样工单恢复滚动即离场；私域线索运营保留其原有 sticky 顶栏

### P0-2 AI 助理桥接真包修复
- `src/preload/workbenchBridge.ts` — 超时按方法区分：`askAI` 180s、`openTool` 默认 15s；超时消息带方法与秒数，并输出 console 错误
- `src/main/ipc/handlers/workbench.ts` — `ask_ai` 增加 150s AbortController 超时（`maxRetries: 0`）、成功/失败日志（含耗时与字数）、超时转明确中文错误；错误仍经 `exposeAiError` 记录
- `src/renderer/pages/workbench/WorkbenchPage.tsx` — 桥接响应发送失败记录日志；askAI 记录开始/完成/失败及耗时；preload 缺失时告警
- `resources/tools/formula-workbench.html` — AI 失败路径改为工具内 toast + `console.error`，去掉阻塞式 `alert`；保留铁律 14 请求体自证日志

### P1-1 图标进标题行
- `src/renderer/pages/workbench/WorkbenchPage.tsx` — 11 张卡片图标移到标题第一个字前，同一行、基线对齐；移除标题上方 48px 图标块

### P1-2 投料顺序接配方工作台
- `resources/tools/sample-order.html` — 相别改为配方工作台同源规则（水相/油相/乳化体系/活性物相/后置添加/待确认），含 `cfw_formula_arch_v1` 手动改判；未知行不再拍平到 D 相；按相分组、相内从 1 起排；新增「从配方工作台导入」（读 `cfw_formula_v1`，添加量取 `pct`）；添加量缺失或 0.00% 时输出可见警告；旧 A/B/C/D 工单自动迁移

### P1-3 研发记录闭环
- `resources/tools/formula-workbench.html` — 研发记录新增「从当前配方生成草稿」（工艺要点/相别分布/日期/编号占位）与关联产品下拉旁「+ 新建」（写入 `chirileane.product.board.v1` 并派生 `产品编号-F版次`）；配方编号规则不变

### 版本与说明
- `package.json` → 1.2.5；`resources/cherry-studio/release-history.json` 与 `electron-builder.yml` 增加 1.2.5 中英发布说明

### 验证与收尾（2026-11-14）
- 构建 + `electron-builder --dir` 出包成功；真包 `app.asar` 内 `package.json`=1.2.5、`release-history.json` 顶部=1.2.5
- 冷启动无 Error 弹窗；WAL/SHM 运行期生成、关闭后清理无残留；日志仅 `app-update.yml ENOENT`（--dir 固有，非致命）
- typecheck 受环境依赖缺失影响（@ai-sdk/* dist 曾被清理），报错为基线问题，本批改动文件不在其中
- 免密未开启：`lock-config.json` 与备份 SHA256 一致，salt/hash 未变、`bypassUntil:null`；重启后仍弹锁屏（`.verify/v125/20-relock-coldstart.png/.log`）；bypass 未进安装包 / git / 日志
- 需解锁的界面验收（AI 成功调用截图、滚动对比、P1 截图）按用户条款跳过，待用户自行解锁补验

## v1.0.6 工作台集成（9 工具）

- `resources/tools/` — 新增 9 个本地单文件 HTML 工具（源 `D:\SkinBuddy-Tools\`，重命名为单 `.html`）+ `manifest.json`（id / file / title / group / desc）
  - 研发组：formula-workbench（配方研发工作台）、ingredient-database（原料数据库）、form-transformer（剂型变型引擎）、competitor-deconstructor（竞品配方拆解）
  - 经营组：compliance-checker（合规文案审核）、efficacy-dashboard（功效评价看板）、lead-crm（私域线索运营）、product-lifecycle（产品生命周期）、customer-archive（客户档案）
- 脱帽：删除各工具顶部品牌页头（大标题 / logo / 顶部色块 / 入场动效及其 CSS），保留黄色合规提示条；功能性工具条（搜索 / 导入导出 / 动态标题）一律保留；formula-workbench 与 ingredient-database 的密码锁逻辑原样未动
- 侧边栏入口：`preferenceTypes.ts`（SIDEBAR_FAVORITES +workbench）、`utils/sidebar.ts`（注册 `/app/workbench`）、`sidebarIcons.tsx`（lucide Wrench 图标）、`i18n/label.ts` + 15 个 locale（zh 工作台 / 其余 Workbench）
- 路由与页面：`routes/app/workbench.tsx`（TanStack 文件路由）、`pages/workbench/WorkbenchPage.tsx` 卡片墙（分组标签 + 一句话描述 + 点击打开）、`routeTree.gen.ts` 手动补齐注册
- 独立窗口打开：`shared/ipc/schemas/workbench.ts`（`workbench.open_tool`）、`main/ipc/handlers/workbench.ts`（校验 toolId → new BrowserWindow 1440×900 autoHideMenuBar → loadFile；打包态走 `app.asar.unpacked/resources/tools`，dev 走项目根）、`preload.ts` 暴露 `window.api.workbench.open(toolId)`
- 打包：`electron-builder.yml` 已有 `resources/**` asarUnpack，工具文件自动解包可被 file:// 加载，无需改配置

## v1.2 微调AB/AC + 补扫三件套（AB / AC / C1 / C2 / C3）

### 微调AB 默认头像回归品牌 tile
- `renderer/utils/agent.ts` — `DEFAULT_AGENT_AVATAR` 改为 `''`；`getAgentAvatar` / `getAgentAvatarFromConfiguration` 仅返回原始值；`resolveAvatarForRender()` 在值为空时回落 `@renderer/assets/images/logo.png`，用户 emoji / 图片 URL 原样通过；移除 Y2 引入的 `BRAND_AVATAR_EMOJI_SET` / `BRAND_AVATAR_SENTINEL` / `isBrandAvatar`
- `MessageAvatar.tsx` / `resourceEntityIcon.tsx` / `AgentLabel.tsx` — 删除 `BrandAtomIcon` 与品牌 sentinel 分支，品牌 logo 按普通 `AvatarImage` 渲染；直接调用 `EmojiIcon` 的助手/智能体图标统一改走 `renderAssistantEntityIcon` / `renderAgentEntityIcon`（避免空值被 EmojiIcon 回落成 ⭐️）
- `LockScreen.tsx` — 锁屏头像容器去掉额外底色，直接渲染 `logo.png` 方块 tile（与欢迎页一致）
- `PromptSettings.tsx` / `AgentHistoryRecords.tsx` / `historyRecordsHelpers.tsx` / `AssistantHistoryRecords.tsx` — 同步改用品牌感知渲染
- `AgentChatContextProvider.ts` — 会话 emoji 缺省 `'🤖'` → `''`
- 删除 `components/icons/BrandAtomIcon.tsx`、`assets/images/brand-atom-dark.png`、`brand-atom-light.png`
- `shared/data/presets/defaultAssistant.ts` — `DEFAULT_ASSISTANT_EMOJI` 置空
- 新增 `seeding/seeders/builtinAvatarBrandUpgradeSeeder.ts`（run-on-change）— 内置助手/智能体（`builtin_role` 受保护角色 + 内置助手名称）的存量 emoji 头像（😀/💼/🤖/🧰/💬）迁移清空，回落品牌 tile；用户后加的自定义头像不动；`cherryAssistantSeeder` avatar `''`、version `'3'`；`cherrySupportSeeder` 兼容迁移旧 emoji、version `'5'`

### 微调AC 设备互联占位二维码
- `DeviceConnectionsSettings.tsx` — 二维码区改为无条件固定渲染（`QRCodeSVG`），内容固定为占位文案 `SkinBuddy 移动端规划中，敬请期待——以颜为本科技`，不再编码 pairing invitation / 上游地址；移除 `qrPayload` 与 `PairingQr` 类型引用
- i18n（zh-cn / zh-tw / en-us）— `deviceConnections.guide.continue` 改为“继续（移动端规划中）”；新增 `deviceConnections.pairing.placeholder`；`pairing.hint` 改为中性“移动端仍在规划中”文案
- "已安装，去连接"按钮确认仅 `setStep('connect')`，不发上游跳转，保留可用并附规划中提示

### C1 更新日志只显示自有版本
- `ReleaseNotesPage.tsx` — 移除 `app.updater.release_notes.get` 远程拉取与 `mergeReleaseHistory` 合并，仅渲染构建期注入的 `__APP_RELEASE_HISTORY__`；保留当前版本条目，`validateCurrentReleaseHistory` 打包校验不受影响

### C2 帮助菜单核查
- `HelpMenu.tsx` — 移除“使用指南”入口（原内嵌浏览器打开 `docs.cherryai.com.cn`）及相关 `AppLogo` / `useMiniAppPopup` / `openDocs` 代码；保留 新功能 / 报告问题 / 意见反馈 / 系统诊断，报告与反馈均走本地 Doctor / FeedbackDialog，无上游链路

### C3 系统诊断面板上游残留清单（仅记录，暂不中性化）
- `src/main/ai/agents/doctor/doctorTools.ts:123` — 诊断工具描述 `Query Cherry Studio business data via the Data API…`（进入模型上下文）
- `src/main/services/diagnostics/CherryDiagnosticUploadClient.ts` — 文件/类/导出命名 `Cherry*`（`CherryDiagnosticUploadClient`、`cherryDiagnosticUploadClient`）
- `src/main/services/diagnostics/DiagnosticBundleService.ts` — 诊断包文件名前缀 `cherry-studio-diagnostics-<ts>.zip`（用户可见导出文件名）
- `src/main/services/diagnostics/doctor/registry.ts:46` — 检查项 id `provider-cherry-account`（内部标识，界面显示名已为 SkinBuddy）
- i18n `ovms.description` — 值含 `%USERPROFILE%\.cherrystudio\ovms` 路径（用户可见）
- i18n key 名残留：`settings.about.diagnostics.report.*`、`agent.tools.builtin.Cherry*`（仅 key 名，值文案已中性）
- 测试夹具残留：`Cherry Studio`、`https://api.cherry-ai.com/diagnostics`、`support@cherry-ai.com`

### 验证
- `pnpm typecheck` ✅
- 相关测试：`agent.test.ts`、`builtinAvatarBrandUpgradeSeeder` / `cherryAssistantSeeder` / `cherrySupportSeeder`、`ReleaseNotesPage` / `releaseNotes`、`HelpMenu`、`DeviceConnectionsSettings`、`LockScreen` ✅
- 本批不打包、不提交

## v1.2 默认头像品牌化 + 助手页上游残留清扫（Y2/Y3）

### Y2 系统默认头像品牌化
- `renderer/utils/agent.ts` — 新增 `resolveAvatarForRender()` 函数：将内置默认 emoji 集合（😀/🤖/💬/🧰）统一 resolve 为 SkinBuddy 品牌图标（`@renderer/assets/images/logo.png`）；用户自定义 emoji / 图片 URL 原样通过；保留 `DEFAULT_AGENT_AVATAR = '🤖'` 作为 raw fallback
- `renderer/utils/tabIcons.ts` — `emojiTabIcon()` 加 `isEmoji()` 判断：品牌图等非 emoji 值直接返回（不加 `emoji:` 前缀），防止 TabIcon 错误地把图片 URL 传给 EmojiIcon
- `renderer/components/chat/messages/frame/MessageAvatar.tsx` — `avatar` 入口先调 `resolveAvatarForRender()`，确保聊天区助手/智能体默认头像显示品牌图
- `renderer/components/chat/resourceList/base/resourceEntityIcon.tsx` — `renderFallbackAssistantIcon` / `renderAgentEntityIcon` 加 `resolveAvatarForRender()` + `isEmoji()` 分流；EmojiIcon 渲染 emoji，AvatarImage 渲染品牌图
- **边界**：服务商/模型图标完全不动；大模型自带图标不动；用户自定义 emoji 能力保留（renderer 侧仅对内置默认 emoji 做品牌 resolve）

### Y3-1 CherryAI 显示名 → SkinBuddy AI
- `shared/data/presets/cherryai.ts` — `CHERRYAI_PROVIDER_NAME` `'CherryAI'` → `'SkinBuddy AI'`；`CHERRY_CLOUD_MODEL_GROUP` `'Cherry Cloud'` → `'SkinBuddy AI'`；**内部 providerId / API base URL / model presets 完全不动**（功能性必须项）
- `main/data/db/seeding/seeders/cherryaiDefaultModelSeeder.ts` — 扩展 `TxLike` 类型加 `update`；`ensureCherryAiDefaultProviderAndModelTx()` 在 provider row 已存在时**主动 update name**（双管齐下：新库 batchUpsertTx 插入新行；已装用户通过 `tx.update(userProviderTable).set({ name })` 刷新显示名）；cherryai 与 cherryai-subscription 两个 managed provider 同步生效

### Y3-2 产品反馈助手（BUILTIN_SUPPORT）品牌化
- `main/data/db/seeding/seeders/cherrySupportSeeder.ts` — seed 名字 `'产品反馈'` / `'Cherry Support'` → `'SkinBuddy 反馈'` / `'SkinBuddy Support'`；avatar `'🧰'` → `'🤖'`（renderer 侧会 resolve 为品牌图）；version `'3'` → `'4'` 触发 run-on-change
- 已装用户迁移逻辑：扩展到覆盖三种遗留名（`'Cherry 支持'`/`'Cherry Support'`/`'产品反馈'`）和两种遗留 avatar（`'🧰'`/`'🤖'`），分别触发 name/avatar 更新

### Y3-3 新种子默认指向深度求索（DeepSeek）
- `shared/data/presets/deepseek.ts`（新建）— `DEEPSEEK_PROVIDER_ID = 'deepseek'`，`DEEPSEEK_PROVIDER_NAME = '深度求索'`，`DEEPSEEK_API_BASE_URL = 'https://api.deepseek.com'`，`DEEPSEEK_DEFAULT_MODEL_ID = 'deepseek-chat'`，`DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID = 'deepseek::deepseek-chat'`
- `main/data/db/seeding/seeders/deepseekProviderSeeder.ts`（新建）— 预置 managed deepseek provider row（API key 留空，由用户在设置里填写）；已装用户也会 update name 为"深度求索"；注册到 seederRegistry（紧跟 CherryAiDefaultModelSeeder 之后）
- `shared/data/presets/defaultAssistant.ts` — `DEFAULT_ASSISTANT_SEED.modelId` `CHERRYAI_DEFAULT_UNIQUE_MODEL_ID` → `DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID`
- `cherryaiDefaultModelSeeder.ts` — 三个全局默认模型 preference（chat.default_model_id / feature.quick_assistant.model_id / feature.translate.model_id）的值从 `CHERRYAI_DEFAULT_UNIQUE_MODEL_ID` → `DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID`

### 验证
- `pnpm typecheck:node` ✅ exit 0
- `pnpm typecheck:web` ✅ exit 0
- 单元测试受本机 better-sqlite3 ABI 版本不匹配阻塞（NODE_MODULE_VERSION 149 vs 147），属独立环境问题，与代码改动无关

## v1.1 启用前上游残留大扫除（P0/P1 落地）

### P0 整块移除的上游显示层
- `resources/cherry-studio/privacy-zh.html` + `privacy-en.html` — 重写为 SkinBuddy 内部版：数据本地存储承诺、AI 对话通过用户自配服务商、无账号/无遥测/无远程崩溃上报、AGPL-3.0 开源声明、以颜为本（广州）科技有限公司运营主体；保留 iframe 加载机制与 `?theme=dark` 主题切换脚本；**cherry-ai.com 域名与 `privacy@cherry-ai.com` 邮箱全部消除**，仅在开源归属声明处保留一次 "Cherry Studio"（AGPL 合规必须的归因）
- `ProviderSettings/ProviderSpecific/providerSpecificSettingsRegistry.tsx` — 移除 cherryin-oauth 注册；CherryInOauth.tsx 组件返回 null（上游充值 / OAuth 授权链接不再渲染）；CherryInOauth.test.tsx（6 个失效用例）已删除
- `ProviderSettings/ProviderSpecific/CherryInSettings.tsx` — 退化为只读 hostname 展示，不再呈现 open.cherryin.net / open.cherryin.ai 线路切换
- `onboarding/OnboardingPage.tsx` — 欢迎页主按钮不再触发 CherryIn OAuth；改为直接进入 provider setup 步骤；删除 handleCherryInLogin 及相关常量/依赖（oauthWithCherryIn、CHERRYIN_OAUTH_SERVER、loginAttemptRef 等）
- `components/feedback/FeedbackDialog.tsx` — GitHub Issue / 邮件联系入口改为 toast 提示「请联系系统管理员」；FEEDBACK_GITHUB_URL 置空
- `components/feedback/DiagnosticBundlePanel.tsx` + `windows/migrationV2/components/MigrationDiagnosticPanel.tsx` — SUPPORT_EMAIL = '请联系系统管理员'；handleContactSupport 不再调 mailto
- `shared/utils/diagnostics.ts` — DIAGNOSTIC_REPORT_BASE_URL 置空（诊断上传不再请求上游）
- `main/services/AppMenuService.ts` — 移除 website（cherry-ai.com）、docs（cherry-ai.com/docs）、feedback（CherryHQ/issues）、releases（CherryHQ/releases）四个菜单项；loggerService import 随未使用删除
- `main/services/AppUpdaterService.ts` / `windows/main/hooks/useAppUpdateHandler.ts` — 自动更新链路保留但上游 feed 置空；关于页「检查更新」按钮不再请求 releases.cherry-ai.com
- `pages/settings/DataSettings/{NotionSettings,S3Settings,SiyuanSettings}.tsx` — 移除 docs.cherry-ai.com 外链（handleXxxClick 改为空函数；未使用的 openExternalWebsite/openSmartMiniApp/AppLogo import 清理）
- `pages/settings/McpSettings/BuiltinMcpServerList.tsx` — 移除 requiresConfig Badge 的 docs.cherry-ai.com 链接；ExternalLink 图标 import 清理
- `pages/settings/SelectionAssistantSettings/SelectionAssistantSettings.tsx` — 移除 GitHub Issue 说明链接；openExternalWebsite import 清理
- `pages/miniApps/NewMiniAppPanel.tsx` — MINI_APP_DEVELOPER_DOCS_URL 置空（CherryHQ/cherry-studio-miniapps）
- `pages/settings/DeviceConnectionsSettings/MobileAppDownload.tsx` — 组件返回 null，移动端下载入口整体隐藏

### P0 中性化
- `services/oauth.ts` — oauthWith302AI authUrl 移除 `name=Cherry%20Studio`；保留 `app=cherry-ai.com` 作内部认证标识
- `services/ExportService.ts` + `components/ObsidianExportDialog.tsx` — Obsidian frontmatter `source` 字段 `'Cherry Studio'` → `'SkinBuddy Studio'`
- `renderer/i18n/locales/zh-cn.json` / `en-us.json` — `settings.data.s3.root.placeholder` `"/cherry-studio"` → `"/skinbuddy"`；`settings.provider.oauth.cherryIn.service_attribution` 移除上游 `<link>open.cherryin.ai</link>`（CherryInOauth 组件已不再渲染该 i18n 条目）

### P1 范围外的保留项（用户决策 5 只修 zh-cn/en-us；决策 7 P2 一律不动）
- 多语言 de/el/es/fr/ja/pt/ro/vi/it/ru/tr/zh-tw 仍有 `docs.cherry-ai.com` 与 `open.cherryin.ai` 值残留 — 未触碰
- 主进程功能端点（ProviderRegistryUpdaterService CherryHQ raw URL、CherryInOAuthConfig ALLOWED_HOSTS、AppUpdaterService RELEASE_HISTORY_URL 常量、crashTelemetry companyName、本地模型 release catalog）— 保留
- shared/data/presets/mcpServers.ts reference 字段（预设元数据）— 保留
- `www.cherry-ai.com` 作 URL 解析基准的 6 处 — 保留
- 隐私政策 HTML 正文（待用户提供 SkinBuddy 版文案后重写）

### 测试与构建
- `pnpm typecheck:node` + `pnpm typecheck:web` 全绿（exit 0）
- ProviderSpecificSettings.test.tsx cherryin 用例移除（CherryInOauth 不再渲染）；12/12 通过
- CherryInOauth.test.tsx 6 个失效用例已删除
- 全量 renderer vitest 后续跟踪

---

- scripts/download-binaries.js — 为 curl 增加 --ssl-no-revoke 参数，绕过 Windows Schannel 证书吊销检查失败的问题

## 任务3：换皮与品牌改造（SkinBuddy Studio / 美业伙伴）

### 名称替换
- electron-builder.yml — productName 改为 "SkinBuddy Studio"；protocols name、win.executableName（"SkinBuddy Studio"）、linux.executableName（"SkinBuddyStudio"）、linux desktop Name/StartupWMClass 同步替换；appId 保持 `com.kangfenmao.CherryStudio` 不变（避免旧用户数据不迁移）
- src/renderer/windows/main/index.html — 主窗口标题改为「美业伙伴 SkinBuddy Studio」
- src/renderer/windows/userDataRelocation/index.html — 标题改为「美业伙伴 SkinBuddy Studio」
- src/renderer/windows/subWindow/index.html、quickAssistant/index.html、screenshot/index.html、selection/toolbar/index.html、selection/action/index.html、migrationV2/index.html — 各窗口标题前缀 Cherry Studio → SkinBuddy Studio
- src/renderer/pages/settings/AboutSettings/AboutSettings.tsx — 关于页大字改为「美业伙伴 SkinBuddy Studio」
- src/renderer/i18n/locales/*.json（15 个语言）— `onboarding.welcome.title` 欢迎语中的品牌名替换；zh-cn 为「欢迎使用 美业伙伴 SkinBuddy Studio」，zh-tw 为「歡迎來到 美業夥伴 SkinBuddy Studio」
- src/renderer/windows/migrationV2/MigrationApp.tsx — 迁移窗口 logo alt 与应用名文案 → SkinBuddy Studio
- src/renderer/windows/migrationV2/i18n/locales.ts — 中英双语的迁移完成标题、介绍副标题、升级提示序文、诊断包隐私说明中的品牌名替换
- src/renderer/windows/userDataRelocation/i18n/locales.ts — 数据目录迁移窗口 9 处品牌名替换（en/zh-CN/zh-TW）
- 未改动（有意保留）：src/shared/utils/constants.ts 的 APP_NAME（升级/统计上报标识）、appId、cherrystudio:// 协议、cherry-text-logo.svg、测试与文档中的品牌引用、其余 i18n 深层文案（待下一轮）

### 图标改造
- scripts/generate-brand-icons.js（新建）— 用 sharp 渲染 squircle（圆角≈边长22%）+ 深蓝渐变底（#1E3A5C→#4A7FA5）+ 白色「水滴+流动曲线」图形（占外框约 65%）
- src/renderer/assets/images/logo.png — 渲染层 logo 已替换为新品牌图标（512px）
- build/icon.png（1024）、build/logo.png（512）、build/icons/16~1024 共 9 档 — 已重新生成（dev 窗口图标与打包源）
- ⚠️ 打包图标待转换：build/icon.ico 与 build/icon.icns 本环境无转换工具，暂未更新，需在打包前由 build/icon.png 转换；托盘图标 tray_icon*.png 未改动

### 主题色
- src/shared/config/brand.ts（新建）— 品牌色集中定义：primary #2E5F8A / deep #1E3A5C / light #4A7FA5 / 渐变与品牌名常量。品牌色待最终确认，当前为占位蓝色
- scripts/data-classify/data/classification.json — `ui.theme_user.color_primary` 默认值 #00b96b → #2E5F8A（生成源）
- src/shared/data/preference/preferenceSchemas.ts — 同步更新上述默认值（自动生成的对应产物）。运行时仍通过 CSS 变量 `--cs-theme-primary` 生效，整体换色改 brand.ts + 重新跑图标脚本即可

## 微调A：欢迎页排版三层结构
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎页标题改为三层：主标题「SKINBUDDY STUDIO」（30px、字距 3px、#1E3A5C）+ 中文名「美业伙伴」（17px≈主标题55%、主题色 var(--cs-theme-primary)）+ 副文案「AI 原生美业操作系统」（text-xs、灰色）；三层改为 flex 居中、gap-2.5 等距；删除原「欢迎使用 …」标题与「连接服务商…」副标题两处呈现；logo alt 同步为「美业伙伴 SkinBuddy Studio」

## 微调D：欢迎页还原字体与规范品牌名
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 品牌名恢复规范写法「SkinBuddy Studio」（不再全大写）；移除 tracking 字距与 font-semibold/font-medium 覆盖，字体族未改动；保留三层结构并改为显式间距：图标→英文 mt-7（28px）、英文→中文 mt-2.5（10px）、中文→slogan mt-[18px]（18px）；英文与中文颜色 #1E3A5C、slogan #8A94A6；图标 size-16（64px）不变

## 微调E：欢迎页还原原版风格（欢迎页曾尝试三层自定义排版，已按用户要求还原原版）
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎标题区块 JSX 与样式类回退为 git 原版（`mt-5 flex flex-col gap-2 text-center` + `m-0 font-semibold text-2xl text-foreground` + `m-0 text-muted-foreground text-sm`），去除三层自定义排版的字号/字距/颜色/间距覆盖；文案仍走 i18n，标题为「欢迎使用 美业伙伴 SkinBuddy Studio」、副标题恢复原 `onboarding.welcome.subtitle`；顶部 logo 保留新品牌图标，尺寸维持原版 size-16
- 备注：标题较原版更长，若实际渲染出现折行，可将 zh-cn.json 的 `onboarding.welcome.title` 改为「欢迎使用 美业伙伴」以保持单行

## 微调F：欢迎页终稿（欢迎页文案以本条为准，覆盖此前所有关于欢迎页文案的指令）
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎页标题区块定稿：主标题「欢迎使用 SkinBuddy Studio」（保留原版 font-semibold / text-foreground 字体字重，字号缩至 text-[23px] 以保证单行居中）；其下中文名「美业伙伴」（原版字体，text-base 次级位置）；最下副文案「AI 原生美业操作系统」（原版灰色小字 text-muted-foreground text-sm）；三层改为显式间距：图标→标题 mt-7（28px）、标题→中文名 mt-2.5（10px）、中文名→副文案 mt-[18px]（18px）；顶部保留新品牌图标 size-16
- 说明：文案改为组件内字面量，不再读取 `onboarding.welcome.title` / `onboarding.welcome.subtitle`；相应 i18n key 保留未删

## 微调G：大牌质感升级（配色与图标按大牌风格重做，蓝色方案存档于 git 历史）
- src/shared/config/brand.ts — 品牌色整体改为石墨炭灰 + 香槟金：primary #3A3F47、deep #23272E、light #6B7280、accent #C9A96A；移除全部蓝色；新增 BRAND_GRADIENT（#2B2F36→#3A3F47）与 BRAND_ACCENT_GRADIENT（#E0C79A→#B8934F）
- scripts/generate-brand-icons.js — 重写图标：深炭灰 squircle 底（#2B2F36→#3A3F47）+ 香槟金细线三圈涟漪（中央图形占约 65%，stroke 42 ≈ 48px 下 2px）；重新生成 16~1024 全尺寸 PNG
- src/renderer/assets/images/logo.png、build/icon.png、build/logo.png、build/icons/16~1024 — 按新方案重新生成（build/icon.ico / build/icon.icns 仍待转换）
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎页文字与字号：主标题 28px、颜色 #23272E；中文名 19px、颜色 #3A3F47、与标题间距 12px；slogan 14px、颜色 #9AA1AC、与中文名间距 18px；图标→标题间距 30px；字体族未改动
- scripts/data-classify/data/classification.json、src/shared/data/preference/preferenceSchemas.ts — 默认主题色 `ui.theme_user.color_primary` 由 #2E5F8A 改为 #3A3F47

## 微调H+I：终版合并（明亮蓝方向定稿，图形复用原版线条，加 hover 微动效）
- src/shared/config/brand.ts — 品牌色改为明亮蓝：primary #1677FF、deep #0958D9、light #69B1FF，BRAND_GRADIENT #1677FF→#4096FF；移除石墨炭灰与香槟金
- scripts/extract-brand-glyph.js（新建）— 从 git 历史中的上游原始图标（build/icons/1024x1024.png@HEAD）提取原版白色图形，输出透明 PNG（保留原版图形，未重绘）
- src/renderer/assets/images/brand-glyph.png（新建）— 提取得到的原版白色图形资产
- scripts/generate-brand-icons.js — 改为「明亮蓝渐变 squircle 底 + 原版白色图形（占外框约 65%）」合成，重出 16~1024 全尺寸
- src/renderer/assets/images/logo.png、build/icon.png、build/logo.png、build/icons/16~1024 — 按新方案重新生成（build/icon.ico / build/icon.icns 仍待转换）
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎页：主标题 30px #1F2329；「美业伙伴」22px #1677FF、间距 14px；slogan 15px #8A94A6、间距 20px；图标→标题 32px；字体族/字重保持原版
- packages/ui/src/components/primitives/button.tsx — 全局 Button 增加克制 hover 微动效：transition 200ms ease-out（仅 color/background/border/shadow/transform）、hover 上移 2px（-translate-y-0.5）、阴影加深（hover:shadow-sm）；无旋转/弹跳/闪烁
- scripts/data-classify/data/classification.json、src/shared/data/preference/preferenceSchemas.ts — 默认主题色 `ui.theme_user.color_primary` 改为 #1677FF
- 说明：原版中央图形为白色实心剪影而非细线，因此「48px 下 2.5px 线宽」不适用；如需细线描边版需另行重绘

## 微调J：终版修正（图标采用轨道线条方案，间距回退原版，加入入场编排动画）
- scripts/generate-brand-icons.js — 中央图形改为白色「三圈交叉轨道」线条：0°/60°/120° 三个椭圆（rx 306 / ry 118），线宽 53.33（≈ 48px 下 2.5px），最大外接宽度 665px ≈ 外框 65.0%；明亮蓝 squircle 底不变
- scripts/extract-brand-glyph.js、src/renderer/assets/images/brand-glyph.png — 删除（原版樱桃剪影提取方案弃用）
- src/renderer/assets/images/logo.png、build/icon.png、build/logo.png、build/icons/16~1024 — 按轨道线条方案重新生成全尺寸（build/icon.ico / build/icon.icns 仍待转换）
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 间距回退 Cherry Studio 原版：图标→标题 mt-5（20px），标题/「美业伙伴」/slogan 之间 gap-2（8px），移除 32/14/20 自定义间距；「美业伙伴」颜色回退 text-foreground、slogan 回退 text-muted-foreground；文案与字号（30/22/15px）不变
- src/renderer/assets/styles/animation.css — 新增 animation-brand-reveal：400ms ease-out，fade-in + 上移 8px，含 prefers-reduced-motion 降级
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 品牌区入场编排：图标 0ms、标题 120ms、「美业伙伴」240ms、slogan 360ms 依次亮相；文字不做 hover 动效
- 全站按钮 hover 微动效保留（packages/ui/src/components/primitives/button.tsx 未改动）
- 说明：上一轮「原版白色实心剪影」方案已弃用，旧记录中「2.5px 线宽不适用」不再成立

## 微调J2：图标按参照图精确重绘（矢量原生栅格化）
- scripts/generate-brand-icons.js — 按用户提供的「白色轨道线条」参照图重绘：三圈交叉椭圆（30°/90°/150°，rx 306 / ry 141 ≈ 2.2:1，整体略高于宽），线宽 53.33（≈ 48px 下 2.5px），新增中心白色圆点（r 26），最大外接尺寸 665px = 外框 65.0%；squircle 蓝渐变底（#1677FF→#4096FF）不变
- 渲染方式改为「每个尺寸用对应 width/height 的 SVG 由 sharp/librsvg 原生栅格化」，不再由 1024 位图缩放，避免低分辨率拉伸导致线条发虚（48/64px 目视锐利）
- src/renderer/assets/images/logo.png(512)、build/icon.png(1024)、build/logo.png(512)、build/icons/16~1024 — 全部重新生成并校验尺寸正确（build/icon.ico / build/icon.icns 仍待转换）

## 微调K：图标改用 Electron 官方原图（图标暂用 Electron 默认图标，后续再定品牌终版）
- build/icon-source.png（新增）— 从本机 Electron 44.9.3 的 `dist/resources/default_app.asar` 提取官方默认应用图标 `icon.png`（1024×1024）。官方仓库 main 分支的 `shell/browser/resources/default_app/icon.png` 已不存在（镜像与 raw 均 404），故取安装包内同一文件
- 已确认原图内容与任务栏参照图一致：深色圆形底 + 浅白三圈轨道线 + 三个电子圆点 + 中心点（非自绘版本）
- scripts/generate-brand-icons.js — 改为「读取 icon-source.png → 按目标尺寸高质量缩放」，不套蓝底、不重绘；1024 直接复制原文件
- src/renderer/assets/images/logo.png(512)、build/icon.png(1024)、build/logo.png(512)、build/icons/16~1024 — 全部按官方原图替换（build/icon.ico / build/icon.icns 仍待转换）
- 说明：微调J / J2 的蓝底轨道重绘方案已弃用；图标暂用 Electron 默认图标，后续再定品牌终版

## 微调L：图标外形改为圆角方形
- scripts/generate-brand-icons.js — 从 icon-source.png 按亮度提取官方轨道线与电子点（转成独立 alpha 遮罩后统一着色浅白 #CFF7FF），合成到深炭灰微渐变（#2B2F36→#3A3F47）squircle 底（圆角≈22%）；图形居中、最大外接占外框 70%；不重绘图形
- 提取阈值 L>100，彻底剔除原深色圆形底的细微渐变，避免残留浅色圆环/杂边
- src/renderer/assets/images/logo.png(512)、build/icon.png(1024)、build/logo.png(512)、build/icons/16~1024 — 全部重新生成（build/icon.ico / build/icon.icns 仍待转换）
- 说明：外形改为圆角方形，图形仍为 Electron 官方默认图标的轨道线与电子点

## 任务7：打包正式版准备（Windows NSIS）
- package.json version → 1.0.0（原为 2.1.10）
- electron-builder.yml — productName 已是 SkinBuddy Studio，appId 保持 com.kangfenmao.CherryStudio；win.executableName / nsis 配置无需改动
- build/icon.png → build/icon.ico — 新增 devDep png-to-ico@3.0.2（npmmirror），新增 scripts/convert-png-to-ico.cjs；输出含 256/48/32/16 四个 entry；ICO magic 校验通过；旧 icns 未覆盖（macOS 非本次目标）
- resources/cherry-studio/release-history.json — 头部追加 1.0.0 条目（2026-11-02，说明「SkinBuddy Studio 首个内部正式版」），解决打包时报错「must contain current stable version 1.0.0」；releaseNotes 采用完整双语段落 `<!--LANG:en-->` + `<!--LANG:zh-CN-->` + `<!--LANG:END-->`，结构与所有历史条目完全一致（en 段为简短说明 "First internal release of SkinBuddy Studio."）

## 任务8-v1.1：打包配置完善（安装器身份与 Cherry Studio 彻底分离）
- electron-builder.yml nsis — createDesktopShortcut 由 always 改为 true，新增 createStartMenuShortcut: true
- package.json — author → 以颜为本（广州）科技有限公司；description → AI 原生美业操作系统
- electron-builder.yml — 新增顶层 copyright: Copyright © 2026 以颜为本（广州）科技有限公司
- 关于页版权：AboutSettings.tsx 及全部 locale 中均无 ©/Copyright/kangfenmao 字样（全局检索确认），无需修改
- 【冲突修复】electron-builder.yml appId → com.yiyanweiben.skinbuddy（原 com.kangfenmao.CherryStudio 会让安装器被识别为 Cherry Studio 升级并覆盖 D:\Cherry Studio）；nsis.guid 全新生成 f7b78625-6ac2-4f30-9808-8dbfb849fa65（弃用 41a4ccd8-…）
- scripts/__tests__/edition-packaging.test.ts — 「global product identity」断言同步为新 appId/GUID/productName（该测试自换皮起已因 productName 断言失败，本轮一并修正）；vitest --project scripts 18/18 通过
- src/main/utils/appEdition.ts — 运行时 APPLICATION_IDS.global → com.yiyanweiben.skinbuddy（AppUserModelId/通知归属与安装器身份完全一致；用户数据目录由 package.json name 决定，不受影响）
- TrayService / SelectionService 相关测试仅将旧 appId 作为 mock 字符串，逻辑不依赖真实常量，未改动；vitest --project main 两个测试文件 19/19 通过

## 微调-定稿：appId 定名 + 数据目录独立
- 全局 appId com.yiyanweiben.skinbuddy → com.chirileane.skinbuddy：electron-builder.yml（appId）、src/main/utils/appEdition.ts（APPLICATION_IDS.global）、scripts/__tests__/edition-packaging.test.ts（断言同步）；nsis.guid 保持 f7b78625-6ac2-4f30-9808-8dbfb849fa65 不变
- package.json name "CherryStudio" → "skinbuddy-studio"：开发模式 userData 独立为 %APPDATA%\skinbuddy-studio，与 Cherry Studio 数据库完全隔离（打包版由 productName 决定为 %APPDATA%\SkinBuddy Studio，同样与 Cherry Studio 分离）；edition-packaging.test.ts 的 userData 名称断言同步更新
- 验证：pnpm typecheck 全部 14 个 workspace 项目通过（exit 0）；vitest --project scripts edition-packaging 18/18 通过
- 事故记录：本轮曾因并行执行两个 pnpm 命令导致 node_modules 中 @ai-sdk/openai-compatible、@ai-sdk/anthropic、@ai-sdk/google、@ai-sdk/openai 四个补丁包 dist 损坏，已通过删除损坏目录 + 串行 pnpm install --frozen-lockfile 修复；教训——同一仓库不得并行运行 pnpm 命令

## 任务9：打包排障与 Windows 正式版产出
- 根因 1（electron-rebuild 崩溃）：pnpm 安装曾被文件锁中断，node_modules 下残留 2 个断裂的 `.pnpm-junction-<pid>-<n>` 临时 junction，@electron/rebuild 的 ModuleWalker 遍历时 lstat 报 ENOENT，导致 before-pack 失败。已删除残留并以 pnpm install 重建，与 package.json name 改名无关（before-pack 的 projectRoot 由 `__dirname/../..` 计算）
- 根因 2（NSIS 阶段 EPERM）：electron-builder 的 NSIS 工具链缓存目录名 = `<文件名>-<URL 哈希>`。本机已有完整解压缓存 `nsis-3.0.4.1-w8az6`（对应 npmmirror 镜像 URL，state=complete，343 文件），但环境未设 `ELECTRON_BUILDER_BINARIES_MIRROR`，默认走 GitHub URL 算得 `nsis-3.0.4.1-1mx3n` → 缓存未命中 → 重新解压 → `EPERM: mkdir`（下载解压前创建缓存目录被拒）
- 修复：打包前设置 `ELECTRON_BUILDER_BINARIES_MIRROR=https://npmmirror.com/mirrors/electron-builder-binaries`，命中已有缓存，安装包生成成功（未修改任何构建脚本/缓存文件）
- electron-builder.yml — `releaseInfo.releaseNotes` 由 Cherry Studio 2.1.10 文案改为 SkinBuddy Studio 1.0.0 双语段落（与 release-history.json 1.0.0 条目一致），避免更新清单显示旧品牌日志
- 产物（2026-11-02 13:30，dist/）：`SkinBuddy-Studio-1.0.0-win-x64-setup.exe` 302,129,102 B；`SkinBuddy-Studio-1.0.0-win-x64-portable.exe` 301,773,971 B；`SkinBuddy-Studio-1.0.0-win-x64-setup.exe.blockmap`；`latest.yml`（version 1.0.0，SHA512 与实际文件重新计算值一致：J+yWHZwf2w/8Ssx3TMLYnF6Rsl1RVWobyN9s1YN1cQIQpTH6RmQMudzm2jQZ1QeoRNSzGryDKutAPJSEEIrSSA==）
- 安装包版本信息：ProductName=SkinBuddy Studio、CompanyName=以颜为本（广州）科技有限公司、FileDescription=AI 原生美业操作系统、FileVersion/ProductVersion=1.0.0
- 签名：未签名（`WIN_SIGN` 未设置时 win-sign.js 按设计跳过签名），内部版本可接受；对外发布时需配置 CHERRY_CERT_PATH/KEY/CSP 后重打

## 任务10：v1.0 实机验收残留清扫（9 处文案 + 自动更新 + 品牌蓝 + 图标）
- 9 处可见文案清扫（i18n 15 个语言包按 key 精确替换值，不改 key/内部标识符）：
  1. 主界面内置助手：cherryAssistantSeeder.ts 名称 `Cherry 小助手`/`Cherry Assistant` → `SkinBuddy 小助手`/`SkinBuddy Assistant`，头像 🍒 → 🤖（中性图标，用户自定义头像能力不变）
  2. 模型服务商：`provider.cherryin` 显示名 CherryIN → SkinBuddy 本地引擎（en/其他：SkinBuddy Local Engine）；`settings.provider.oauth.cherryIn.login_button`「CherryIN 授权登录」→「SkinBuddy 本地引擎 授权登录」；open.cherryin.net 域名不动
  3. 默认模型提供商：`provider.cherryai` CherryAI → SkinBuddy
  4. 技能描述：cherry-tool-guide 的 description「Cherry tool routing…」→「Tool routing…」；cherry-browser/cherry-computer 描述本就不含 Cherry，未改；技能内部名（cherry-browser 等）不动
  5. 通用-上下文管理：scope_description「仅适用于 Cherry Studio 内…」→「仅适用于 SkinBuddy Studio 内…」
  6. 外观-右键菜单样式：`presentation_mode.cherry` 选项 Cherry → SkinBuddy
  7. 外观-代码块默认风格：`code_theme.cherry_default` Cherry（默认）→ SkinBuddy（默认）
  8. 设备互联：downloadMobileHint「在手机上安装 Cherry Studio，连接桌面端。」→「在手机上安装 SkinBuddy（规划中）」
  9. 欢迎页主按钮：`onboarding.welcome.login_cherryin`「连接 CherryIN」→「连接 SkinBuddy 本地引擎」
- 扩展可见品牌清扫（同批脚本，全语言包值内）：默认会话名 `chat.default.name` Cherry 助手 → SkinBuddy 助手；Cherry Cloud → SkinBuddy Cloud；Cherry Assistant → SkinBuddy Assistant；依赖管理「Cherry 管理/只会/无法」→ SkinBuddy；doctor「Cherry Cloud 服务/Cherry 账户」→ SkinBuddy Cloud/SkinBuddy 账户；「Cherry 内置网关」→「SkinBuddy 内置网关」；CherryIN 描述同步；示例可执行名 CherryStudio.exe → SkinBuddyStudio.exe
- 自动更新根治：
  - preferenceSchemas.ts `app.dist.auto_update.enabled` 默认 true → false（启动后不调度上游更新请求，scheduled check 变为 no-op）
  - electron-builder.yml publish.url 由 https://releases.cherry-ai.com 改为占位 https://example.invalid/skinbuddy-updates/ 并加注释
  - AboutSettings.tsx 移除「检查更新/自动更新/测试计划」整组控件与版本号上的 GitHub 链接，改为静态提示「内部版本，更新由管理员分发」（同时清理不再使用的 import/state/handler 以满足 noUnusedLocals）
- 微调M：OnboardingPage.tsx 欢迎页主按钮加 `style={{ backgroundColor: '#1677FF' }}` + text-white + hover:brightness-110，替换原 neutral-900 纯黑
- 图标：electron-builder.yml 显式 `win.icon: build/icon.ico`、nsis `installerIcon`/`uninstallerIcon: build/icon.ico`，确保应用/安装器/卸载器图标嵌入（开始菜单/任务栏空白排查结论：原配置依赖 auto-detect，现显式指定）
- macOS 权限文案：electron-builder.yml `extendInfo` 中 NSSpeechRecognition/NSCalendars/NSReminders/NSAppleEvents 等 UsageDescription 由 Cherry Studio → SkinBuddy Studio（系统权限弹窗可见文案）
- 验证：pnpm typecheck 全工作区通过（exit 0）；cherryAssistantSeeder 测试断言同步新名称/头像（测试运行因 better-sqlite3 原生模块 NODE_MODULE_VERSION 不匹配无法初始化 DB，属环境问题，与本次改动无关）

## 微调O：按钮动效终稿（移除 sheen）+ dev 图标/置顶回退（含未登记的微调N）
- src/renderer/assets/styles/animation.css — 彻底删除 button-sheen（@keyframes button-sheen-sweep、`.button-sheen`、`::before`、`:hover::before`、`.button-sheen-primary`），改为两套纯微交互：`.button-primary`（底色 #0958d9 → #1c63dd、box-shadow 0 4px 12px rgba(9,88,217,.25)、translate 0 -1px，300ms）与 `.button-soft`（白底 → #f7f8fa、border-color var(--border-strong)、box-shadow 0 2px 8px rgba(0,0,0,.06)、translate 0 -1px）；`.dark .button-soft:hover` 兜底为 var(--accent)；prefers-reduced-motion 保留（仅过渡颜色/阴影，去掉位移）
- packages/ui/src/components/primitives/button.tsx — default/destructive/emphasis 移除 button-sheen；outline/secondary 挂 button-soft 并删除原 hover:bg-accent / hover:bg-secondary-hover（文字配色未变）
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎页主按钮 class 由 button-sheen-primary 改为 button-primary
- src/main/services/TrayService.ts — Windows/Linux 托盘图标 import 由 build/tray_icon.png 改为 build/icons/32x32.png（与打包版一致的圆角方形图标；mac 的 iconDark/iconLight 不变）
- src/main/services/MainWindowService.ts — dev + Windows 时向 WindowManager 注入 `icon: iconPath`（build/icon.png），修正 dev 任务栏/alt-tab 回退到 electron.exe 圆形默认图标的问题（打包版仍由 electron-builder 嵌入 icon.ico）
- src/main/core/window/WindowManager.ts — 删除 isDev 分支的 setAlwaysOnTop(true)（dev 窗口置顶已完成历史使命，恢复可正常层叠）
- 沉淀：Tailwind v4 的 -translate-y-* 生成独立 `translate` 属性，hover 上浮须写 `translate` 而非 `transform`，否则与基础类叠加成 -3px；animation.css 位于 layer(app)，可稳定覆盖 utilities 层的 hover:-translate-y-0.5 / hover:shadow-sm
- 验证：pnpm dev 重启成功（主窗口标题「美业伙伴 SkinBuddy Studio」正常显示，无启动阻塞）

## 微调P：dev userData 隔离固化（DevIsolated）
- src/main/core/paths/constants.ts — 默认 dev 后缀由 `Dev` 改为 `DevIsolated`；新增 `isDevInstance()`（`NODE_ENV === 'development' || !app.isPackaged`），`resolveDevProfileRoot()` 与 dev 日志分流统一改用该判定；`resolveDevUserDataPath()` 逻辑不变（`DEV_PROFILE_ROOT` 优先，否则默认 userData + 后缀）
- src/main/core/preboot/userDataLocation.ts — dev 分支判定由 `!app.isPackaged` 改为 `isDev || !app.isPackaged`（未设置 NODE_ENV 的未打包运行仍隔离）；`setPath` 前先 `ensureDirectory()` 创建目录（6 次 ×150ms 重试），避免 Electron 惰性解析 crashDumps 时因目录不存在而抛 `Failed to get 'crashDumps' path`
- 生产/打包逻辑未改动：BootConfig `app.user_data_path`、portable 分支、`CS_DEV_PROFILE_ROOT` 行为保持原样
- 默认值固化后 `CS_DEV_USER_DATA_SUFFIX` 不再是必需项（仍可覆盖，空白值回落 `DevIsolated`；非法后缀仍直接抛错）
- src/main/core/paths/__tests__/constants.test.ts、src/main/core/preboot/__tests__/userDataLocation.test.ts — 同步期望为 `DevIsolated`，新增 `isDev=true + isPackaged=true` 用例
- docs/contrib/development.md — 默认后缀说明改为 `DevIsolated`，补充 `NODE_ENV=development` 或未打包时生效

## 微调Q：清理三处 Cherry 种子残留（内置 Agent / 默认助手 / i18n 描述）
- resources/builtin-agents/cherry-assistant/agent.json — `name` 改为 `SkinBuddy Assistant` / `SkinBuddy 小助手`；`configuration.avatar` 由 🍒 改为 🤖（与 cherryAssistantSeeder 一致）；`instructions` 中英双语中的 `Cherry Studio` → `SkinBuddy Studio`、`Cherry Assistant` → `SkinBuddy Assistant`；`skills` 内部 ID（cherry-assistant-guide、cherry-studio-feedback 等）保持不变
- src/shared/data/presets/defaultAssistant.ts — `DEFAULT_ASSISTANT_NAME` 改为 `'SkinBuddy Assistant'`；`getDefaultAssistantNameForLocale` 中文分支返回 `'SkinBuddy 助手'`
- src/main/data/db/seeding/seeders/defaultAssistantSeeder.ts — version hash 中的 `localizedName` 描述串同步为 `SkinBuddy 助手` / `SkinBuddy Assistant`
- src/main/i18n/locales/*.json（15 个语言）— `agent.builtin.cherry_assistant.description` 的【描述值】中 `Cherry Studio` → `SkinBuddy Studio`（含 de-de 的连字符 `Cherry-Studio`）；key 保持不变；`cherry_support` / `cherry_doctor` 描述未动
- 未改动（有意保留）：`agent.builtin.cherry_assistant.*` i18n key、`cherryAssistant*` 类名/Seeder 名/内部 skill ID、`cherry_support` / `cherry_doctor` 描述
- 单测同步：defaultAssistantSeeder.test.ts 断言 `Cherry Assistant`/`Cherry 助手` → `SkinBuddy Assistant`/`SkinBuddy 助手`；AgentService.test.ts 全局搜索 subtitle 期望 `Cherry Studio` → `SkinBuddy Studio`
- 验证：`pnpm typecheck` 全绿；defaultAssistantSeeder / cherryAssistantSeeder / AgentService / BuiltinAgentProvisioner / createBuiltin*Session / renderer utils+资源目录+EntityResourceListActions+Sessions 测试均通过

## 微调O：移除“SkinBuddy 本地引擎”的 OAuth 授权登录入口
- src/renderer/pages/settings/ProviderSettings/ProviderSpecific/CherryInOauth.tsx — 未登录态不再渲染“授权登录”按钮（原先会打开 `open.cherryin.ai` 的 OAuth 页面），改为静态提示文案；移除 `handleOAuthLogin` / `handleCancelLogin` 与相关 import、状态（`isLoggingIn`、`isCancellingLogin`、`signInRequestIdRef`）
- 未改动：API 地址、密钥输入、余额/充值、退出登录、同步模型等逻辑保持原样（已登录态的充值/退出仍走原有 IPC）
- src/renderer/i18n/locales/*.json（15 个语言）— 新增 `settings.provider.oauth.cherryIn.api_key_hint`（zh：`使用下方 API 密钥接入你的模型服务（如 DeepSeek）`）
- src/renderer/pages/settings/ProviderSettings/__tests__/CherryInOauth.test.tsx — 未登录态断言改为“显示静态 API 密钥提示、无授权登录按钮”；删除两个已下线的 OAuth 登录/取消用例
- 保留（不再使用但未删除）：`cherryIn.login_button` / `not_logged_in` / `tagline` / `use_api_key` i18n key

## 技能中文化：内置技能显示层中文化（内部 ID 不动）
- 新增 src/renderer/utils/skillDisplay.ts — 按 `folderName` 对内置技能做**仅显示层**的名称/描述覆盖（`cherry-browser` / `cherry-computer` / `cherry-tool-guide`），其余技能回落原始字段
- src/renderer/hooks/resourceCatalog/useResourceLibrary.ts — 技能卡片名/描述改用 `getSkillDisplayName` / `getSkillDisplayDescription`
- src/renderer/pages/settings/SkillDetails/SkillDetails.tsx — 详情页标题、描述、开关 aria-label 与失败提示改用显示层名称
- src/renderer/hooks/useSkillLauncher.tsx — “立即试用”确认弹窗与失败提示改用显示层名称
- src/renderer/i18n/locales/*.json（15 个语言）— 新增 `settings.skills.builtin.cherry-browser.*`、`cherry-computer.*`、`cherry-tool-guide.*`（name/description）；zh-CN 显示名：浏览器控制 / 电脑操作 / 工具指引
- 未改动：技能目录名、SKILL.md frontmatter `name` 与描述、`mcp__cherry_tools__*` 调用名、SKILLS.md 工具标识；LLM 读取的技能正文保持原样；开关（按 `skill.id`）与立即试用（按 `skill.id`）逻辑未动
- 验证：`pnpm i18n:check` 通过；`pnpm typecheck` 全绿；CherryInOauth(6) / SkillDetails(6) / SkillsSettings(5) / useSkillLauncher(4) / useResourceLibrary(12) 测试通过

## 微调R：欢迎页三层字号阶梯定稿 + About 标题简化
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎区三层阶梯：① 主标题「欢迎使用 SkinBuddy Studio」不动；② 删除「美业伙伴」整行；③ 新中号行「AI 原生美业操作系统」（`text-muted-foreground text-[17px]`，替代原第二行 `美业伙伴` 的 `text-[22px]`）；④ 新小号英文行「AI-Native Beauty OS」（`text-muted-foreground/70 text-[12px]` + `letter-spacing: 0.14em`）；按钮区 / 隐私勾选 / 底部 setup_hint 不动
- src/renderer/pages/settings/AboutSettings/AboutSettings.tsx — 标题锁从「美业伙伴 SkinBuddy Studio」简化为「SkinBuddy Studio」；副标 `settings.about.description`（「全能 AI 工作站」）与版本号 Badge 不动
- alt 文案：logo `<img alt="美业伙伴 SkinBuddy Studio">` → `alt="SkinBuddy Studio"`（a11y）
- 未改动：i18n `onboarding.welcome.title`（当前未被组件消费，仅 `index.html` / 可能的其他入口引用）；`index.html` 两个页面的 `<title>` 与 `userDataRelocation/index.html` 标题保留「美业伙伴」未动（窗口标题属另一层级品牌决策）
- 验证：`pnpm typecheck` 全绿；OnboardingPage(37) / AboutSettings(6) 测试通过

## 微调R2：欢迎页排版终稿 + 入场动效时序
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎区排版终稿：
  - 中文标语「AI 原生美业操作系统」：`fontSize: 17px`、`color: #4a4c52`、`fontWeight: 500`（去掉 `text-muted-foreground`）
  - 其下新增 hairline 渐变线：`<div className="h-px w-[60px]" style={{ background: 'linear-gradient(90deg, transparent, #c9ccd3, transparent)' }} />`
  - 英文「AI-NATIVE BEAUTY OS」（全大写）：`fontSize: 11px`、`color: #9a9da5`、`letterSpacing: 0.22em`
  - 入场动效：icon→title→CN 标语→线→EN→按钮组，依次淡入上移，间隔 **60ms**（原 120ms），delay 0/60/120/180/240/300ms；CSS 类 `animation-brand-reveal` 本身是 one-shot（400ms ease-out + fill-mode both），不再额外干预
  - 主标题（30px）与按钮区组件结构不变

## 微调S：CherryIN provider 图标中性化
- packages/ui/src/components/icons/providers/cherryin/light.tsx — 背景色 `#FF5F5F`（红）→ `#2C2F36`（中性深色）；白色 "IN" 字母保持
- packages/ui/src/components/icons/providers/cherryin/index.tsx — `colorPrimary` 属性同步更新为 `#2C2F36`
- 影响范围：provider 列表卡片、编辑抽屉、模型同步面板、OAuth 面板等处的 CherryIN 图标全部自动更新（全局 provider 图标 registry 统一出口）
- **未改动**：`provider.cherryin` 内部 ID、API 地址 `open.cherryin.ai`、密钥功能、余额/充值/退出登录

## 微调T：订阅与用量中性化（内部版本文案）
- src/renderer/pages/settings/SubscriptionSettings.tsx — 顶部新增 `getAppEdition() === 'global'` 判定；非 global 版本（内部版）**永远**显示静态提示，不触发 Cherry Account 登录或用量查询 SWR
- src/renderer/pages/settings/ProfileSettings.tsx — 去掉 `{getAppEdition() === 'global' && <SubscriptionSettings />}` edition gate；订阅区块对所有版本可见（内部版渲染静态文案）
- src/renderer/i18n/locales/zh-cn.json — 新增 `settings.subscription.internal_edition_hint`：`内部版本：模型用量请前往你的 API 服务商控制台查看（如 DeepSeek）`
- src/renderer/i18n/locales/en-us.json — 新增 `settings.subscription.internal_edition_hint`：`Internal build: check your API provider console for model usage (e.g., DeepSeek).`

## 微调U：关于页去上游链接
- src/renderer/pages/settings/AboutSettings/AboutSettings.tsx — 三处改动：
  1. 顶部应用图标 `<button>` → 普通 `<div>`（去掉 `onClick` 跳转 GitHub、去掉 `aria-label`、去掉 `cursor-pointer`）
  2. 删除 6 行入口：帮助文档（BadgeQuestionMark）、更新日志（Rss）、官方网站（Globe）、开源项目（Github+Star）、意见反馈（MessageSquareText）、企业版（Building2）
  3. 保留：SkinBuddy Studio 标题、副标「全能 AI 工作站」、版本号 Badge、内部版本文案、调试面板（Bug）— 最后一项 AboutActionRow 带 `id="setting-about-debug-tools"` 保持锚点
- 死代码清理：删除不再使用的 imports（BadgeQuestionMark, Building2, Github, Globe, MessageSquareText, Rss, Star, FeedbackDialog, useOpenReleaseNotes, openExternalWebsite, i18n resolver）、state（`feedbackOpen`）、handlers（`onOpenWebsite`, `showEnterprise`, `onOpenDocs`）、JSX（`FeedbackDialog` 组件、所有被删入口的 Divider）
- 保留的 DoctorPanel 消费 useEffect（`useLocation`/`useNavigate`/`useSearch`）不受影响

## 微调T 修正：订阅提示改为无条件（覆盖上条 微调T）
- src/renderer/pages/settings/SubscriptionSettings.tsx — 删除 `getAppEdition()` 判定、`useCherryAccountSession`、`useSWR('cherry_cloud.account_plans.get')`、套餐卡片/用量进度条/登录按钮与全部相关辅助函数；所有版本一律只渲染静态提示（`settings.subscription.title` + `settings.subscription.internal_edition_hint`）
- src/renderer/pages/settings/__tests__/SubscriptionSettings.test.tsx — 重写为单用例：断言标题与静态提示存在、无按钮/进度条
- 验证：`pnpm typecheck` 全绿；SubscriptionSettings(1) / ProfileSettings 测试通过

## 启动锁（设置 → 通用 → 启动密码）
- src/shared/ipc/schemas/lock.ts（新建）— 5 条本地 IPC：`lock.status.get` / `lock.password.set` / `lock.password.update` / `lock.password.disable` / `lock.unlock`；已注册到 `ipcSchemas.ts`
- src/main/services/LockConfigService.ts（新建）— 密码使用 Node `crypto.scryptSync` 加盐哈希，落盘仅 `{ version, salt, hash, bypassUntil }`（文件 `lock-config.json`，数据目录下，权限 0600，原子写入）；校验用 `timingSafeEqual`；免密到期自动清理；改密/关闭需要当前密码；已注册到 `serviceRegistry.ts`
- src/main/ipc/handlers/lock.ts（新建）— 5 条路由处理器；已注册到 `ipcHandlers.ts`
- src/renderer/windows/main/lock/LockScreen.tsx（新建）— 深色品牌图标徽章 + 「SkinBuddy Studio」+ 圆角密码框 + 品牌蓝 `#0958D9`「进入」按钮；验证失败抖动（新增 `.animation-lock-shake`，含 `prefers-reduced-motion` 降级）+ `role="alert"` 错误文案；「7 天内免密登录本机」勾选；「忘记密码？」展开静态说明「请联系管理员重置（删除数据目录下 lock-config 键）」
- src/renderer/windows/main/MainApp.tsx — 启动顺序：欢迎页（`providerSetupStatus === 'pending'`）→ 锁屏（`lock.status.get` 返回 enabled、免密未生效且本会话尚未解锁）→ 主界面；锁状态加载中先显示 `BootFallback`，避免闪烁主界面；`unlockedThisSession` 保证未勾选 7 天免密时验证成功也能进入
- src/renderer/pages/settings/GeneralSettings/StartupPasswordSettings.tsx（新建）— 「启动密码」区块：设置/修改/关闭，当前密码 + 新密码 + 确认校验，免密到期时间展示；挂载到 GeneralSettings 常规设置页（开机启动之后、网络设置之前）
- src/renderer/i18n/locales/zh-cn.json / en-us.json — 新增 `lock.*` 与 `settings.general.lock.*` 文案
- 纯本地、不联网；与欢迎页互不冲突（首次运行仍先走引导）
- 验证：`pnpm typecheck` 全绿；LockScreen(3) / LockConfigService(4) / GeneralSettings(25) 测试通过

## 微调R3：欢迎页响应式垂直居中
- src/renderer/windows/main/onboarding/OnboardingPage.tsx — 欢迎步容器由 `flex h-full items-center justify-center px-6 pb-20`（固定底部 80px 内边距，内容视觉上偏）改为外层 `h-full w-full overflow-y-auto px-6 py-8` + 内层 `flex min-h-full flex-col items-center justify-center`：任意窗口尺寸下内容块位于视口正中，窄窗口内容超高时改为滚动而非裁切；落款行（AI-NATIVE BEAUTY OS）与按钮区间距 `mt-8` → `mt-10`（+8px）
- src/renderer/windows/main/onboarding/__tests__/OnboardingPage.test.tsx — 新增断言：存在滚动容器与 `min-h-full` 居中层、按钮区为 `mt-10`、不再使用 `pb-20`
- 验证：`pnpm typecheck` 全绿；OnboardingPage(38) 测试通过

## 品牌资产导出：复制到 D:\SkinBuddy\brand-assets（未完成，权限阻断）
- 目标目录 `D:\SkinBuddy` ACL 对当前用户仅 `ReadAndExecute`（`BUILTIN\Administrators` 为 `FullControl`，但当前进程未提权），写入被拒；源文件未做任何修改
- 已核实的实际像素尺寸：`build/icon.png` 1024×1024、`build/icon-source.png` 1024×1024、`build/logo.png` 512×512、`build/icons/16x16…1024x1024` 共 9 档（16/24/32/48/64/128/256/512/1024）；`build/icon.ico` 含 4 帧（48/32/16/256）；`build/icon.icns` 为 macOS 容器（System.Drawing 无法解码，未计入 PNG 清单）；`build/` 下无 SVG 文件


