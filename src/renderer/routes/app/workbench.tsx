import { createFileRoute } from '@tanstack/react-router'

import WorkbenchPage from '@renderer/pages/workbench/WorkbenchPage'

export const Route = createFileRoute('/app/workbench')({
  component: WorkbenchPage
})
