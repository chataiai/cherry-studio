import { eq } from 'drizzle-orm'

import { ENDPOINT_TYPE } from '@cherrystudio/provider-registry'
import type { InsertUserModelRow } from '@data/db/schemas/userModel'
import { userModelTable } from '@data/db/schemas/userModel'
import type { InsertUserProviderRow } from '@data/db/schemas/userProvider'
import { userProviderTable } from '@data/db/schemas/userProvider'
import { providerService } from '@data/services/ProviderService'
import { insertManyWithOrderKey } from '@data/services/utils/orderKey'
import { loggerService } from '@logger'
import {
  DEEPSEEK_API_BASE_URL,
  DEEPSEEK_DEFAULT_MODEL_GROUP,
  DEEPSEEK_DEFAULT_MODEL_ID,
  DEEPSEEK_DEFAULT_MODEL_NAME,
  DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID,
  DEEPSEEK_PROVIDER_ID,
  DEEPSEEK_PROVIDER_NAME
} from '@shared/data/presets/deepseek'
import type { ModelCapability } from '@shared/data/types/model'

import type { DbType, ISeeder } from '../../types'
import { hashObject } from '../hashObject'

const logger = loggerService.withContext('DeepseekProviderSeeder')

type TxLike = Pick<DbType, 'select' | 'insert' | 'update'>
type ManagedProviderRow = Omit<InsertUserProviderRow, 'orderKey'>
type DeepseekDefaultModelRow = Omit<InsertUserModelRow, 'orderKey'>

function createDeepseekProviderRow(): ManagedProviderRow {
  return {
    providerId: DEEPSEEK_PROVIDER_ID,
    presetProviderId: DEEPSEEK_PROVIDER_ID,
    name: DEEPSEEK_PROVIDER_NAME,
    endpointConfigs: {
      [ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS]: {
        baseUrl: DEEPSEEK_API_BASE_URL
      }
    },
    defaultChatEndpoint: ENDPOINT_TYPE.OPENAI_CHAT_COMPLETIONS,
    authConfig: null,
    providerSettings: null,
    isEnabled: true
  }
}

function createDeepseekDefaultModelRow(): DeepseekDefaultModelRow {
  return {
    id: DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID,
    providerId: DEEPSEEK_PROVIDER_ID,
    modelId: DEEPSEEK_DEFAULT_MODEL_ID,
    presetModelId: null,
    name: DEEPSEEK_DEFAULT_MODEL_NAME,
    description: null,
    group: DEEPSEEK_DEFAULT_MODEL_GROUP,
    capabilities: ['function-call', 'structured-output'] as ModelCapability[],
    inputModalities: ['text'],
    outputModalities: ['text'],
    endpointTypes: null,
    contextWindow: 163840,
    maxInputTokens: null,
    maxOutputTokens: null,
    supportsStreaming: true,
    reasoning: null,
    parameters: null,
    pricing: null,
    isEnabled: true,
    isHidden: false,
    isDeprecated: false,
    notes: null
  }
}

/** Upsert the managed DeepSeek provider row and default model, refreshing the display name on existing rows. */
export function ensureDeepseekProviderTx(tx: TxLike): void {
  const insertedCount = providerService.batchUpsertTx(tx, [createDeepseekProviderRow()])
  if (insertedCount > 0) {
    logger.warn('Self-healed missing DeepSeek provider', { providerId: DEEPSEEK_PROVIDER_ID })
  } else {
    tx.update(userProviderTable)
      .set({ name: DEEPSEEK_PROVIDER_NAME })
      .where(eq(userProviderTable.providerId, DEEPSEEK_PROVIDER_ID))
      .run()
  }

  const [existingModel] = tx
    .select({ id: userModelTable.id })
    .from(userModelTable)
    .where(eq(userModelTable.id, DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID))
    .limit(1)
    .all()

  if (existingModel) return

  logger.warn('Self-healed missing DeepSeek default model', { modelId: DEEPSEEK_DEFAULT_UNIQUE_MODEL_ID })
  insertManyWithOrderKey(tx, userModelTable, [createDeepseekDefaultModelRow()], {
    pkColumn: userModelTable.id,
    scope: eq(userModelTable.providerId, DEEPSEEK_PROVIDER_ID)
  })
}

export class DeepseekProviderSeeder implements ISeeder {
  readonly name = 'deepseekProvider'
  readonly description =
    'Ensure the managed DeepSeek provider row and default model (API key filled by user via settings)'
  readonly version: string

  constructor() {
    this.version = hashObject({
      provider: createDeepseekProviderRow(),
      model: createDeepseekDefaultModelRow()
    })
  }

  run(db: DbType): void {
    db.transaction((tx) => ensureDeepseekProviderTx(tx))
  }
}
