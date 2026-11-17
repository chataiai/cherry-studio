import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

import { app, BrowserWindow, dialog } from 'electron'

import { application } from '@application'
import { loggerService } from '@logger'
import type { UniqueModelId } from '@shared/data/types/model'
import type { workbenchRequestSchemas } from '@shared/ipc/schemas/workbench'
import type { IpcHandlersFor } from '@shared/ipc/types'
import { buildFormulaAiPrompt, FORMULA_AI_SYSTEM_PROMPT } from '@shared/utils/formulaAiContext'
import { buildSchemeAiPrompt, SCHEME_AI_SYSTEM_PROMPT } from '@shared/utils/schemeAiContext'

import { exposeAiError } from './exposeAiError'

const logger = loggerService.withContext('WorkbenchIpc')

/** 与 guest preload 的 askAI 超时对齐：guest 180s，主进程 150s 先给出明确失败原因。 */
const AI_TIMEOUT_MS = 150_000

interface WorkbenchManifestEntry {
  id: string
  file: string
  title?: string
}

export function resolveToolsDir(): string {
  if (!app.isPackaged) {
    return path.join(app.getAppPath(), 'resources', 'tools')
  }
  // resources/** is included in `files` and unpacked from asar (electron-builder.yml)
  const unpacked = path.join(process.resourcesPath, 'app.asar.unpacked', 'resources', 'tools')
  if (existsSync(unpacked)) {
    return unpacked
  }
  return path.join(process.resourcesPath, 'resources', 'tools')
}

/**
 * Guest preload for workbench tools. Built next to the other preload entries
 * (`out/preload/[name].js`); absent before the first build, in which case tools
 * simply fall back to `location.hash` and have no `window.sbBridge`.
 *
 * Also used by `MainWindowService` to pin `webPreferences.preload` in
 * `will-attach-webview`: the renderer's `preload` attribute alone is not enough,
 * that handler used to strip it, leaving every tool without `window.sbBridge`.
 */
export function resolveBridgePreload(): string | undefined {
  const file = path.join(app.getAppPath(), 'out', 'preload', 'workbenchBridge.js')
  return existsSync(file) ? file : undefined
}

function resolveToolFile(toolId: string): { file: string; title?: string } {
  const toolsDir = resolveToolsDir()
  const manifestPath = path.join(toolsDir, 'manifest.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as WorkbenchManifestEntry[]
  const entry = manifest.find((item) => item.id === toolId)
  if (!entry) {
    throw new Error(`Unknown workbench tool: ${toolId}`)
  }
  return { file: path.join(toolsDir, path.basename(entry.file)), title: entry.title }
}

/* ===================== 方案案例库（补九 P1） ===================== */
/** userData/sb_case_store/case-store.json */
function caseStorePath(): string {
  return path.join(app.getPath('userData'), 'sb_case_store', 'case-store.json')
}

function readCaseStore(): { v: number; updatedAt: number; cases: any[] } {
  const file = caseStorePath()
  if (!existsSync(file)) return { v: 1, updatedAt: 0, cases: [] }
  try {
    const obj = JSON.parse(readFileSync(file, 'utf8'))
    if (!obj || !Array.isArray(obj.cases)) return { v: 1, updatedAt: 0, cases: [] }
    return obj
  } catch (error) {
    logger.error('caseStore read failed, falling back to empty', { error })
    return { v: 1, updatedAt: 0, cases: [] }
  }
}

function writeCaseStore(obj: { v: number; updatedAt: number; cases: any[] }): void {
  const file = caseStorePath()
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(obj), 'utf8')
}

/** 铁律 14 兼容：递归剥离价格/配方/供货等敏感字段，只保留选品/流程/话术/问题描述。 */
const SENSITIVE_KEYS = new Set([
  'pricesupply',
  'priceretail',
  'price',
  'incis',
  'incilist',
  'supplier',
  'cost',
  'wholesaleprice',
  'purchaseprice'
])
function sanitize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitize)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEYS.has(k.toLowerCase())) continue
      out[k] = sanitize(v)
    }
    return out
  }
  return value
}

function now(): number {
  return Date.now()
}

function genId(): string {
  return 'case-' + now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
}

