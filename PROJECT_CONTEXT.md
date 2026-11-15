# SkinBuddy 项目总纲（PROJECT_CONTEXT）
> 每个新对话开局先读本文件+CHANGES.md。每次版本收官时更新本文件。

## 当前状态
- 线上：v1.2.5（2026-11-13，修正批）｜分支：skinbuddy-custom｜仓库：D:\dev\skinbuddy
- v1.2.5 身份专项（2026-11-15，待真机验收）= AUMID 改 `com.chirileane.skinbuddy`（运行时 / 打包 appId / 开始菜单快捷方式三方一致，与 Cherry Studio 分组分离）+ 免密状态统一与「立即取消免密」（新增 `lock.bypass.clear`，兼容旧键迁移）；工具 html、配方导出未动；未刷新 latest.yml、未出正式 setup。详见 CHANGES.md 顶部
- v1.2.5 补五（2026-11-15，待真机验收）= 产品看板编号自动化（新增/补发共用 `sb-code-registry.js`，全局流水 2601-2605 → 2606）+ 功效码注册表 13 码单一数据源（存量 SO/NJ/JZ/KZ 封存不改指，新增 WH/DS/AC/RP/HY/OC/SU/CL/EX）+ 打样工单 drift 编号守卫（换配方横幅/同步禁用/以当前配方新建）+ 研发笔记与 AI 历史本地归档；工具 smoke 32/32；主进程 / preload 未改；配方导出仍冻结；未刷新 latest.yml、未出正式 setup。详见 CHANGES.md 顶部
- v1.2.5 补二余项（2026-11-15，待真机验收）= AI 输出锁模板（六段骨架/禁表格/数值标黄/复制纯文本/结构异常提示）+ 研发记录 UX 五项（TMP 徽标 / 一键草稿 / 新建产品并关联 / 编号规则小字 / 来源漂移提示）+ 窗口图标统一排查（生产 Windows 无显式窗口 icon，`WM_GETICON=0`；CN 版 AUMID 仍为 `com.cherryai.cherrystudio.cn`，任务栏图标疑与该 AUMID 关联的 Cherry Studio 快捷方式图标同源）；工具 smoke 30/30；`sample-order.html` 与配方导出板块未动；未刷新 latest.yml、未出正式 setup。详见 CHANGES.md 顶部
- v1.2.5 补四（2026-11-15，真机验收通过）= 打样工单六项合一修复（温度同源 / PDF 桥接与真实字节 / 签署状态流 / 签后作废与只读 / 单位顺序 / 自然流式打印）；工具 smoke 48/48、preload 契约 12/12、生产真机 29/29；配方工作台与配方导出未改；未刷新 latest.yml、未出正式 setup。详见 CHANGES.md 顶部
- v1.2.5 补三（2026-11-14，待真机验收）= 打样工单实战验收修复（P0-1 同步提示 / P0-2 PDF 三宗罪 + 直导 / P1-1~1-6）；配方工作台、配方导出继续冻结；未刷新 latest.yml、未出正式 setup。详见 CHANGES.md 顶部
- v1.2.5 补二（2026-11-14，待真机验收）= 打样工单重做（P0-1~P0-10 + P1 打印）；配方导出板块本轮冻结未改，两项问题挂账下一轮；未刷新 latest.yml、未出正式 setup。详见 CHANGES.md
- v1.2.4（2026-11-13）= AI 通道修复 + 打样工单三修 + 编号体系 + sticky 头部
- v1.2.3（2026-11-13）= 工作台联动修复 + 两新工具品牌头 + AI 面板外观
- v1.2.2（2026-11-13）= better-sqlite3 ABI 修复与启动门禁升级
- v1.2.1（2026-11-13）= 视觉统一小批（品牌头+新工具 token 对齐+工作台 lucide 图标）
- v1.2.0（2026-11-13）= AI 首渗透（打样工单/专利双模/AI 助理/看板数据打通）
- v1.1.1（2026-11-09）= 上一稳定版，release-history 保留

## v1.2.5 修正批（2026-11-13）

**P0 交付**
- 头部回滚：删除 11 个工具内 v1.2.4 注入的 `#sb-hdr-unify`；配方工作台/原料数据库/专利空间/打样工单恢复滚动离场；私域线索运营保留原有 sticky 顶栏。
- AI 桥接：真包日志证实 `ask_ai` 已进入主进程并调用 `deepseek::deepseek-reasoner`，但 guest 侧 10s 超时先到，故必失败。现 guest 按方法超时（askAI 180s / openTool 15s），主进程 150s 主动 abort 并返回明确错误；宿主与主进程记录开始/耗时/完成/失败；失败路径改 toast + console，不再只有阻塞弹窗。

