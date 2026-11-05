export interface WorkbenchTool {
  id: string
  file: string
  title: string
  group: '研发组' | '经营组'
  desc: string
}

// 与 resources/tools/manifest.json 保持一致（构建期内嵌，避免运行时读取文件）
export const WORKBENCH_TOOLS: WorkbenchTool[] = [
  {
    id: 'formula-workbench',
    file: 'formula-workbench.html',
    title: '配方研发工作台',
    group: '研发组',
    desc: '配方录入、成本与配比核算、HLB 计算、合规快检、全成分标注排序'
  },
  {
    id: 'ingredient-database',
    file: 'ingredient-database.html',
    title: '原料数据库',
    group: '研发组',
    desc: '原料台账、内置原料字典、限值管理、供应商与 COA 有效期提醒'
  },
  {
    id: 'form-transformer',
    file: 'form-transformer.html',
    title: '剂型变型引擎',
    group: '研发组',
    desc: '功效与防腐体系等量保留，骨架自动替换、比例重算至 100%'
  },
  {
    id: 'competitor-deconstructor',
    file: 'competitor-deconstructor.html',
    title: '竞品配方拆解',
    group: '研发组',
    desc: '竞品全成分表逆向拆解，匹配内置原料库并导出分析报告'
  },
  {
    id: 'compliance-checker',
    file: 'compliance-checker.html',
    title: '合规文案审核',
    group: '经营组',
    desc: '依据化妆品监管条例与广告法审核宣传文案合规风险'
  },
  {
    id: 'efficacy-dashboard',
    file: 'efficacy-dashboard.html',
    title: '功效评价看板',
    group: '经营组',
    desc: '功效评价数据配对统计分析，生成可视化功效报告'
  },
  {
    id: 'lead-crm',
    file: 'lead-crm.html',
    title: '私域线索运营',
    group: '经营组',
    desc: '线索看板、话术库、内容日历与数据复盘的私域运营台'
  },
  {
    id: 'product-lifecycle',
    file: 'product-lifecycle.html',
    title: '产品生命周期',
    group: '经营组',
    desc: '产品全周期阶段看板，联动配方工作台缓存与导入导出'
  },
  {
    id: 'customer-archive',
    file: 'customer-archive.html',
    title: '客户档案',
    group: '经营组',
    desc: '客户肌肤档案管理，肤质记录、跟进与档案导入导出'
  }
]
