/** DeepSeek provider preset constants used across preset definitions and seeders. */

export const DEEPSEEK_PROVIDER_ID = 'deepseek' as const
export const DEEPSEEK_PROVIDER_NAME = '深度求索' as const

/** DeepSeek API base URL per provider-registry definition. */
export const DEEPSEEK_API_BASE_URL = 'https://api.deepseek.com' as const

/** Recommended default DeepSeek model (balanced capability + cost). */
export const DEEPSEEK_DEFAULT_MODEL_ID = 'deepseek-chat' as const
export const DEEPSEEK_DEFAULT_MODEL_NAME = 'DeepSeek Chat' as const
export const DEEPSEEK_DEFAULT_MODEL_GROUP = 'DeepSeek' as const

export const DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID = `${DEEPSEEK_PROVIDER_ID}::${DEEPSEEK_DEFAULT_MODEL_ID}` as const
