import * as z from 'zod'

import { FormulaAiAskSchema, FormulaAiContextSchema } from '@shared/utils/formulaAiContext'
import { SchemeAiAskSchema, SchemeAiContextSchema } from '@shared/utils/schemeAiContext'

import { defineRoute } from '../define'

/**
 * SkinBuddy workbench tools — resolves a bundled local HTML tool
 * (resources/tools/*.html) so the renderer can embed it in a webview.
 */
export const workbenchRequestSchemas = {
  'workbench.open_tool': defineRoute({
    input: z.object({ toolId: z.string().min(1).max(64) }),
    output: z.object({
      url: z.string().min(1),
      title: z.string().optional(),
      /** Guest preload that exposes `window.sbBridge`; absent when the build output is missing. */
      bridgePreload: z.string().optional()
    })
  }),
  /**
   * 工作台工具的一次性 AI 调用。输入过 `FormulaAiContextSchema` / `FormulaAiAskSchema`
   * 两道硬校验（铁律 14）：任何精确含量都会在这里被拒绝，不会到达服务商。
   */
  'workbench.ask_ai': defineRoute({
    input: z.strictObject({
      formulaContext: FormulaAiContextSchema,
      ask: FormulaAiAskSchema
    }),
    output: z.object({ text: z.string() })
  }),
  /**
   * 方案引擎 AI 润色话术（铁律 14）。请求体严格三键：concern / effectCodes / bands。
   * SKU、产品名、INCI、精确含量、价格一律禁止入体。
   */
  'workbench.ask_scheme_ai': defineRoute({
    input: z.strictObject({
      schemeContext: SchemeAiContextSchema,
      ask: SchemeAiAskSchema
    }),
    output: z.object({ text: z.string() })
  }),
  /** 工作台工具直接导出 PDF：renderer 传来 base64，主进程弹保存对话框并写盘。 */
  'workbench.save_pdf': defineRoute({
    input: z.object({
      dataBase64: z.string().min(1),
      defaultName: z.string().min(1).max(255)
    }),
    output: z.object({ savedPath: z.string() })
  }),
  /**
   * 方案案例库（补九 P1）：从 localStorage 迁移至 userData/sb_case_store/case-store.json。
   * init 负责一次性迁移；list/save/remove/clear 走主进程 JSON 文件；export 弹保存对话框备份。
   * 载荷只允许选品/流程/话术/问题描述，主进程侧剥离供货价等敏感字段（铁律 14 兼容）。
   */
  'workbench.case_store_init': defineRoute({
    input: z.object({ legacyRaw: z.string().nullable() }),
    output: z.object({ migrated: z.boolean(), count: z.number() })
  }),
  'workbench.case_store_list': defineRoute({
    input: z.object({}),
    output: z.object({ v: z.number(), updatedAt: z.number(), cases: z.array(z.any()) })
  }),
  'workbench.case_store_save': defineRoute({
    input: z.object({ data: z.record(z.string(), z.any()) }),
    output: z.object({ saved: z.any() })
  }),
  'workbench.case_store_remove': defineRoute({
    input: z.object({ id: z.string().min(1).max(128) }),
    output: z.object({ removed: z.boolean() })
  }),
  'workbench.case_store_clear': defineRoute({
    input: z.object({}),
    output: z.object({ cleared: z.boolean() })
  }),
  'workbench.case_store_export': defineRoute({
    input: z.object({}),
    output: z.object({ savedPath: z.string() })
  })
}
