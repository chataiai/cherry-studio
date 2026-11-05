import * as z from 'zod'

import { defineRoute } from '../define'

/**
 * SkinBuddy workbench tools — opens a bundled local HTML tool
 * (resources/tools/*.html) in its own BrowserWindow.
 */
export const workbenchRequestSchemas = {
  'workbench.open_tool': defineRoute({
    input: z.object({ toolId: z.string().min(1).max(64) }),
    output: z.void()
  })
}
