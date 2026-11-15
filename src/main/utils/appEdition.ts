import { readFileSync } from 'node:fs'

import { app } from 'electron'

import { application } from '@application'
import type { AppEdition } from '@shared/types/appEdition'

/**
 * Windows groups taskbar buttons, notifications and Jump Lists by AppUserModelID,
 * so the runtime id MUST equal the AUMID electron-builder stamps on the Start
 * Menu shortcut. The China edition previously reused Cherry Studio's upstream
 * identity, which made Windows fold SkinBuddy windows into the installed Cherry
 * Studio entry and show the cherry icon.
 */
const APPLICATION_IDS = {
  global: 'com.chirileane.skinbuddy',
  cn: 'com.chirileane.skinbuddy'
} as const satisfies Record<AppEdition, string>

function parseAppEdition(value: unknown): AppEdition {
  if (value === undefined || value === 'global') {
    return 'global'
  }
  if (value === 'cn') {
    return 'cn'
  }
  throw new Error(`Unsupported application edition: ${String(value)}`)
}

function resolveAppEdition(): AppEdition {
  const developmentEdition = process.env.CHERRY_EDITION?.trim().toLowerCase()
  if (!app.isPackaged && developmentEdition) {
    return parseAppEdition(developmentEdition)
  }

  const packageMetadata = JSON.parse(readFileSync(application.getPath('app.root', 'package.json'), 'utf8')) as {
    cherryEdition?: unknown
  }

  return parseAppEdition(packageMetadata.cherryEdition)
}

let cachedAppEdition: AppEdition | undefined

export function getAppEdition(): AppEdition {
  cachedAppEdition ??= resolveAppEdition()
  return cachedAppEdition
}

export function getApplicationId(): string {
  return APPLICATION_IDS[getAppEdition()]
}
