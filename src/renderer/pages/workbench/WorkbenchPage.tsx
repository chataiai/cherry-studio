import type { WebviewTag } from 'electron'
import * as Icons from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'

import { loggerService } from '@logger'
import { getWebviewPartition, WebviewSecurityProfile } from '@shared/utils/webviewSecurity'

import { WORKBENCH_TOOLS, type WorkbenchTool } from './manifest'

const logger = loggerService.withContext('WorkbenchPage')

const GROUPS: WorkbenchTool['group'][] = ['研发组', '经营组']
const WORKBENCH_PARTITION = getWebviewPartition(WebviewSecurityProfile.WorkbenchTool)

/** Guest → host request channel, mirrors `src/preload/workbenchBridge.ts`. */
const BRIDGE_REQUEST_CHANNEL = 'sb:bridge:request'
/** Host → guest response channel. */
const BRIDGE_RESPONSE_CHANNEL = 'sb:bridge:response'

interface BridgeRequest {
  id?: string
  method?: string
  args?: unknown
}

function renderToolIcon(iconId: string | undefined, size = 18) {
  switch (iconId) {
    case 'FlaskConical':
      return <Icons.FlaskConical size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'Database':
      return <Icons.Database size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'ArrowLeftRight':
      return <Icons.ArrowLeftRight size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'ClipboardList':
      return <Icons.ClipboardList size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'ShieldCheck':
      return <Icons.ShieldCheck size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'SearchCheck':
      return <Icons.SearchCheck size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'FileCheck':
      return <Icons.FileCheck size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'BarChart3':
      return <Icons.BarChart3 size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'Users':
      return <Icons.Users size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'RefreshCcw':
      return <Icons.RefreshCcw size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'FolderArchive':
      return <Icons.FolderArchive size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    case 'Sparkles':
      return <Icons.Sparkles size={size} strokeWidth={1.8} className="text-[var(--brand)]" />
    default:
      return null
  }
}

function ToolCard({ tool, onOpen }: { tool: WorkbenchTool; onOpen: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onOpen(tool.id)}
      className="flex flex-col gap-2.5 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-left transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 translate-y-[2px] leading-none">{renderToolIcon(tool.iconId)}</span>
          <span className="truncate font-medium text-[15px] text-[var(--color-text-1)]">{tool.title}</span>
        </div>
        <span className="shrink-0 rounded-full bg-[var(--color-background-soft)] px-2 py-0.5 text-[11px] text-[var(--color-text-3)]">
          {tool.group}
        </span>
      </div>
      <p className="m-0 text-[13px] leading-relaxed text-[var(--color-text-2)]">{tool.desc}</p>
    </button>
  )
}

interface ActiveTool {
  id: string
  title: string
  url: string
  bridgePreload?: string
}

function withHashData(url: string, data: unknown): string {
  if (data === undefined) return url
  const encoded = encodeURIComponent(JSON.stringify(data))
  return `${url}#sb=${encoded}`
}

