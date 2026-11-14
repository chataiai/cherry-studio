import * as z from 'zod'

/**
 * 铁律 14：配方精确含量永不进 AI 请求。
 *
 * 这个模块是唯一的"配方 → AI 上下文"收口点：
 *  - `FormulaAiContextSchema` 用 `strictObject` 拒绝任何多余字段（客户端误传 `amt` 会直接失败）
 *  - `hasExactAmount` 递归扫描载荷里所有字符串，命中 `N%` 即拒绝
 *  - `buildFormulaAiPrompt` 只输出「成分角色 / 功效标签 / 添加量档位」，产物中不出现任何百分数
 *
 * 校验是**拒绝**而不是过滤：越界请求在 IPC 边界被挡下，永远到不了服务商。
 */

export const FORMULA_AI_BANDS = ['trace', 'low', 'mid', 'high'] as const
export type FormulaAiBand = (typeof FORMULA_AI_BANDS)[number]

export const FORMULA_AI_PH_BANDS = ['lt4', '4to5', '5to6', '6to7', 'gt7'] as const
export type FormulaAiPhBand = (typeof FORMULA_AI_PH_BANDS)[number]

/** 精确含量特征：`3%`、`0.5 %`、`12.75%`。 */
export const EXACT_AMOUNT_PATTERN = /\d+(?:\.\d+)?\s*%/

export const FormulaAiIngredientSchema = z.strictObject({
  /** 成分角色，例如「保湿剂」「舒缓功效成分」。 */
  role: z.string().min(1).max(40),
  /** 功效标签，例如 ['保湿', '舒缓']。 */
  tags: z.array(z.string().min(1).max(24)).max(6).optional().default([]),
  /** 添加量档位（不是数值）。 */
  band: z.enum(FORMULA_AI_BANDS)
})
export type FormulaAiIngredient = z.infer<typeof FormulaAiIngredientSchema>

const formulaAiContextShape = z.strictObject({
  name: z.string().max(60).optional(),
  dosageForm: z.string().max(40).optional(),
  phBand: z.enum(FORMULA_AI_PH_BANDS).optional(),
  goal: z.string().max(300).optional(),
  ingredients: z.array(FormulaAiIngredientSchema).max(40).default([])
})
export type FormulaAiContext = z.infer<typeof formulaAiContextShape>

/** 递归扫描：任何字符串里出现 `N%` 都判为泄漏。 */
export function hasExactAmount(value: unknown): boolean {
  if (typeof value === 'string') return EXACT_AMOUNT_PATTERN.test(value)
  if (Array.isArray(value)) return value.some(hasExactAmount)
  if (value !== null && typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).some(hasExactAmount)
  }
  return false
}

export const FormulaAiContextSchema = formulaAiContextShape.refine((value) => !hasExactAmount(value), {
  message: '配方精确含量禁止进入 AI 请求（铁律 14）'
})

/** 用户需求描述同样不得夹带精确含量。 */
export const FormulaAiAskSchema = z
  .string()
  .min(1)
  .max(500)
  .refine((value) => !hasExactAmount(value), {
    message: '需求描述中不得包含精确含量（铁律 14）'
  })

const BAND_LABEL: Record<FormulaAiBand, string> = {
  trace: '痕量添加档',
  low: '低添加档',
  mid: '中等添加档',
  high: '高添加档'
}

const PH_BAND_LABEL: Record<FormulaAiPhBand, string> = {
  lt4: '强酸性区间',
  '4to5': '酸性区间',
  '5to6': '弱酸性区间',
  '6to7': '近中性区间',
  gt7: '碱性区间'
}

export const FORMULA_AI_SYSTEM_PROMPT = [
  '你是资深化妆品配方与功效文案专家。',
  '用户提供的是配方的结构化元信息：只有成分角色、功效标签、添加量档位（痕量/低/中等/高），',
  '不包含任何精确含量，也不包含 INCI 之外的配比信息。',
  '约束：',
  '1. 不得猜测、推导或输出任何具体百分比含量；如需要表达用量，只能用档位词（痕量/低/中等/高）。',
  '2. 不得编造法规限值、检测结论或临床数据；不确定时明确说明需人工核实。',
  '3. 输出面向 B 端门店可直接使用的专业表述，避免绝对化宣称与医疗功效断言。'
].join('\n')

/** 把结构化上下文与需求拼成最终 prompt —— 产物中不出现任何百分数。 */
export function buildFormulaAiPrompt(context: FormulaAiContext, ask: string): string {
  const lines: string[] = ['【配方结构化元信息（不含精确含量）】']

  if (context.name) lines.push(`配方名称：${context.name}`)
  if (context.dosageForm) lines.push(`剂型：${context.dosageForm}`)
  if (context.phBand) lines.push(`连续相 pH 区间：${PH_BAND_LABEL[context.phBand]}`)
  if (context.goal) lines.push(`目标：${context.goal}`)

  lines.push('', '【成分清单（角色 / 档位 / 功效标签）】')
  if (context.ingredients.length === 0) {
    lines.push('（未提供成分，请仅基于需求作答并说明信息不足）')
  } else {
    context.ingredients.forEach((item, index) => {
      const tags = item.tags.length > 0 ? `；功效标签：${item.tags.join('、')}` : ''
      lines.push(`${index + 1}. ${item.role}｜${BAND_LABEL[item.band]}${tags}`)
    })
  }

  lines.push('', '【需求】', ask)
  return lines.join('\n')
}
