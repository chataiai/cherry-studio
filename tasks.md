# Tasks：今晚批量（AB / AC / C1-C3）

> 前置：spec.md 已批准。本批不打包、不提交。

## T1 AB1 渲染链路回退（品牌 tile）
- [x] `src/renderer/utils/agent.ts`：恢复 `brandAvatar` 导入，移除 sentinel/isBrandAvatar/emoji 集合；`DEFAULT_AGENT_AVATAR = ''`；`resolveAvatarForRender` 空值返回品牌 logo。
- [x] `MessageAvatar.tsx`：删除 BrandAtomIcon / isBrandAvatar 分支，品牌走 `AvatarImage`。
- [x] `resourceEntityIcon.tsx`：删除 BrandAtomIcon / isBrandAvatar / DEFAULT_ASSISTANT_EMOJI，品牌走 `AvatarImage`。
- [x] `LockScreen.tsx`：透明容器内渲染 `logo.png`（`size-20 rounded-full`）。
- [x] 4 处直接 EmojiIcon 调用改 `renderAgentEntityIcon('emoji', agent, ...)`：AgentLabel / historyRecordsHelpers / AgentHistoryRecords(×2) / PromptSettings。
- [x] `AssistantHistoryRecords.tsx` fallback emoji → `''`。
- [x] `AgentChatContextProvider.ts` 头像默认值 `|| ''`。
- [x] 删除 `BrandAtomIcon.tsx`、`brand-atom-light.png`、`brand-atom-dark.png`（先 grep 零引用）。
- [x] 更新 `agent.test.ts` 断言。

验收：聊天头像 / 助手列表 / 智能体列表 / 锁屏均为单层品牌 tile；欢迎页不变。

## T2 AB2 存量 emoji 迁移
- [x] 新增 `BuiltinAvatarBrandUpgradeSeeder.ts`（run-on-change，清空内置角色与内置默认助手的 stock emoji）。
- [x] `seederRegistry.ts` 注册。
- [x] `cherryAssistantSeeder.ts` avatar=''、version→3。
- [x] `cherrySupportSeeder.ts` avatar=''、needsAvatarMigrate 扩充、version→5。
- [x] `defaultAssistant.ts` `DEFAULT_ASSISTANT_EMOJI=''`。
- [x] 新增/更新 seeder 测试：内置清空、用户头像保留。

验收：新装与存量内置身份均回落品牌 tile；自定义头像不变。

## T3 AC 设备互联页
- [x] 常量 `MOBILE_PLACEHOLDER_QR`；删除 `qrPayload`；二维码区固定渲染占位 QR。
- [x] i18n（zh-cn/zh-tw/en-us）：新增 `pairing.placeholder`，更新 `pairing.hint`、`guide.continue`。
- [x] 核实“已安装，去连接”仅本地 setStep（无上游跳转）→ 保留可用，文案改为“继续（移动端规划中）”。

验收：二维码可见且编码占位文案；iOS/Android 页签保留；无上游跳转。

## T4 C1 更新日志过滤
- [x] `ReleaseNotesPage.tsx` 移除远程 fetch/merge，仅渲染 bundled。
- [x] 确认 `release-history.json` 与 validate 相关代码未改。

验收：页面只显示 SkinBuddy 自有版本；打包校验逻辑不受影响。

## T5 C2 帮助菜单
- [x] `HelpMenu.tsx` 删除使用指南入口及无用导入（BookOpen/AppLogo/useMiniAppPopup/i18n）。
- [x] 复核反馈/诊断链路无上游跳转（已中性化，记录结论）。

## T6 C3 清单（不改）
- [x] 输出系统诊断面板上游残留清单（doctorTools 描述、CherryDiagnosticUploadClient 命名、provider-cherry-account 键名、诊断状态链接、ovms 路径、过期测试引用）。

## T7 验证与收尾
- [x] `pnpm typecheck`
- [x] 运行相关单测（agent / seeders / releaseNotes / feedback）
- [x] 更新 `CHANGES.md`
- [ ] 汇报（不打包）
