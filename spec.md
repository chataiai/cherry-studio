# Spec：今晚批量（微调AB / 微调AC / 补扫三件套）

状态：待批准（批准后执行，本批不打包）
范围：仅 renderer/utils、main seeders、i18n（zh-cn / zh-tw / en-us）、release notes 页面、帮助菜单。

---

## 0. 背景与已确认结论

- 品牌图标 = `src/renderer/assets/images/logo.png`（深色圆角 tile，透明角），即“品牌方块 tile”。欢迎页 `MainApp.tsx:56` 用法：`<img src={AppLogo} className="w-25 rounded-full" />`。
- 头像解析唯一入口：`resolveAvatarForRender()`（`src/renderer/utils/agent.ts`）；消费方：`MessageAvatar.tsx`、`resourceEntityIcon.tsx`。
- 内置身份标识：`agentTable.configuration.builtin_role` ∈ `assistant | support | doctor`（`BUILTIN_AGENT_ROLE`）。
- 默认助手（assistantTable）无 builtin 标记，仅能以“内置名称 + stock emoji”识别。
- 设备互联页二维码当前为真实配对 `PairingQr`（`create_invitation`），仅在 `connectionReady` 且存在 invite 时显示。
- 更新日志页远程来源 `app.updater.release_notes.get` 会混入上游 changelog。
- 帮助菜单「使用指南」仍打开 `https://docs.cherryai.com.cn/`。
- 意见反馈 `FeedbackDialog` 已中性化：GitHub 选项仅 toast、邮箱为“请联系系统管理员”、支持会话为本地 agent，无上游跳转。
- 诊断上传地址 `DIAGNOSTIC_REPORT_BASE_URL = ''`（已停用），系统诊断面板文案大多已 SkinBuddy 化。

---

## 1. 微调AB：默认头像回到品牌 tile + 存量 emoji 迁移清空

### AB1 渲染链路回退

**`src/renderer/utils/agent.ts`**
- 删除 `DEFAULT_ASSISTANT_EMOJI` 导入、`BRAND_AVATAR_EMOJI_SET`、`BRAND_AVATAR_SENTINEL`、`isBrandAvatar`。
- 新增 `import brandAvatar from '@renderer/assets/images/logo.png'`。
- `DEFAULT_AGENT_AVATAR = ''`。
- `getAgentAvatar()`：空值返回 `''`（不再回退 🤖）。
- `resolveAvatarForRender()`：`return val || brandAvatar`（空值 → 品牌 tile）。
- 更新注释，删除 sentinel 说明。

**`src/renderer/components/chat/messages/frame/MessageAvatar.tsx`**
- 删除 `BrandAtomIcon`、`isBrandAvatar` 引用与对应分支；品牌 tile 作为普通 `AvatarImage` 渲染在圆形/圆角容器内（容器本身无底色，无双层方块）。

**`src/renderer/components/chat/resourceList/base/resourceEntityIcon.tsx`**
- 删除 `BrandAtomIcon`、`isBrandAvatar`、`DEFAULT_ASSISTANT_EMOJI` 引用与两个品牌分支。
- `agentEmoji` 改为 `agent?.configuration?.avatar?.trim() ?? ''`，经 `resolveAvatarForRender` 后：emoji → `EmojiIcon`；否则（含品牌 tile 路径）→ `Avatar + AvatarImage`。

**`src/renderer/windows/main/lock/LockScreen.tsx`**
- `BrandAtomIcon` 改为 `import AppLogo from '@renderer/assets/images/logo.png'`。
- 保持 `size-20` 透明容器（无底色），内部 `<img src={AppLogo} alt="SkinBuddy Studio" className="size-20 rounded-full" />`，与欢迎页视觉一致。

**清理死代码**
- 删除 `src/renderer/components/icons/BrandAtomIcon.tsx`、`src/renderer/assets/images/brand-atom-light.png`、`brand-atom-dark.png`（删除前 grep 确认零引用）。

**直接使用 EmojiIcon 的空值回落**（空 emoji 会被 EmojiIcon 显示成 ⭐️，必须改为品牌感知渲染）
- `AgentLabel.tsx:22` → `renderAgentEntityIcon('emoji', agent, undefined, avatarSize)`（`classNames.avatar` 不再作用于图标，其余不变）。
- `historyRecordsHelpers.tsx:151` → `renderAgentEntityIcon('emoji', agent, undefined, 18)`。
- `AgentHistoryRecords.tsx:289 / 347` → `renderAgentEntityIcon('emoji', agent, undefined, 20 / 16)`。
- `PromptSettings.tsx:104` → `renderAgentEntityIcon('emoji', agent, undefined, 24)`。
- `AssistantHistoryRecords.tsx:440` 保持 `renderAssistantEntityIcon`，但 fallback 改 `assistant?.emoji ?? ''`（`DEFAULT_ASSISTANT_EMOJI` 变空后语义一致）。

