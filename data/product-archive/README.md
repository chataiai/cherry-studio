# 产品档案库（v1.3 · 任务 1）

花洲艾坊产品档案库的本地数据目录。运行时主数据在 localStorage `sb_product_archive_v1`；本目录只承载契约文件、导入原件与构建输入。

## 进 git 的文件（仅这 3 个）

| 文件 | 用途 |
| --- | --- |
| `README.md` | 本说明 |
| `field-map.json` | 17 列表头 → 规范化 key 映射（按模板中文表头原文锁定） |
| `sample.tsv` | 3 行脱敏样例，用于导入自测 |

## 不进 git 的文件

| 路径 | 内容 |
| --- | --- |
| `archive.json` | 交换快照（含 `source.sha256`、`registryUpdatedAt`） |
| `imports/` | 导入原件 TSV + 预警 txt |
| `images/` | 产品图片（jpg/png/webp） |
| `schemes/` | 方案库种子与快照（`scheme-lib.seed.json`、`scheme-lib.json`） |
| `name-map.seed.tsv` | 113 行「图中称呼→SKU」映射种子 |

## 导入约定

1. 编码只承诺 UTF-8（含 BOM）；GBK/ANSI 明确报错，请另存为 UTF-8。
2. 首行表头必须与 `field-map.json` 的 `header` 一致；`sku` / `name` 缺失整批拒收。
3. 导入为**全量替换**：同 `sha256` 提示「无变化」且不写库；导入前旧库备份到 `sb_product_archive_prev_v1`。
4. 模板无 `code` 列：`code`（`CHR-*`）导入后为空，有值时只允许由 `SbCode.planProductCode` 生成。
5. `status` 为本地维护字段（默认 `在售`），导入不覆盖。
6. `priceSupply` 仅本地可见，禁止进入 `build/catalog/` 产物与任何 AI 请求。
