# Spec: Y2 系统默认头像品牌化 + Y3 助手页上游残留

> 取代之前"替换深度求索服务商图标"的要求——大模型自带图标一律不动。

---

## Y2: 系统默认头像品牌化

### 目标
助手（assistant）和智能体（agent）的**默认头像**从 emoji 改为 SkinBuddy 品牌图标。用户自定义 emoji 能力保留，服务商/模型图标不动。

### 边界
- ✅ 助手/智能体**没有自定义头像时显示**品牌图
- ✅ 用户在"助手图标/智能体图标→Emoji表情"里换 emoji 的自定义能力**完全保留**
- ❌ 服务商/模型 emoji/图标**完全不动**
- ❌ 用户已有自定义头像**不动**
- ❌ 大模型自带图标**不动**（用户明确）

### 头像值格式与渲染链路（已验证）
```
数据库 configuration.avatar 字段
  ↓
getAgentAvatar() / getAgentAvatarFromConfiguration() — 返回 avatar 值或 fallback
  ↓
渲染组件（MessageAvatar / TabIcon / EmojiIcon / AgentLabel ...）
```

关键组件的 emoji vs 图片分流逻辑（已支持两种格式）：
- **MessageAvatar.tsx**：`isEmoji(avatar)` → `EmojiIcon`；否则 → `<AvatarImage src={avatar} />`
- **TabIcon.tsx**：`startsWith('emoji:')` → `EmojiIcon`；否则 → `<img src={icon} />`
- **isEmoji()**：`str.startsWith('http'/'data:')` → false；否则 EMOJI_REGEX 测试 → 图片路径 `/assets/xxx.png` 会走图片分支 ✅

### 需要改的函数（tabIcons.ts 有坑）
`src/renderer/utils/tabIcons.ts` 的 `emojiTabIcon(emoji)` 给**任何非空值**加 `emoji:` 前缀 → 如果默认值改成图片 URL，会被错误包装成 `emoji:/assets/logo-xxx.png`，TabIcon 检测到 `emoji:` 后传给 EmojiIcon 渲染**显示失败**。

**修复**：加 `isEmoji()` 判断，非 emoji 值原样返回。

### 图片资源
- 候选 1：现有 `src/renderer/assets/images/logo.png`（51KB，已被 9 处引用为 AppLogo）
- 候选 2：从 `build/icon-source.png`（1024 源，73KB）裁切成深色圆角方形后复制到 assets
- **决策点**：logo.png 是否符合"深色圆角方形风格"？需目测确认后选定

### 改动清单（按优先级）

#### P0 — 核心常量改值（自动覆盖大部分消费方）
| 文件 | 行 | 改动 |
|---|---|---|
| `src/shared/data/presets/defaultAssistant.ts` | L6 | `DEFAULT_ASSISTANT_EMOJI = '😀'` → 品牌图 import URL |
| `src/renderer/utils/agent.ts` | L11 | `DEFAULT_AGENT_AVATAR = '🤖'` → 品牌图 import URL |

#### P0 — emojiTabIcon 修复（不修复则图片在 tab 栏显示失败）
| 文件 | 改动 |
|---|---|
| `src/renderer/utils/tabIcons.ts` | `emojiTabIcon(emoji)` 加 `isEmoji()` 判断：非 emoji 直接返回原值，不加 `emoji:` 前缀 |

#### P0 — cherrySupportSeeder 种子品牌化
| 文件 | 行 | 改动 |
|---|---|---|
| `src/main/data/db/seeding/seeders/cherrySupportSeeder.ts` | L18 | `avatar: '🧰'` → 品牌图 URL |

#### P1 — 散落硬编码 fallback 替换为常量（可选但推荐）
12 处 `|| '🤖'` / `|| '💬'` / `|| '😀'` 硬编码，建议替换为引用 `DEFAULT_ASSISTANT_EMOJI` / `DEFAULT_AGENT_AVATAR` 常量，未来只改一处即可。

