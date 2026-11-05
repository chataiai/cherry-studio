import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'

import { app, BrowserWindow } from 'electron'

import { loggerService } from '@logger'
import type { workbenchRequestSchemas } from '@shared/ipc/schemas/workbench'
import type { IpcHandlersFor } from '@shared/ipc/types'

const logger = loggerService.withContext('WorkbenchIpc')

interface WorkbenchManifestEntry {
  id: string
  file: string
  title?: string
}

function resolveToolsDir(): string {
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
    const win = new BrowserWindow({
      width: 1440,
      height: 900,
      autoHideMenuBar: true,
      title
    })
    logger.info('Opening workbench tool', { toolId, file })
    await win.loadFile(file)
  }
}
