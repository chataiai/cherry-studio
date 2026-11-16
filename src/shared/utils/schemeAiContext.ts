import * as z from 'zod'

import { FORMULA_AI_BANDS, hasExactAmount } from './formulaAiContext'

/**
 * 铁律 14 · 方案引擎 AI 边界。
 *
 * 方案引擎 AI 只做「话术润色与机理转述」，绝不改选品、排序、流程。
 * 进入 AI 请求体的只有三件事：客户主诉（脱敏）、目标功效码、添加量档位。
 * SKU / 产品名 / INCI 全成分 / 精确含量 / 零售价 / 供货价 一律禁止入体。
 *
 * 三层校验（与配方侧同构）：
 *  1. 工具内 `AI_EXACT` + `PRICE_HINT` 正则前置拦截（本地，桥调用 0 次）
 *  2. IPC 边界 `SchemeAiContextSchema`（strictObject 三键 + hasExactAmount refine）
 *  3. 工具内 `aiHasExactAmount` 递归自检
 */

/** 价格护栏：命中即拦，禁止任何价格语义进入 AI 请求。 */
export const PRICE_HINT = /(?:¥|￥|RMB|元|报价|供货价|底价|成本|毛利|赚|利润)/i

export const SchemeAiContextSchema = z
  .strictObject({
    /** 客户主诉脱敏摘要，不含产品名/SKU/价格。 */
    concern: z.string().min(1).max(300),
    /** 目标功效码（在用码，2 字母大写），最多 6 个。 */
    effectCodes: z.array(z.string().regex(/^[A-Z]{2}$/)).max(6),
    /** 添加量档位（复用配方侧档位，不是数值）。 */
    bands: z.array(z.enum(FORMULA_AI_BANDS)).max(40)
  })
  .refine((v) => !hasExactAmount(v), {
    message: '精确含量禁止进入 AI 请求（铁律 14）'
  })
  .refine((v) => !PRICE_HINT.test(v.concern), {
    message: '价格信息禁止进入 AI 请求（铁律 14）'
  })
export type SchemeAiContext = z.infer<typeof SchemeAiContextSchema>

/** 用户润色需求（含话术草稿）。同样不得夹带精确含量与价格。 */
export const SchemeAiAskSchema = z
  .string()
  .min(1)
  .max(2000)
  .refine((v) => !hasExactAmount(v), {
    message: '需求中不得包含精确含量（铁律 14）'
  })
  .refine((v) => !PRICE_HINT.test(v), {
    message: '需求中不得包含价格信息（铁律 14）'
  })

export const SCHEME_AI_SYSTEM_PROMPT = [
  '你是花洲艾坊美容院线的资深护肤顾问话术编辑。',
  '你的任务只有一项：把给定的话术草稿润色得更自然、更有温度、更易被客户接受。',
  '严格约束：',
  '1. 只润色话术，不得增删、替换、重新排序任何产品（核心单品、配品）与早晚流程步骤。',
  '2. 不得猜测或输出任何具体百分比含量、价格、供货价、成本、毛利；需要表达用量时只能用「适量」「少量」。',
  '3. 不得使用绝对化宣称（如「100%」「根治」「永不复发」）与医疗功效断言（如「治疗」「消炎」「修复激素脸」）。',
  '4. 语气亲切但专业，面向 B 端门店顾问可直接对客户复述。'
].join('\n')

/**
 * 把结构化上下文与润色需求（含话术草稿）拼成 prompt。
 * 产物中只出现主诉摘要、功效码、档位词，不出现 SKU / 产品名 / 价格 / 成分 / 流程。
 */
export function buildSchemeAiPrompt(context: SchemeAiContext, ask: string): string {
  const lines: string[] = ['【方案结构化元信息（不含产品/价格/成分）】']
  lines.push(`客户主诉：${context.concern}`)
  if (context.effectCodes.length > 0) {
    lines.push(`目标功效：${context.effectCodes.join('、')}`)
  }
  if (context.bands.length > 0) {
    const bandLabel: Record<string, string> = { trace: '痕量', low: '低', mid: '中等', high: '高' }
    lines.push(`添加量档位：${context.bands.map((b) => bandLabel[b] ?? b).join('、')}`)
  }
  lines.push('', '【润色需求与话术草稿】', ask)
  return lines.join('\n')
}
