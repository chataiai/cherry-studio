# CHANGES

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
