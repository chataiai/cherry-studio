---
name: sb-tool-ui-upgrade
description: SkinBuddy 工作台内置单文件工具页（resources/tools/*.html）的 UI 控件升级与验收工作流。当需要把单选下拉/datalist 升级为多选标签、给控件加校验联动、补 loading 与空态反馈，或任何"改完必须能证明"的工具页改动时使用。流程：改 HTML/JS → 本地 Edge CDP 验收脚本 → 现有回归全绿 → 精确 git add 提交。
---

# SkinBuddy 工具页 UI 控件升级

适用于 `resources/tools/*.html` 这些零依赖 IIFE 工具页（`(function(global){...})(window)` 暴露 `global.SbXxx`）的控件改造，以及必须带证据交付的 UI 修复。

## 仓库铁律（先读再动手）

- 不碰锁屏密码、免密、`lock.bypass`；不出 `setup.exe`；不刷新 `latest.yml`。
- 每改必验，并向用户贴原始输出（PASS 数 / failed 数 / exit code）。
- 提交纪律：`git status` → **精确** `git add <具体文件>` → `git commit`，pre-commit 必须过（Oxfmt / ESLint / Bilingual pairing）。
- `.verify/` 在 `.gitignore` 里（注释为「真包验收证据（截图/日志），不入库」）。验收脚本只作本地证据：**不要 `git add`，更不要 `git add -f`**；入库的是产品改动本体。若用户要求连脚本一起入库，先说明该规则并让用户选择。

## 步骤

### 1. 先定"真值容器"

改造前先确认唯一真值存在哪里。工具页的通行做法是 **hidden input / state 字段持有内部值，新控件只是它的视图**。

例：`product-archive.html` 的 `#f_effCode`（hidden）始终保存 `SW,RP,HY` 这种逗号分隔字符串，标签只是 `render()` 的产物。这样保存逻辑、TSV 导入导出、JSON 快照、`scripts/catalog/build-catalog.mjs` 全链路都不用改。

### 2. 改 HTML/JS 的落点

- CSS 追加在 `</style>` 之前，用带前缀的类名（如 `.eff-box`）避免撞车。
- `buildForm()` 里**隐藏原控件**（`classList.add('hidden')` + `aria-hidden`）再插入新控件；不要动 `DRAWER_FIELDS` 结构，否则会连带影响 TSV 列映射与列表渲染。
- 新增 `bindXxx(real, box, input)`，内部固定四个动作：`render()` / `commit()` / `addXxx()` / `removeXxx()`，并把 `{ render, commit, setValue }` 挂到容器上（如 `box._eff`）供外部调用。
- `openDrawer()` 统一赋值后**必须强制重渲染**（`box._eff.render()`），否则回显空白。

### 3. 写本地 Edge CDP 验收脚本（`.verify/<version>/xxx.mjs`）

- `node:http` 起静态服务器（如 8788）+ Edge headless `--remote-debugging-port=9351` + `ws` 连 CDP。
- 每次运行先清 `localStorage` 再种**固定 fixture**，保证幂等可重复。
- 断言顺序：初始回显 → 逐次交互 → 保存后 `localStorage` → 重开抽屉回显 → 删除/编辑后再次保存。
- 集合类断言用 `.sort().join(',')` 比对，**不要依赖标签 DOM 顺序**（倒序 `insertBefore` 会让 DOM 顺序与值顺序相反）。
- 只驱动被测控件；不要顺手多塞一个输入值，否则会污染后面所有集合断言。
- 脚本输出 `===== N/N PASS =====`，失败 `exit 1`、成功 `exit 0`。

### 4. 跑现有回归

```bash
node .verify/v130/eff-multi-select.mjs        # 本次改动专项验收
node .verify/v130/smoke-product-archive.mjs   # 既有回归，必须 0 failed
```

回归数字下降或有 failed，先修再继续，不要只报专项通过。

### 5. 提交

```bash
git status
git add resources/tools/product-archive.html
git commit -m "fix(product-archive)：<关键行为>；<验收结论>"
```

提交信息写「改了什么行为 + 验证结论」，不写「修改了某行」。

## 常见坑

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 抽屉打开后新控件空白 | 只赋值给 hidden input，没重渲染标签 | `openDrawer()` 末尾调 `box._xxx.render()` |
| 保存后值顺序和点选顺序不一致 | `render()` 用倒序 `insertBefore` | 断言改集合比对，或改成顺序插入 |
| 验收脚本首跑大面积失败 | 测试自己多输入了一个值 | 精简测试用例，只驱动被测控件 |
| 中文输入被当成非法码 | 允许中文则走名称反查，否则报错提示 | 用 `splitCodes` + 校验函数统一入口 |
| 值里出现空格/顿号 | 分隔符只认半角逗号 | `splitCodes` 按 `[,，/、;；\s]+` 切分后再 `join(',')` |

## 参考实现

- `resources/tools/product-archive.html`：`bindEffTags()`（标签式多选：回车/失焦/选码即加、Backspace 回删、封存/未注册着色、hidden input 恒逗号分隔）。
- `.verify/v130/eff-multi-select.mjs`：18 项 CDP 验收（初始回显 → 加 RP/HY → 去重 → 保存 → 重开回显 → 删 RP → 再保存）。
- `.verify/v130/smoke-product-archive.mjs`：产品档案库 71 项回归。