**主进程镜像**
- `AgentChatContextProvider.ts:164`：`emoji: agent.configuration?.avatar?.trim() || '🤖'` → `|| ''`（与渲染端一致）。

**测试**
- `src/renderer/utils/__tests__/agent.test.ts`：`DEFAULT_AGENT_AVATAR` 期望改为 `''`；补一条 `resolveAvatarForRender('')` 返回品牌 logo 路径的断言。

### AB2 存量迁移（新增 seeder）

**新增 `src/main/data/db/seeding/seeders/BuiltinAvatarBrandUpgradeSeeder.ts`**
- `name = 'builtinAvatarBrandUpgrade'`，`version = '1'`，`executionPolicy = 'run-on-change'`。
- 事务 `db.transaction(..., { behavior: 'immediate' })`：
  1. 遍历 `agentTable` 未删除行；若 `configuration.builtin_role` ∈ `{assistant, support, doctor}` 且 `configuration.avatar.trim()` ∈ `STOCK = {'😀','💼','🤖','🧰','💬'}` → `update configuration = {...configuration, avatar: ''}`（保留其他字段）。
  2. 遍历 `assistantTable` 未删除行；若 `name` ∈ 内置名单 `{'SkinBuddy Assistant','SkinBuddy 助手','SkinBuddy 小助手','Cherry Assistant','Cherry 助手','Cherry 小助手'}` 且 `emoji` ∈ STOCK → `update emoji = ''`。
- 注册到 `seederRegistry.ts`（放在 `CherryAssistant` 之后、`CherrySupport` 之前均可，无 FK 依赖）。
- 版本号变化即触发已安装用户重跑；幂等，可重复执行。

**内置 seed 清空**
- `cherryAssistantSeeder.ts`：`configuration.avatar: ''`；`version '2' → '3'`。
- `cherrySupportSeeder.ts`：`configuration.avatar: ''`；`needsAvatarMigrate` 扩充 `🧰 / 🤖 / 💬 / 😀`，写回 `''`；`version '4' → '5'`。
- `src/shared/data/presets/defaultAssistant.ts`：`DEFAULT_ASSISTANT_EMOJI = ''`（`DEFAULT_ASSISTANT_SEED.emoji` 随之为空；hash version 自动变化，bootstrap-only 不影响存量）。
- 保留 `DEFAULT_AGENT_AVATAR` 常量供测试/兼容，值改为 `''`。

**不改动**
- 用户后加的自定义头像（不在 STOCK 集合、非内置角色）一律不碰。
- 欢迎页、exe/托盘/开始菜单/关于页大图标保持现有 tile 不变。

---

## 2. 微调AC（修订版）：设备互联页二维码占位

**`DeviceConnectionsSettings.tsx`**
- 新增常量 `const MOBILE_PLACEHOLDER_QR = 'SkinBuddy 移动端规划中，敬请期待——以颜为本科技'`。
- 删除 `qrPayload` 计算（改为不再使用真实配对载荷）。
- 配对区域内二维码视觉区改为固定渲染（不再依赖 `connectionReady` / `invitation`）：
  ```tsx
  <div className="flex flex-col items-start gap-2">
    <div className="rounded-lg border border-border bg-white p-3">
      <QRCodeSVG value={MOBILE_PLACEHOLDER_QR} size={180} level="M" title={t('deviceConnections.pairing.title')} />
    </div>
    <p className="text-foreground-tertiary text-xs leading-5">{t('deviceConnections.pairing.placeholder')}</p>
  </div>
  ```
- 保留 iOS/Android 相关文案与页签（不删 i18n keys；`MobileAppDownload` 仍为 null 占位）。
- “已安装，去连接”按钮：已核实 `onClick={() => setStep('connect')}`，无上游跳转 → 不禁用，但文案改为“继续（移动端规划中）”，满足“提示功能规划中”。

**i18n（仅 zh-cn / zh-tw / en-us）**
- 新增 `deviceConnections.pairing.placeholder`：
  - zh-cn：`移动端仍在规划中，上方二维码仅作占位展示。`
  - zh-tw：`行動端仍在規劃中，上方 QR Code 僅作佔位展示。`
  - en-us：`The mobile app is still in planning; the QR code above is a placeholder.`
