import { randomUUID } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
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
  }
}