散落位置：
| 文件 | 行 | 当前 fallback | 类型 |
|---|---|---|---|
| `src/main/ai/streamManager/context/AgentChatContextProvider.ts` | 164 | `|| '🤖'` | agent |
| `src/main/services/remoteAccess/agentQueries.ts` | 334 | `|| '🤖'` | agent |
| `src/renderer/components/resourceCatalog/catalog/AssistantLibraryDialog.tsx` | 407 | `|| '🤖'` | agent preset |
| `src/renderer/components/resourceCatalog/dialogs/detail/AssistantPresetPreviewDialog.tsx` | 62 | `|| '🤖'` | agent preset |
| `src/renderer/components/resourceCatalog/dialogs/edit/AgentEditDialog.tsx` | 155 | `|| '🤖'` | agent |
| `src/renderer/hooks/resourceCatalog/useResourceLibrary.ts` | 88 | `|| '💬'` | assistant |
| `src/renderer/pages/home/components/AssistantConversationPickerDialog.tsx` | 86 | `|| '🤖'` | agent preset |
| `src/renderer/pages/settings/PromptSettings.tsx` | 97 | `|| '💬'` | assistant |
| `src/renderer/services/ExportService.ts` | 243 | `|| '🤖'` | agent |
| `src/renderer/utils/assistantTransfer.ts` | 99 | `|| '🤖'` | agent |

#### P2 — 图片资源处理（构建时）
- 选定 logo.png 或从 icon-source.png 裁切
- 如需裁切：用 sharp 脚本裁切为深色圆角方形
- import 路径：`import brandDefaultAvatar from '@renderer/assets/images/skinbuddy-brand.png'`

### 验收
- typecheck:node + typecheck:web 全绿
- 聊天区助手头像、智能体 tab 头像、产品反馈助手头像三处**默认**显示品牌图标
- 用户在"助手图标→Emoji表情"里手动选 emoji 后正常显示 emoji
- 模型选择器、服务商列表里的图标**不动**

---

## Y3: 助手页上游残留

### Y3-1 CherryAI 显示名

#### 问题
- i18n `provider.cherryai` 已经是 `"SkinBuddy"`（全部 15 个语言包）✅
- 但 `src/shared/data/presets/cherryai.ts:4` 定义 `CHERRYAI_PROVIDER_NAME = 'CherryAI'`
- `CherryAiDefaultModelSeeder` 用它写入数据库 `userProviderTable.name` 字段
- `batchUpsertTx` **只插新不改旧** → 已安装用户 DB 里 cherryai provider name 仍是 "CherryAI"
- 模型选择器显示分组名读的是 DB provider row 的 name

#### 改动
| 文件 | 行 | 改动 |
|---|---|---|
| `src/shared/data/presets/cherryai.ts` | L4 | `CHERRYAI_PROVIDER_NAME = 'CherryAI'` → 新名称 |
| 同上 | L9 | `CHERRY_CLOUD_MODEL_GROUP = 'Cherry Cloud'` → 同步新名称 |
| `src/main/data/db/seeding/seeders/cherryaiDefaultModelSeeder.ts` | run() 内 | 加 update 逻辑：对已存在的 cherryai / cherryai-subscription provider row 更新 name 为新值 |

#### 决策点
新名称是什么？选项：
- **A. "SkinBuddy 云端"**（推荐：明确区分本地/云端 provider）
- **B. "SkinBuddy"**（与 i18n 已有的 `provider.cherryai` 值一致）

#### 已安装用户生效机制
seeder 已用 `hashObject` 做版本控制，改常量后 hash 自动变 → 已安装用户重启后 seeder 重新跑。但当前 `ensureCherryAiDefaultProviderAndModelTx` 只调 `batchUpsertTx`（不 update）。**需加 update 分支**：如果 providerId 已存在但 name 不是预期值，执行 `tx.update(userProviderTable).set({ name: CHERRYAI_PROVIDER_NAME }).where(eq(...))`。

### Y3-2 产品反馈助手种子

#### 问题
`cherrySupportSeeder.ts` 种子字段带 Cherry 品牌 + 非品牌 emoji：
- `name.default = 'Cherry Support'`, `name.zh = '产品反馈'`
- `configuration.avatar = '🧰'`
- seeder version = '3'