export const workbenchHandlers: IpcHandlersFor<typeof workbenchRequestSchemas> = {
  'workbench.open_tool': async ({ toolId }) => {
    const { file, title } = resolveToolFile(toolId)
    const url = pathToFileURL(file).href
    const bridgePreload = resolveBridgePreload()
    logger.info('Resolved workbench tool for embedding', { toolId, url, bridgePreload })
    return { url, title, bridgePreload }
  },
  'workbench.ask_ai': async ({ formulaContext, ask }) =>
    exposeAiError('workbench.ask_ai', async () => {
      const modelId = (application.get('PreferenceService').get('chat.default_model_id') ??
        null) as UniqueModelId | null
      if (!modelId) {
        throw new Error('未配置默认对话模型：请先在设置中选择默认模型')
      }

      const system = FORMULA_AI_SYSTEM_PROMPT
      const prompt = buildFormulaAiPrompt(formulaContext, ask)

      // 铁律 14 自证：这里打印的就是真正发给服务商的 system + prompt 全文。
      logger.info('workbench.ask_ai request body (铁律14 自证)', { modelId, system, prompt })

      const controller = new AbortController()
      let timedOut = false
      const timeoutMs = AI_TIMEOUT_MS
      const timer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, timeoutMs)
      const startedAt = Date.now()
      try {
        const { text } = await application.get('AiService').generateText({
          uniqueModelId: modelId,
          system,
          prompt,
          conversation: { id: `one-shot:${randomUUID()}` },
          requestOptions: { signal: controller.signal, maxRetries: 0 }
        })
        logger.info('workbench.ask_ai completed', {
          modelId,
          durationMs: Date.now() - startedAt,
          chars: text.length
        })
        return { text }
      } catch (error) {
        const message = timedOut
          ? `AI 生成超时（${Math.round(timeoutMs / 1000)} 秒）：模型未在限定时间内返回，请检查默认模型与网络`
          : error instanceof Error
            ? error.message
            : String(error)
        logger.error('workbench.ask_ai failed', {
          modelId,
          durationMs: Date.now() - startedAt,
          timedOut,
          message
        })
        throw new Error(message)
      } finally {
        clearTimeout(timer)
      }
    }),
  'workbench.ask_scheme_ai': async ({ schemeContext, ask }) =>
    exposeAiError('workbench.ask_scheme_ai', async () => {
      const modelId = (application.get('PreferenceService').get('chat.default_model_id') ??
        null) as UniqueModelId | null
      if (!modelId) {
        throw new Error('未配置默认对话模型：请先在设置中选择默认模型')
      }

      const system = SCHEME_AI_SYSTEM_PROMPT
      const prompt = buildSchemeAiPrompt(schemeContext, ask)

      // 铁律 14 自证：这里打印的就是真正发给服务商的 system + prompt 全文。
      logger.info('workbench.ask_scheme_ai request body (铁律14 自证)', { modelId, system, prompt })

      const controller = new AbortController()
      let timedOut = false
      const timeoutMs = AI_TIMEOUT_MS
      const timer = setTimeout(() => {
        timedOut = true
        controller.abort()
      }, timeoutMs)
      const startedAt = Date.now()
      try {
        const { text } = await application.get('AiService').generateText({
          uniqueModelId: modelId,
          system,
          prompt,
          conversation: { id: `one-shot:${randomUUID()}` },
          requestOptions: { signal: controller.signal, maxRetries: 0 }
        })
        logger.info('workbench.ask_scheme_ai completed', {
          modelId,
          durationMs: Date.now() - startedAt,
          chars: text.length
        })
        return { text }
      } catch (error) {
        const message = timedOut
          ? `AI 生成超时（${Math.round(timeoutMs / 1000)} 秒）：模型未在限定时间内返回，请检查默认模型与网络`
          : error instanceof Error
            ? error.message
            : String(error)
        logger.error('workbench.ask_scheme_ai failed', {
          modelId,
          durationMs: Date.now() - startedAt,
          timedOut,
          message
        })
        throw new Error(message)
      } finally {
        clearTimeout(timer)
      }
    }),
  'workbench.save_pdf': async ({ dataBase64, defaultName }) => {
    const buf = Buffer.from(dataBase64, 'base64')
    const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const result = await dialog.showSaveDialog(win, {
      title: '导出 PDF',
      defaultPath: defaultName,
      filters: [{ name: 'PDF 文件', extensions: ['pdf'] }]
    })
    if (result.canceled || !result.filePath) return { savedPath: '' }
    writeFileSync(result.filePath, buf)
    logger.info('workbench.save_pdf wrote file', { path: result.filePath, bytes: buf.length })
    return { savedPath: result.filePath }
  },
  /* ---------- 方案案例库（userData JSON，补九 P1） ---------- */
  'workbench.case_store_init': async ({ legacyRaw }) => {
    const file = caseStorePath()
    if (existsSync(file)) {
      const obj = readCaseStore()
      return { migrated: false, count: obj.cases.length }
    }
    let legacy: { v?: number; cases?: any[] } | null = null
    if (legacyRaw) {
      try {
        legacy = JSON.parse(legacyRaw)
      } catch (error) {
        logger.error('caseStore init legacy parse failed', { error })
      }
    }
    if (legacy && Array.isArray(legacy.cases) && legacy.cases.length > 0) {
      const obj = {
        v: 1,
        updatedAt: now(),
        cases: legacy.cases.map((c) => sanitize(c)) as any[]
      }
      writeCaseStore(obj)
      logger.info('caseStore migrated from localStorage', { count: obj.cases.length })
      return { migrated: true, count: obj.cases.length }
    }
    /* 无旧数据：建空库，避免后续每次都走迁移分支 */
    writeCaseStore({ v: 1, updatedAt: now(), cases: [] })
    return { migrated: false, count: 0 }
  },
  'workbench.case_store_list': async () => {
    const obj = readCaseStore()
    return { v: obj.v, updatedAt: obj.updatedAt, cases: obj.cases }
  },
  'workbench.case_store_save': async ({ data }) => {
    const obj = readCaseStore()
    const input = sanitize(data) as Record<string, any>
    let c: any
    if (input.id) {
      c = obj.cases.find((x) => x.id === input.id)
    }
    if (!c) {
      c = { id: input.id || genId(), createdAt: now() }
      obj.cases.push(c)
    }
    c.concern = input.concern || ''
    c.budget = input.budget || ''
    c.category = input.category || ''
    c.faId = input.faId || ''
    c.effectCodes = Array.isArray(input.effectCodes) ? input.effectCodes.slice() : []
    c.core = Array.isArray(input.core) ? input.core.slice() : []
    c.pair = Array.isArray(input.pair) ? input.pair.slice() : []
    c.flow = input.flow ? input.flow : { am: [], pm: [], boost: '' }
    c.script = Array.isArray(input.script) ? input.script.slice() : []
    c.edited = input.edited || {}
    if (typeof input.title === 'string') c.title = input.title
    c.updatedAt = now()
    obj.updatedAt = now()
    writeCaseStore(obj)
    return { saved: c }
  },
  'workbench.case_store_remove': async ({ id }) => {
    const obj = readCaseStore()
    const before = obj.cases.length
    obj.cases = obj.cases.filter((c) => c.id !== id)
    if (obj.cases.length !== before) {
      obj.updatedAt = now()
      writeCaseStore(obj)
      return { removed: true }
    }
    return { removed: false }
  },
  'workbench.case_store_clear': async () => {
    writeCaseStore({ v: 1, updatedAt: now(), cases: [] })
    return { cleared: true }
  },
  'workbench.case_store_export': async () => {
    const obj = readCaseStore()
    const json = JSON.stringify(obj, null, 2)
    const win = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    const result = await dialog.showSaveDialog(win, {
      title: '导出案例库备份',
      defaultPath: `case-store-backup-${stamp}.json`,
      filters: [{ name: 'JSON 文件', extensions: ['json'] }]
    })
    if (result.canceled || !result.filePath) return { savedPath: '' }
    writeFileSync(result.filePath, json, 'utf8')
    logger.info('caseStore export wrote file', { path: result.filePath, bytes: json.length })
    return { savedPath: result.filePath }
  }
}
