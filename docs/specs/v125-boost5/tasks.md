# v1.2.5 补五 · 任务清单

> 依赖顺序：T1 → T2（看板）→ T3（工作台编号）→ T4（工单 drift）→ T5（笔记/历史）→ T6 验证 → T7 出包/提交

- [x] **T1 共享注册表**：新建 `resources/tools/sb-code-registry.js`
  - 种子 13 条（存量四码 `legacy:true`）；`list/get/byCn/matchEffects/nextSerial/brandPrefix/planProductCode/describe/tableHTML/validateNewCode`
  - 全局流水：全库最大 +1（2601–2605 → 2606）；封存码不参与匹配
  - 旧 `sb_fw_effect_codes_v1` 一次性无冲突迁移
  - 验收：`test-registry.mjs` 全绿

- [x] **T2 看板编号自动化**：`product-lifecycle.html`
  - 引入共享脚本；统一弹窗 `#pmMask`（新增/补发）
  - 新增产品：名称 → 自动编号；0/多命中必须人工选功效，确认禁用
  - 无编号卡片显示「补发编号」，确认后落码
  - 弹窗内「功效码对照」可展开；预览附 `WH = 美白 whitening`
  - 验收：新增唯一命中自动带号；多义拦截；补发成功；卡片入口不误开抽屉

- [x] **T3 工作台编号同源**：`formula-workbench.html`
  - 删除旧 `EFF_BUILTIN`/按码计数；`buildProductCode` 走 `SbCode.planProductCode`
  - 「新建产品并关联」弹窗：功效下拉（模糊必选）+ 对照入口 + 释义小字
  - 关联产品无编号 → 提示去补发，不静默生成
  - `#mCodeRule` 增「功效码对照」入口
  - 验收：新建产品编号 = 看板同源结果（同名称同库下同号）

- [x] **T4 工单 drift 守卫**：`sample-order.html`
  - `workbenchCode()` / `sourceCodeMismatch()`；`renderSource()` 双态；`checkDrift()` 先判编号
  - 不同编号：新横幅文案、同步禁用、显示「以当前配方新建工单」
  - 新建复用清空 + `importFromCfw` + `genOrderSuffix`
  - 编号下释义小字
  - 验收：A/B/C/D 四用例通过

- [x] **T5 笔记与 AI 历史**：`formula-workbench.html`
  - `sb_ai_history_v1`（按编号归档、时间倒序、摘要、查看/复制/再发送）
  - `sb_research_notes_v1` + 研发记录页签列表（时间/编号/来源/内容，查看/复制，手动新增）
  - 「插入研发笔记」只写笔记库；备注框存量不动
  - 验收：3% 本地拦截、桥调用 0；笔记与历史落库正确

- [x] **T6 验证与证据**
  - `.verify/v125-boost5/test-registry.mjs`、`smoke-boost5.mjs`（任务 1/2/3 分组）
  - 截图 4 组；铁律 14 3% 回归证据
  - 解包 `app.asar` SHA256 一致性

- [x] **T7 出包与提交**
  - CN 构建 + `electron-builder --dir`；记录 exe 路径/版本/时间/SHA256
  - `PNPM_CONFIG_VERIFY_DEPS_BEFORE_RUN=none` 跑 pre-commit，仅暂存本批文件
  - commit：`v1.2.5 补五：看板编号自动化+打样工单drift守卫+研发笔记与AI历史存档`