#### 改动
| 文件 | 字段 | 原值 | 新值 |
|---|---|---|---|
| `cherrySupportSeeder.ts` | name.default | `'Cherry Support'` | `'SkinBuddy Support'` |
| 同上 | name.zh | `'产品反馈'` | `'SkinBuddy 反馈'` |
| 同上 | configuration.avatar | `'🧰'` | 品牌图 URL（与 Y2 一致） |
| 同上 | version | `'3'` | `'4'`（触发已安装用户重跑） |

#### 已安装用户生效
seeder executionPolicy = 'run-on-change'，version 变了会重跑。现有 agent 行有 update 逻辑（L40-42：`agentService.updateAgentTx(tx, existing.id, { name: CHERRY_SUPPORT_SEED.name.zh })`），但当前只检查 `existing.name === 'Cherry 支持'`（上游遗留的旧名）。**需扩展更新逻辑**：对已存在的内置 SUPPORT agent 更新 name 和 avatar。

### Y3-3 新种子默认模型

#### 问题
- `src/shared/data/presets/cherryai.ts:6`: `CHERRYAI_DEFAULT_MODEL_ID = 'qwen' as const`
- `src/shared/data/presets/defaultAssistant.ts:18`: `DEFAULT_ASSISTANT_SEED.modelId = CHERRYAI_DEFAULT_UNIQUE_MODEL_ID`
  → 新助手默认绑定 cherryai::qwen（上游 Qwen）
- 用户要求：默认指向深度求索（deepseek）

#### 棘手点
- CherryAI 托管 provider 的 API 端点（`api.cherry-ai.com`）是否能提供 deepseek 模型？**不确定，需验证**
- 深度求索 provider 是用户自配置的（providerId='deepseek'，无硬编码默认 modelId/uniqueModelId）
- 如果硬编码 deepseek 的 uniqueModelId（如 `deepseek::deepseek-chat`），但用户没配 deepseek provider → 默认模型绑定失败
- `defaultAssistant.ts` import 了 `CHERRYAI_DEFAULT_UNIQUE_MODEL_ID`，耦合了 cherryai provider

#### 决策点
**A. CherryAI provider 内换模型**：改 `CHERRYAI_DEFAULT_MODEL_ID` 为 CherryAI API 能提供的 deepseek 系 modelId（如果 cherry-ai.com 支持 deepseek）
- 好处：不引入新耦合，沿用现有托管 provider
- 风险：cherry-ai.com 是否支持 deepseek 模型未知

**B. 新增独立的默认模型常量**：不再耦合 cherryai provider，defaultAssistant 的 modelId 在运行时解析（优先找已配置的 deepseek provider 的模型，fallback 到 cherryai）
- 好处：解耦 cherryai，更灵活
- 风险：改动大，defaultAssistant 的 modelId 是 compile-time const

**C. 硬编码 deepseek uniqueModelId**：`DEFAULT_ASSISTANT_SEED.modelId = 'deepseek::deepseek-chat'`
- 好处：最直接，体现用户意图
- 风险：用户没配 deepseek 时默认模型无效；需确保 onboarding 引导用户配 deepseek

---

## 不做的事（明确排除）

- ❌ 服务商/模型图标/emoji 替换（用户明确不动）
- ❌ 大模型自带图标（用户明确不动）
- ❌ 多语言包 5 不动（de/el/es/fr/ja/pt/ro/vi/it/ru/tr/zh-tw 已有残留）
- ❌ CherryAI provider ID `cherryai` / IPC 路由 / API base URL / 数据库文件名（功能性必须项保留）
- ❌ 非 assistant/agent 场景的 emoji fallback（如 ActionTranslate.tsx 的语言 emoji）

## 验收清单

- [ ] typecheck:node + typecheck:web 全绿（exit 0）
- [ ] renderer 相关测试全绿
- [ ] 新建助手默认头像 = 品牌图，手动换 emoji 后显示 emoji
- [ ] 新建智能体默认头像 = 品牌图，手动换 emoji 后显示 emoji
- [ ] Tab 栏助手/智能体图标 = 品牌图（非 emoji 格式时 tabIcons 正确处理）
- [ ] 模型选择器 CherryAI 分组名 = 新名称（新安装 + 已安装）
- [ ] 产品反馈助手头像 = 品牌图，名称 = SkinBuddy 反馈（新安装 + 已安装）
- [ ] 服务商/模型图标/emoji 完全不动
- [ ] 无新增硬编码上游品牌引用
