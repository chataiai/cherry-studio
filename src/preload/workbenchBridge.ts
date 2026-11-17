import { contextBridge, ipcRenderer } from 'electron'

/**
 * 工作台工具（`resources/tools/*.html`）的 guest preload。
 *
 * 只做两件事：
 *  1. 把工具侧的调用转成 `sendToHost`，交给宿主 `WorkbenchPage` 分发；
 *  2. 按 requestId 把宿主的应答回灌给调用方。
 *
 * 刻意与 `webview.ts`（全站 webview 共用）分开，避免影响注释桥与 miniApp 桥。
 */

const REQUEST_CHANNEL = 'sb:bridge:request'
const RESPONSE_CHANNEL = 'sb:bridge:response'
const DEFAULT_TIMEOUT_MS = 15_000
/** AI 生成（尤其推理模型）常远超 10 秒，必须按方法给足超时，否则真包必然误报超时。 */
const METHOD_TIMEOUT_MS: Record<string, number> = {
  askAI: 180_000
}

interface BridgeResponse {
  id?: string
  ok?: boolean
  data?: unknown
  error?: string
}

interface PendingCall {
  resolve: (value: unknown) => void
  reject: (error: Error) => void
  timer: ReturnType<typeof setTimeout>
}

const pending = new Map<string, PendingCall>()
let sequence = 0

ipcRenderer.on(RESPONSE_CHANNEL, (_event, payload: BridgeResponse) => {
  const id = payload?.id
  if (!id) return
  const entry = pending.get(id)
  if (!entry) return
  clearTimeout(entry.timer)
  pending.delete(id)
  if (payload.ok) entry.resolve(payload.data)
  else entry.reject(new Error(payload.error || '工作台桥接调用失败'))
})

function invoke(method: string, args?: unknown): Promise<unknown> {
  const id = `sb-${Date.now()}-${++sequence}`
  const timeoutMs = METHOD_TIMEOUT_MS[method] ?? DEFAULT_TIMEOUT_MS
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id)
      const seconds = Math.round(timeoutMs / 1000)
      console.error('[WorkbenchBridge] timeout', { method, seconds })
      reject(
        new Error(
          method === 'askAI'
            ? `桥接调用超时（${seconds} 秒）：模型长时间未返回，请检查默认模型配置与网络后重试`
            : `桥接调用超时（${seconds} 秒，${method}）：请确认工具运行在 SkinBuddy 工作台内`
        )
      )
    }, timeoutMs)
    pending.set(id, { resolve, reject, timer })
    ipcRenderer.sendToHost(REQUEST_CHANNEL, { id, method, args })
  })
}

const bridge = {
  /** 让宿主打开另一个工作台工具，并把数据经 URL hash 传过去。 */
  openTool: (toolId: string, data?: unknown): Promise<void> =>
    invoke('openTool', { toolId, data }).then(() => undefined),
  /** 走主进程的默认模型通道；载荷只允许含角色/标签/档位。 */
  askAI: (args: { ask: string; formulaContext?: unknown }): Promise<{ text: string }> =>
    invoke('askAI', args).then((data) => data as { text: string }),
  /** 方案引擎话术润色；载荷只允许 concern / effectCodes / bands（铁律 14）。 */
  askSchemeAI: (args: { ask: string; schemeContext: unknown }): Promise<{ text: string }> =>
    invoke('askSchemeAI', args).then((data) => data as { text: string }),
  /** 经宿主 webview.printToPDF 直接导出 PDF，并弹出保存对话框。 */
  printToPdf: (args: { filename?: string } = {}): Promise<{ savedPath?: string }> =>
    invoke('printToPdf', args).then((data) => (data as { savedPath?: string }) || {}),
  /** 方案案例库（补九 P1）：主进程 userData JSON，含一次性 localStorage 迁移。 */
  caseStore: {
    init: (legacyRaw: string | null): Promise<{ migrated: boolean; count: number }> =>
      invoke('caseStoreInit', { legacyRaw }).then((data) => data as { migrated: boolean; count: number }),
    list: (): Promise<{ v: number; updatedAt: number; cases: unknown[] }> =>
      invoke('caseStoreList').then((data) => data as { v: number; updatedAt: number; cases: unknown[] }),
    save: (data: Record<string, unknown>): Promise<{ saved: unknown }> =>
      invoke('caseStoreSave', { data }).then((data) => data as { saved: unknown }),
    remove: (id: string): Promise<{ removed: boolean }> =>
      invoke('caseStoreRemove', { id }).then((data) => data as { removed: boolean }),
    clear: (): Promise<{ cleared: boolean }> => invoke('caseStoreClear').then((data) => data as { cleared: boolean }),
    export: (): Promise<{ savedPath: string }> =>
      invoke('caseStoreExport').then((data) => (data as { savedPath: string }) || { savedPath: '' })
  }
}

if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('sbBridge', bridge)
  } catch (error) {
    console.error('[WorkbenchBridge] Failed to expose bridge:', error as Error)
  }
} else {
  // 非隔离模式（仅调试用）直接挂全局
  ;(window as unknown as Record<string, unknown>).sbBridge = bridge
}

console.log('[WorkbenchBridge] exposed keys:', Object.keys(bridge))