- 更新 `deviceConnections.pairing.hint`：
  - zh-cn：`移动端仍在规划中，本页保留配对入口以便后续接入。`
  - zh-tw：`行動端仍在規劃中，本頁保留配對入口以便後續接入。`
  - en-us：`The mobile app is still in planning; this page keeps the pairing entry for future rollout.`
- 更新 `deviceConnections.guide.continue`：
  - zh-cn：`继续（移动端规划中）`
  - zh-tw：`繼續（行動端規劃中）`
  - en-us：`Continue (mobile app planned)`

---

## 3. 补扫三件套

### C1 更新日志只显示 SkinBuddy 自有版本

**`src/renderer/pages/releaseNotes/ReleaseNotesPage.tsx`**
- 移除 `app.updater.release_notes.get` 调用、`remoteReleases` 状态、`mergeReleaseHistory` 合并与相关 `useEffect`、`logger`、`ipcApi`、`ReleaseNotesEntry` 导入。
- 仅渲染 `bundledReleases = mergeReleaseNotes({ releaseNotes: __APP_RELEASE_NOTES__, version: __APP_RELEASE_VERSION__ }, __APP_RELEASE_HISTORY__)`。
- 默认展开 `[bundledReleases[0].version]`。
- 不修改 `release-history.json` / `parseReleaseHistory` / `validateCurrentReleaseHistory`，打包校验不受影响。

### C2 帮助菜单

**`src/renderer/components/layout/HelpMenu.tsx`**
- 删除「使用指南」`MenuItem`、`openDocs()`、`BookOpen` / `AppLogo` / `useMiniAppPopup` 导入与调用；`i18n` 不再需要时从 `useTranslation()` 解构中移除（保留 `t`）。
- 其余菜单项保持：新功能（本地 release notes 路由）、报告问题（DoctorPopup report）、意见反馈（FeedbackDialog）、系统诊断（DoctorPopup checks）。

**反馈链路核查结论（无需改动）**
- `FeedbackDialog` 已中性化：GitHub 选项仅提示、邮箱为“请联系系统管理员”、Agent 反馈走本地 `ai.agent.support_session.create`，无上游跳转。
- `help.guide` 等 i18n 键保留（无入口引用，不影响校验）。

### C3 系统诊断面板上游残留（只列清单，不改）

1. `src/main/ai/agents/doctor/doctorTools.ts:123` — 工具描述 `Query Cherry Studio business data via the Data API.`
2. `src/main/services/diagnostics/CherryDiagnosticUploadClient.ts`（及 `index.ts` 导出）— 类名/模块名含 Cherry；上传地址取 `DIAGNOSTIC_REPORT_BASE_URL`，当前值为 `''`（已停用，但命名仍是上游痕迹）。
3. `src/renderer/i18n/locales/zh-cn.json` — `settings.doctor.checks.provider-cherry-account.*` 键名含 cherry（显示文本已为“SkinBuddy 账户”）。
4. `settings.about.diagnostics.report.*` — “状态链接/反馈 ID”仍对应上游诊断服务形态（服务已停用时相关入口应否隐藏，待确认）。
5. `src/renderer/i18n/locales/zh-cn.json:2979` `ovms.description` — 路径 `%USERPROFILE%\.cherrystudio\ovms` 与 GitHub 文档链接（非诊断面板，顺带列出）。
6. 测试残留引用 `support@cherry-ai.com`（`pages/settings/__tests__/FeedbackDialog.test.tsx`、`AboutSettings/__tests__/DiagnosticBundlePanel.test.tsx`），组件实际已改“请联系系统管理员”，测试可能过期。

以上不改代码，等确认后中性化。

---

## 4. 验证与收尾

- `pnpm typecheck`（含 web）通过。
- 相关测试：`agent.test.ts`、seeder 相关测试（新增 seeder 测试：内置角色清空 / 用户自定义保留）、`ReleaseNotesPage` 相关测试、`DiagnosticBundlePanel`/`FeedbackDialog` 如受改动影响。
- `CHANGES.md` 追加本批条目（AB/AC/C1/C2，C3 仅记录清单）。
- 不打包；不修改 `release-history.json`；不提交（用户未要求 commit）。

## 5. 明确不做

- 不删除 i18n `deviceConnections.download.*`（iOS/Android 页签文案保留）。
- 不改 `FeedbackDialog` 已中性化逻辑。
- 不改系统诊断面板任何文案（C3 仅清单）。
- 不动欢迎页 / 应用图标 / 托盘 / 关于页大图标。
- 不打包、不触发 electron-builder。
