# Checklist — v1.2 配方三件套 + AI 首渗透

验收判据逐条核对。勾选依据均为实际运行结果（截图 / 日志 / 命令输出），非代码自述。

## 任务 1 — 打样工单（第 10 工具）

- [x] `resources/tools/sample-order.html` 存在，且与 `D:\SkinBuddy-Tools\sample-order.html` 哈希一致
- [x] 品牌头 + 「本地运行」badge + 零外链（无 http/https/CDN 引用）
- [x] 投料表按 A/B/C/D 相分组，支持手工录入与双层排序（相序 → 行序）
- [x] 工艺参数区：乳化温度默认 75℃ 且可改；搅拌转速、均质时间可填
- [x] 「免责与复核声明」常驻可见、不可编辑、不可折叠，且随 PDF 一起输出（含"配方工程师复核 + 防腐挑战测试后方可投产"）
- [x] `@media print` 导出 PDF：按钮触发 `window.print()`，打印样式隐藏操作区
- [x] `localStorage['sb_sample_order_v1']` 持久化；JSON 导入 / 导出往返一致
- [x] 接收 `#sb=` 载荷与变型引擎 `res.recipe`，按 `cat` 映射到 A/B/C/D 相后 `render()+save()`
- [x] 变型引擎结果页按钮行新增「生成打样工单」，桥优先（`sbBridge.openTool`）、`window.open` 兜底
- [x] 截图 `.verify/v120-sample-order.png` 正常渲染（品牌头 / badge / 四相投料 / 75℃）

## 任务 2 — 专利空间双模（第 11 工具）

- [x] `resources/tools/patent-defense.html` 存在并与 `D:\SkinBuddy-Tools\` 副本一致
- [x] 双模 tab 可切换，`localStorage['sb_patent_v1']` 持久化 + JSON 导入导出
- [x] 撰写模式：输入配方与技术要点 → 输出交底书 8 段框架（技术领域 / 背景 / 现有技术缺陷 / 发明内容 / 技术方案 / 有益效果 / 实施例 / 替代方案）
- [x] 查新规避模式：内置 `PATENT_DB` 种子含 RD-018 / RD-019 独权（三成分区间浓度 + 连续相 pH 4.5–6.0 + 脱羧肌肽 10%–90% 载体微环境），结构留扩展位
- [x] 区间重叠三级判定（落入 / 邻近 / 无重叠）→ 风险表 + 新颖性布局建议 + 免责声明
- [x] 截图 `.verify/v120-patent-defense.png` 正常渲染（双模 tab + 撰写模式字段）

## 任务 3 — AI 通道 + 配方工作台 AI 助理

- [x] `out/preload/workbenchBridge.js` 产出，`contextBridge.exposeInMainWorld('sbBridge', { askAI, openTool })`
- [x] `WorkbenchPage` 在设置 `src` **之前** `setAttribute('preload', bridgePreload)`，并监听 `ipc-message` 回发应答
- [x] 主进程 `workbench.ask_ai` 走默认服务商一次性调用，失败/超时（10s）返回可读错误
- [x] 配方工作台「AI 助理」按钮 + 面板：需求输入、结果回填**可编辑**、复制、插入研发笔记
- [x] 载荷降维只含 `role / tags / band`（无 `name`、无 `amt`、无百分比）
- [x] 铁律 14 三层硬校验：IPC `z.strictObject` + `hasExactAmount` 递归扫描 + 工具内 `AI_EXACT` 前置拦截
- [x] 负例：需求含 `3%` 被本地拦截，不发请求
- [x] 正例自证：`.verify/v120-ai-request.txt` 记录实际请求体，`请求体含百分比 = false`，回填 48 字可编辑
- [x] 解锁后截图 `.verify/v120-workbench-ai.png`（铁律 14 提示条 + 需求框 + 发送/复制/插入 + 结果区）

## 任务 4 — 数据打通

- [x] 产品卡片（有 `code` 且能匹配配方库）渲染「载入配方工作台」按钮
- [x] 点击后跳转配方工作台并载入对应配方；载入前备份到 `cfw_formula_prev_v1`，提供恢复入口
- [x] 修复 IIFE 作用域缺陷（`matchLib` / `openFormulaWorkbench` 经 `window.sbFindLibRecipe` / `window.sbOpenFormulaWorkbench` 桥接），看板恢复渲染
- [x] 截图 `.verify/v120-product-lifecycle.png` 与 1.1.1 基线 `.verify/base-product-lifecycle.png` 一致（均 68023B）

## 范围纪律与累加裁定

- [x] 9 个既有工具未删功能：零删除行判据 form-transformer 19/0、formula-workbench 199/0、product-lifecycle 48/0
- [x] 6 个未触碰工具（`ingredient-database.html` 等）与 1.1.1 工厂基线 diff 为空
- [x] 未改 `seeder`，未动锁文件
- [x] 新工具无 "cherry" 字样残留

## 验证门禁

- [x] 双 tsc（`NODE_OPTIONS=--max-old-space-size=8192`，`--composite false`）exit 0
- [x] eslint 改动源文件全绿
- [x] 构建 `--dir` 与 `--win nsis portable` 均 PACK_EXIT=0
- [x] win-unpacked 冷启 25s 存活（`--user-data-dir` 隔离，规避沙箱锁文件不可写）
- [x] 内存基线：主 327.1 / 渲染 232.2 / 渲染 202.0 / utility 66.5 MB，四类合计 827.8MB，在 976MB + 67MB 上档内
- [x] 打包内 5 个工具 SHA256 与 `resources/tools/` 一致

## 出包与归档

- [x] `package.json` version = `1.2.0`
- [x] `electron-builder.yml` releaseNotes 与 `release-history.json` 均含 1.2.0 中英条目，1.1.1 条目保留
- [x] `npmRebuild: false`；全程 node 直调（未用 pnpm）
- [x] 产物：setup.exe（288.0MB）、setup.exe.blockmap、portable.exe（287.6MB）、latest.yml
- [x] 归档至 `D:\SkinBuddy\releases\`；`dist` 以 `/MIR` 同步至 `D:\SkinBuddy\dist`
- [x] 镜像内 win-unpacked exe `ProductVersion = 1.2.0.0`，且含 `sample-order.html`