export default function WorkbenchPage() {
  const { t } = useTranslation()
  const [active, setActive] = useState<ActiveTool | null>(null)
  const webviewRef = useRef<WebviewTag | null>(null)

  const prepareTool = useCallback(async (toolId: string, data?: unknown): Promise<ActiveTool> => {
    const tool = WORKBENCH_TOOLS.find((item) => item.id === toolId)
    const result = await window.api.workbench.open(toolId)
    if (!result?.url) throw new Error('Workbench tool URL missing')
    return {
      id: toolId,
      title: result.title ?? tool?.title ?? toolId,
      url: withHashData(result.url, data),
      bridgePreload: result.bridgePreload
    }
  }, [])

  const handleOpen = useCallback(
    (toolId: string) => {
      void prepareTool(toolId)
        .then(setActive)
        .catch((error) => logger.error('Failed to open workbench tool', { toolId, error }))
    },
    [prepareTool]
  )

  // Electron's <webview> only starts loading from the `src` ATTRIBUTE (and only reads
  // `preload` at attach time), so both must be set imperatively and `preload` first.
  // The ipc-message listener has to be attached before the guest boots, otherwise the
  // tool's first bridge call is lost.
  useEffect(() => {
    const webview = webviewRef.current
    if (!active || !webview) return

    const respond = (id: string, payload: { ok: boolean; data?: unknown; error?: string }) => {
      try {
        webview.send(BRIDGE_RESPONSE_CHANNEL, { id, ...payload })
      } catch (error) {
        logger.error('Failed to send workbench bridge response', { requestId: id, error })
      }
    }

    const onIpcMessage = (event: Event) => {
      const message = event as Event & { channel?: string; args?: unknown[] }
      if (message.channel !== BRIDGE_REQUEST_CHANNEL) return

      const request = message.args?.[0] as BridgeRequest | undefined
      const id = request?.id
      if (!id) return

      if (request?.method === 'openTool') {
        const args = request.args as { toolId?: string; data?: unknown } | undefined
        if (!args?.toolId) {
          respond(id, { ok: false, error: '缺少 toolId' })
          return
        }
        void prepareTool(args.toolId, args.data)
          .then((tool) => {
            respond(id, { ok: true })
            setActive(tool)
          })
          .catch((error: unknown) => {
            logger.error('Failed to open workbench tool', { toolId: args.toolId, error })
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          })
        return
      }

      if (request?.method === 'askAI') {
        const args = request.args as { ask?: string; formulaContext?: unknown } | undefined
        if (!args?.ask) {
          respond(id, { ok: false, error: '缺少需求描述' })
          return
        }
        const startedAt = Date.now()
        logger.info('Workbench bridge askAI started', { requestId: id, askLength: args.ask.length })
        void window.api.workbench
          .askAI({ ask: args.ask, formulaContext: args.formulaContext })
          .then((data) => {
            logger.info('Workbench bridge askAI completed', {
              requestId: id,
              durationMs: Date.now() - startedAt,
              chars: data?.text?.length ?? 0
            })
            respond(id, { ok: true, data })
          })
          .catch((error: unknown) => {
            logger.error('Workbench bridge askAI failed', {
              requestId: id,
              durationMs: Date.now() - startedAt,
              error
            })
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          })
        return
      }

      if (request?.method === 'askSchemeAI') {
        const args = request.args as { ask?: string; schemeContext?: unknown } | undefined
        if (!args?.ask) {
          respond(id, { ok: false, error: '缺少润色需求' })
          return
        }
        const startedAt = Date.now()
        logger.info('Workbench bridge askSchemeAI started', { requestId: id, askLength: args.ask.length })
        void window.api.workbench
          .askSchemeAI({ ask: args.ask, schemeContext: args.schemeContext })
          .then((data) => {
            logger.info('Workbench bridge askSchemeAI completed', {
              requestId: id,
              durationMs: Date.now() - startedAt,
              chars: data?.text?.length ?? 0
            })
            respond(id, { ok: true, data })
          })
          .catch((error: unknown) => {
            logger.error('Workbench bridge askSchemeAI failed', {
              requestId: id,
              durationMs: Date.now() - startedAt,
              error
            })
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          })
        return
      }

      if (request?.method === 'printToPdf') {
        const args = request.args as { filename?: string } | undefined
        void (
          webview as unknown as {
            printToPDF: (opts: {
              printBackground: boolean
              pageSize: string
              marginsType: number
            }) => Promise<Uint8Array>
          }
        )
          .printToPDF({
            printBackground: true,
            pageSize: 'A4',
            marginsType: 0
          })
          .then((buf) => {
            let binary = ''
            for (let offset = 0; offset < buf.length; offset += 0x8000) {
              binary += String.fromCharCode(...buf.subarray(offset, offset + 0x8000))
            }
            return window.api.workbench.savePdf({
              dataBase64: btoa(binary),
              defaultName: args?.filename || 'sample-order.pdf'
            })
          })
          .then((data: { savedPath: string }) => respond(id, { ok: true, data }))
          .catch((error: unknown) => {
            logger.error('Workbench bridge printToPdf failed', { requestId: id, error })
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          })
        return
      }

      if (request?.method === 'caseStoreInit') {
        const args = request.args as { legacyRaw: string | null } | undefined
        void window.api
          .caseStoreInit({ legacyRaw: args?.legacyRaw ?? null })
          .then((data) => respond(id, { ok: true, data }))
          .catch((error: unknown) =>
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          )
        return
      }
      if (request?.method === 'caseStoreList') {
        void window.api
          .caseStoreList()
          .then((data) => respond(id, { ok: true, data }))
          .catch((error: unknown) =>
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          )
        return
      }
      if (request?.method === 'caseStoreSave') {
        const args = request.args as { data?: Record<string, unknown> } | undefined
        void window.api
          .caseStoreSave({ data: args?.data ?? {} })
          .then((data) => respond(id, { ok: true, data }))
          .catch((error: unknown) =>
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          )
        return
      }
      if (request?.method === 'caseStoreRemove') {
        const args = request.args as { id?: string } | undefined
        void window.api
          .caseStoreRemove({ id: args?.id ?? '' })
          .then((data) => respond(id, { ok: true, data }))
          .catch((error: unknown) =>
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          )
        return
      }
      if (request?.method === 'caseStoreClear') {
        void window.api
          .caseStoreClear()
          .then((data) => respond(id, { ok: true, data }))
          .catch((error: unknown) =>
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          )
        return
      }
      if (request?.method === 'caseStoreExport') {
        void window.api
          .caseStoreExport()
          .then((data) => respond(id, { ok: true, data }))
          .catch((error: unknown) =>
            respond(id, { ok: false, error: error instanceof Error ? error.message : String(error) })
          )
        return
      }

      respond(id, { ok: false, error: `未知的桥方法：${String(request?.method)}` })
    }

    webview.addEventListener('ipc-message', onIpcMessage)
    if (active.bridgePreload) webview.setAttribute('preload', active.bridgePreload)
    else logger.warn('Workbench bridge preload missing', { toolId: active.id })
    if (webview.getAttribute('src') !== active.url) webview.setAttribute('src', active.url)

    return () => {
      webview.removeEventListener('ipc-message', onIpcMessage)
    }
  }, [active, prepareTool])

  if (active) {
    return (
      <div className="flex h-full w-full flex-col">
        <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-2.5">
          <button
            type="button"
            onClick={() => setActive(null)}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[13px] text-[var(--color-text-2)] transition-colors hover:bg-[var(--color-background-soft)] hover:text-[var(--color-text-1)]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true">
              <path
                d="M15 18l-6-6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            返回
          </button>
          <span className="truncate text-[14px] font-medium text-[var(--color-text-1)]">{active.title}</span>
        </div>
        <webview
          key={active.id}
          ref={webviewRef}
          partition={WORKBENCH_PARTITION}
          title={active.title}
          className="h-full w-full flex-1"
        />
      </div>
    )
  }

  return (
    <div className="h-full w-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 p-6">
        <h1 className="m-0 font-semibold text-[20px] text-[var(--color-text-1)]">{t('workbench.title')}</h1>
        {GROUPS.map((group) => (
          <section key={group} className="flex flex-col gap-3">
            <h2 className="m-0 font-medium text-[14px] text-[var(--color-text-2)]">{group}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {WORKBENCH_TOOLS.filter((tool) => tool.group === group).map((tool) => (
                <ToolCard key={tool.id} tool={tool} onOpen={handleOpen} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
