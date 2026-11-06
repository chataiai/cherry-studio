import { DEFAULT_ASSISTANT_SETTINGS } from '@shared/data/types/assistant'

import { DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID } from './deepseek'

export const DEFAULT_ASSISTANT_NAME = 'SkinBuddy Assistant' as const
export const DEFAULT_ASSISTANT_EMOJI = '' as const
export const DEFAULT_ASSISTANT_PROMPT =
  '你是 SkinBuddy 的内置助手。用简洁、专业的语言回答问题：解答 SkinBuddy 产品功能与使用问题，也可协助日常问答、资料整理与文案润色。涉及不确定的产品细节时，引导用户前往工作台使用对应工具。' as const

export function getDefaultAssistantNameForLocale(locale?: string | null): string {
  return locale?.toLowerCase().startsWith('zh') ? 'SkinBuddy 助手' : DEFAULT_ASSISTANT_NAME
}

export const DEFAULT_ASSISTANT_SEED = {
  name: DEFAULT_ASSISTANT_NAME,
  emoji: DEFAULT_ASSISTANT_EMOJI,
  prompt: DEFAULT_ASSISTANT_PROMPT,
  description: '',
  modelId: DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID,
  settings: DEFAULT_ASSISTANT_SETTINGS
} as const
