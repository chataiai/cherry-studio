/**
 * SkinBuddy Studio（美业伙伴）品牌色集中定义。
 *
 * 视觉方向：明亮蓝（定稿）。
 * 整体换色只需修改本文件 + 重新生成图标（node scripts/generate-brand-icons.js），
 * 并将 preferenceSchemas / classification.json 中 ui.theme_user.color_primary
 * 的默认值同步为 BRAND_COLORS.primary。
 * （品牌色待最终确认，当前为占位明亮蓝方案。）
 */

export const BRAND_COLORS = {
  /** 默认主题色/强调色（ui.theme_user.color_primary 的默认值） */
  primary: '#1677FF',
  /** 品牌深色端 */
  deep: '#0958D9',
  /** 品牌浅色端 */
  light: '#69B1FF',
  /** 图标图形前景色（当前图标使用 Electron 默认图标的浅白轨道线条） */
  foreground: '#FFFFFF'
} as const

/** 图标底色渐变（明亮蓝，对角线方向） */
export const BRAND_GRADIENT = {
  from: '#1677FF',
  to: '#4096FF'
} as const

/** 品牌名称 */
export const BRAND_NAME = 'SkinBuddy Studio'
export const BRAND_NAME_ZH = '美业伙伴'