**P1 交付**
- 卡片图标并入标题行：11 张卡片统一「图标 + 标题」同一行基线对齐。
- 打样工单：相别改为配方工作台同源判定（水/油/乳化/活性/后置/待确认），含 `cfw_formula_arch_v1` 手动改判；新增「从配方工作台导入」读 `cfw_formula_v1`，添加量取 `pct`，缺失或 0.00% 显式告警；旧 A/B/C/D 自动迁移。
- 研发记录：新增「从当前配方生成草稿」与关联产品「+ 新建」，编号仍为 CHR-功效码-年序流水-F版次。

**验证与收尾（2026-11-14）**
- 构建/出包：electron-vite 构建 + electron-builder --dir 成功；真包 `app.asar` 内 `package.json`=1.2.5、`release-history.json` 顶部=1.2.5（同步通过）。`dist/latest.yml` 为 21:23 遗留 1.2.4，`--dir` 不重生成，出正式安装包时刷新。
- 冷启/WAL/SHM：真包冷启动成功无 Error 弹窗；运行期生成 `cherrystudio.sqlite-wal/-shm`，关闭后全部清理无残留。日志仅 `app-update.yml ENOENT`（--dir 固有，已 backoff）。
- typecheck：环境依赖缺失（@ai-sdk/* dist 被清）导致基线报错，非本批引入；本批改动文件不在错误列表。
- 免密收尾：`lock-config.json` 与原始备份 SHA256 完全一致，salt/hash 未变、`bypassUntil:null`；bypass 从未写入成功，无需恢复；重启后 `LOCK_PASSWORD_INPUTS=1` 仍弹锁屏（证据 `.verify/v125/20-relock-coldstart.png/.log`）。bypass 未进安装包、未进 git、未写日志。
- 界面验收按用户兜底条款跳过（需解锁）：AI 成功调用截图、P0-1 滚动对比、P1-1/1-2/1-3 截图待用户自行解锁后补验；代码级证据已就绪（`sb-hdr-unify` 0 命中、11 工具 inline script 语法校验通过）。

## v1.2.4 收官（2026-11-13）

**P0 交付**
- AI 通道：根因是 `MainWindowService` 的 `will-attach-webview` 对 `WorkbenchTool` 直接 `delete webPreferences.preload`，guest 永远没有 `window.sbBridge`。改为固定注入 `resolveBridgePreload()` 指向的随包桥接 preload，仍不信任 element 传入的 preload。实验矩阵（plain path / file URL × attach 前/后）四组均可注入，确认格式不是根因。
- 打样工单三修：`phaseOfCat` 兼容变型引擎英文枚举（water/oil/emulsifier…）；`readAmt` 兼容 `amt/pct/percent/amount`，`#sb` 载荷百分比不再丢；「顺序」列改为相内投料序号；`defaultNote` 按成分类别生成操作要点（防腐=45℃以下加入搅匀 / 增稠=撒入防结团 / 功效=低温防失活 / 香精=45℃以下加入）。

**P1 交付**
- 编号源头：配方工作台新增「关联产品」下拉（读 `chirileane.product.board.v1`）、产品编号派生、`产品编号-F版次` 自动递增、可配置前缀临时研发号、内置可扩展功效码表（新增功效自动建议首字母、冲突人工定夺）。存量编号不覆盖，仅在换关联或看板下发产品编号时派生；`save/restore/importJSON/exportJSON` 兼容，`expMeta` 兜底改为临时研发号预览。
- 头部统一：11 个工具注入 `#sb-hdr-unify`，sticky 浅色卡 + 入场微动效；变型引擎、打样工单、专利空间滚动时头部不再消失。
- 两个半成品诊断：`docs/specs/v124-diagnostics/` 下交付功效评价看板、合规文案审核器差距诊断与优化方案；合规文案审核器界面标题与导出署名去掉「诗芮澜」前缀，统一「合规文案审核」。

**验证**
- 双 tsc（`tsconfig.node.json` / `tsconfig.web.json`）均 exit 0。构建改走 node 直调（`node node_modules/electron-vite/bin/electron-vite.js build` 与 `--config electron.vite.entries.config.ts`），绕开 pnpm 在版本变更后触发的自动 install。
- node_modules 修复：pnpm 自动 install 反复在 `@ai-sdk/{anthropic,google,openai,openai-compatible}` 的 patched 目录丢失 `dist`（`ERR_PNPM_PATCH_FAILED`）。改法=`npm pack` 拉对应版本 tarball → 在 `%TEMP%` 内 `git apply` 对应 patch（在仓库内 apply 会被 git 跳过 `dist` 路径，须在仓库外执行）→ 覆盖回 `node_modules`；四包 `git apply -R --check` 均通过。
- 编号探针（`.verify/code-probe/`）：全新空号、存量 `FS-2026-001` 原样保留、关联产品生成 `CHR-NJ-2603-F01`、再生成递增 `F02`、临时号 `RD-2611-01`、刷新保持、`#sb=` 下发 `CHR-SO-2601` 自动派生 `CHR-SO-2601-F01`，全部通过。
- 投料表探针（`.verify/table-probe/`）：相映射 A/A/B/C/D/D/D，相内序号 1,2/1/1/1,2,3，添加量 72.5/4/8/0.2/0.8/0.2/3 完整，默认话术正确。
- P2-1（卡片图标横排）按「P2 先砍」本批未做。

**门禁与出包**
- win-unpacked 冷启（`--user-data-dir=D:\dev\skinbuddy\.verify\ud-124`）：`cherrystudio.sqlite` + `-wal` + `-shm` 生成，6 进程存活（合计约 1138.4MB），零 Error 弹窗；证据 `.verify/v124-startup-gate.png`（全新 profile 先走欢迎页，符合「首次运行先引导」设计）、`.verify/v124-lock-screen.png`（PrintWindow 抓窗口内容，SetForegroundWindow 被前台锁拦截，截图法改用 PrintWindow）。锁屏未复测：本批不动锁，v1.2.3 门禁已覆盖。
- 包内工具校验：`formula-workbench` / `sample-order` / `compliance-checker` 在 `app.asar.unpacked/resources/tools/*.html` 的 SHA256 与 `resources/tools/` 完全一致。
- setup：`dist/SkinBuddy-Studio-1.2.4-win-x64-setup.exe`，288.01MB，SHA256 `A8DBC6C6186557A5C6A4A8B76AB5DF5C24C8EF30B7AF976C8D17967BF41AFDAC`。
- portable：`dist/SkinBuddy-Studio-1.2.4-win-x64-portable.exe`，287.66MB，SHA256 `C7C7A9EA275564994A5152D1283DB87C8EE15D2C6C873094605825D959DD7908`；`dist/latest.yml` 指向 1.2.4。
- 原件仓同步待提权执行：沙箱禁写 `D:\SkinBuddy-Tools\`，11 个 `*.html.html` 与 `resources/tools/` 全部 DIFF，需管理员 PowerShell 复制（命令见交付汇报）。

## v1.2.3 收官（2026-11-13）

**P0 / P1 / P2 交付**
- 联动修复：`WorkbenchPage.tsx` 先通过 `prepareTool()` 完成真实 IPC 与 URL 解析，成功后才回复桥接并切换工具，失败通过桥接返回原因；变型引擎的同步异常、Promise 拒绝、弹窗阻止均显示 toast。打样工单新增首载与同页 `hashchange` 的 `#sb` 配方载入，异常 hash 也有 toast。
- 视觉：打样工单、专利空间统一为 48px LOGO + 24px 标题的单行品牌头与 95% / 1800px 版心；配方工作台 AI 面板只改外观，卡片 token 同源、需求/结果比例优化、铁律 14 可折叠、按钮组重排，AI 请求与硬校验未改。
- 编号：打样工单新增 `meta.code`；已关联按 `配方编号-SO序号` 生成工单号、`配方编号-SV序号` 生成批次/版次号，未关联维持 `SO-YYYYMMDD-序号`。旧 JSON 缺少 `code` 时自动补空，导入保持兼容。
- 原件仓四个工具已同步到 `resources/tools/`，原件、同步副本及包内文件 SHA256 一致；seeder、锁、铁律 14 校验层和 9 个老工具功能未改。

**门禁与验证**
- `pnpm typecheck:node` / `pnpm typecheck:web` 均 exit 0；四个工具内联脚本语法检查通过。
- Chromium 冒烟覆盖桥接成功载荷、同步 throw、Promise reject、弹窗阻止、首载 hash、同页 hashchange、坏 hash、SO/SV 编号及旧 JSON 导入，均通过且 page error 为 0；铁律 14 精确百分比本地拦截与安全载荷复验通过。
- 最终 win-unpacked 冷启生成 `cherrystudio.sqlite` + WAL + SHM，6 个进程（main、crashpad、gpu、utility、2×renderer）全部存活，合计约 955.3MB，零 Error 弹窗；实际进入“请输入启动密码”锁屏，证据为 `.verify/v123-startup-gate.png`、`.verify/v123-main-ready.png`。
- 验证限制：未提供启动密码，未绕过或修改锁，因此未执行解锁后的真实 Electron 宿主完整 UI 点击链；该限制不影响上述 Chromium guest 路径、宿主类型检查和打包冷启门禁结论。

**出包**
- version 1.2.3；`release-history.json` 与 `electron-builder.yml` 已写入中英发布说明，`dist/latest.yml` 指向 1.2.3。
- setup：`dist/SkinBuddy-Studio-1.2.3-win-x64-setup.exe`，288.01MB，SHA256 `84AAF901117AFD2035BE8FDD14CA0437ABD0C5D942E250CCA3C414C91536527D`。
- portable：`dist/SkinBuddy-Studio-1.2.3-win-x64-portable.exe`，287.65MB，SHA256 `C3C571DCB71D5D304E7EE1A160D8CD4E56CAFFDE183157118DB9CDB9342DDF9A`。

## v1.2 收官（2026-11-13）

**交付物**
- 第 10 工具 `resources/tools/sample-order.html`：打样生产指令单（A/B/C/D 四相投料、乳化温度默认 75℃、搅拌转速、均质时间、免责复核声明、`@media print` 出 PDF、`sb_sample_order_v1` 持久化、JSON 往返、接收 `#sb=` 与变型引擎 `res.recipe`）
- 第 11 工具 `resources/tools/patent-defense.html`：双模（撰写模式=交底书 8 段框架；查新规避=内置 RD-018/019 独权种子库 + 区间重叠三级判定 + 新颖性布局建议）
- AI 通道 `src/preload/workbenchBridge.ts`（产物 `out/preload/workbenchBridge.js`）：`sbBridge.askAI / openTool`，主进程 `workbench.ask_ai` 走默认服务商一次性调用
- 配方工作台 AI 助理：需求→只传 `role/tags/band`→结果回填可编辑/插入研发笔记
- 看板卡片「载入配方工作台」→ 载入对应配方并备份到 `cfw_formula_prev_v1`

**铁律 14 自证（`.verify/v120-ai-request.txt`）**
- 实际请求体仅 `{ask, formulaContext:{ingredients:[{role,tags,band}]}}`，无 `name`、无百分比
- 三层硬校验：IPC `z.strictObject` + `hasExactAmount` 递归扫 + 工具内 `AI_EXACT` 前置拦截；含 `3%` 的需求本地即拦

**门禁数据**
- 双 tsc（8G heap）exit 0；eslint 改动文件全绿；构建 `--dir` 与 `--win nsis portable` 均 exit 0
- win-unpacked 25s 冷启存活（须 `--user-data-dir` 隔离，见环境坑）
- 内存：主 327.1 / 渲染 232.2 / 渲染 202.0 / utility 66.5 MB，四类合计 827.8MB（v1.1.1 基线 976MB + 67MB 上档内）
- 零删除判据：form-transformer 19/0、formula-workbench 199/0、product-lifecycle 48/0；6 个未触碰工具 diff 为空
- 打包内 5 工具 SHA256 与 `resources/tools/` 一致

**出包**
- version 1.2.0；release-history + electron-builder.yml 中英条目；`npmRebuild:false`、node 直调
- 产物：setup 288.0MB / portable 287.6MB / blockmap / latest.yml → `D:\SkinBuddy\releases\`；`dist` `/MIR` → `D:\SkinBuddy\dist`（镜像内 `ProductVersion=1.2.0.0`）

**本轮踩坑与修复**
- product-lifecycle 整页空白：`cardHTML`/`bindCards` 引用了 IIFE 内定义的 `matchLib`/`openFormulaWorkbench` → 改 `typeof window.sbXxx==='function'` 守卫 + IIFE 内 `window.sbFindLibRecipe / sbOpenFormulaWorkbench` 桥接暴露（复测与 1.1.1 基线 68023B 一致）
- 沙箱 FS 过滤器使 `%APPDATA%`（Local/Roaming）不可写，导致打包版冷启 `Lock file can not be created: 0x5` 25s 即退 → 启动必须带 `--user-data-dir=D:\dev\skinbuddy\.verify\ud-*`

## 架构红线（永不可动）
- 双锁屏：启动锁+配方/原料工具密码锁；锁拒绝空密码=设计行为非bug
- 配方精确含量永不进 AI 请求（用成分角色/功效标签/区间档替代）
- 9 工具原版终修基准：D:\SkinBuddy-Tools\=唯一原件仓，改工具必走"改原件→同步→diff核对累加裁定"流程
- 累加裁定永保留：CS→SkinBuddy 品牌文案/原料库 B1 提醒/黄合规条/密码锁

## 本机环境坑（血泪换的）
- pnpm 金命令：pnpm install --node-linker=hoisted --shamefully-hoist --config.package-import-method=copy
- 出包：npmRebuild:false + node 直调不用 pnpm；typecheck 必带 NODE_OPTIONS=--max-old-space-size=8192
- D 盘新建目录写不了=NTFS 权限，跑 icacls "路径" /grant "PC-20260327MVKC\Administrator:(OI)(CI)M"
- GitHub release-assets 域名被墙：二进制（prek 等）走 ghfast.top 镜像手工落盘
- electron-builder 会漏收 pnpm 隔离布局的传递依赖（has-flag 前科）：新增依赖后核对 asar 内是否漏收
- Trae 沙箱 FS 过滤器使 `%APPDATA%`（Local/Roaming）不可写：打包版/可执行版冷启必须带 `--user-data-dir=D:\dev\skinbuddy\.verify\ud-*`，否则 `Lock file can not be created: 0x5` 秒退
- Trae Shell 会把子进程放进 Job Object，命令结束即回收：启动/等待/截图/测内存必须在同一条命令内完成（不能分多次 Shell 调用）
- **electron-rebuild 遇到 stale junction 会整体崩溃**：Trae 沙箱清理 pnpm 目录时会删掉大量 `.pnpm-junction-*` 符号链接，electron-rebuild 的 ModuleWalker 在 lstat 这些路径时 ENOENT 整体崩。`before-pack.js` 已内置 retry loop——捕获到 `.pnpm-junction` 命中的 ENOENT → 递归清除 node_modules 下所有 `.pnpm-junction-*` 残留 → 重试一次。**其余所有错误照常抛出，不跳过 better-sqlite3 重建**
- better-sqlite3 强制重建：宿主 Node NODE_MODULE_VERSION 147，Electron 44（SkinBuddy 当前）是 149。打包前必须从源码重建 better-sqlite3，否则启动即弹 "Migration Failed"（v1.2.1 曾因过度 try-catch 豁免了重建，踩过这个坑）

## 工作台内嵌的两个深坑（已修，勿回退）
- webview 只吃 src 的 HTML 属性：React 赋值无效，必须 ref+setAttribute
- `window.api.workbench.open()` 已在 preload 解包 `{ok,data}`，渲染层直接取得 `{url,title,bridgePreload}`，不得再读取 `.data.url`

## 门禁与出包
- 双 tsc+eslint 全绿；**win-unpacked 锁屏冒烟标准（v1.2.2 起升级）：启动后 sqlite WAL+SHM 必须生成、至少 5 个进程且角色完整（当前实测 6 个：main+crashpad+gpu+utility+2×renderer）、全程零 Error 弹窗=通过**。25 秒单纯存活已不足以判定 ABI 正确。
- bump 同步 release-history 中英条目；产物 D:\SkinBuddy\releases\ + dist /MIR（需提权复制，沙箱禁止直接写 D 盘根目录）
- 内存基线对比：v1.2.0 上档 827.8MB（宿主 433+渲染 221/Tab205/utility117+67MB 上档）；v1.2.2 完整启动约 1101MB（冷启 + sqlite 写入，含完整 CLAUDE skills 目录加载）；v1.2.3 最终冷启 6 进程合计约 955.3MB

## CS 残留老巢（清扫相关任务必读）
- agent 数据目录 USER.md/memory/FACT.md：非空后永不覆盖=旧 CS 文案真正来源；BuiltinAgentProvisioner 运行时重写品牌词
