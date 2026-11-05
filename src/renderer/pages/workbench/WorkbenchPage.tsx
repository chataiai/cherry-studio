import { useTranslation } from 'react-i18next'

import { WORKBENCH_TOOLS, type WorkbenchTool } from './manifest'

const GROUPS: WorkbenchTool['group'][] = ['研发组', '经营组']

function ToolCard({ tool }: { tool: WorkbenchTool }) {
  return (
    <button
      type="button"
      onClick={() => window.api.workbench.open(tool.id)}
      className="flex flex-col gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-left transition-shadow hover:shadow-md">
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium text-[15px] text-[var(--color-text-1)]">{tool.title}</span>
        <span className="shrink-0 rounded-full bg-[var(--color-background-soft)] px-2 py-0.5 text-[11px] text-[var(--color-text-3)]">
          {tool.group}
        </span>
      </div>
      <p className="m-0 text-[13px] leading-relaxed text-[var(--color-text-2)]">{tool.desc}</p>
    </button>
  )
}

export default function WorkbenchPage() {
  const { t } = useTranslation()
  return (
    <div className="h-full w-full overflow-y-auto">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-6 p-6">
        <h1 className="m-0 font-semibold text-[20px] text-[var(--color-text-1)]">{t('workbench.title')}</h1>
        {GROUPS.map((group) => (
          <section key={group} className="flex flex-col gap-3">
            <h2 className="m-0 font-medium text-[14px] text-[var(--color-text-2)]">{group}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {WORKBENCH_TOOLS.filter((tool) => tool.group === group).map((tool) => (
                <ToolCard key={tool.id} tool={tool} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
