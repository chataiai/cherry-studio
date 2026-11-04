import { eq } from 'drizzle-orm'

import { ENDPOINT_TYPE } from '@cherrystudio/provider-registry'
import type { InsertUserProviderRow } from '@data/db/schemas/userProvider'
import { userProviderTable } from '@data/db/schemas/userProvider'
import { providerService } from '@data/services/ProviderService'
import { loggerService } from '@logger'
import { DEEPSEEK_API_BASE_URL, DEEPSEEK_PROVIDER_ID, DEEPSEEK_PROVIDER_NAME } from '@shared/data/presets/deepseek'

import type { DbType, ISeeder } from '../../types'
import { hashObject } from '../hashObject'

const logger = loggerService.withContext('DeepseekProviderSeeder')

type TxLike = Pick<DbType, 'select' | 'insert' | 'update'>
type ManagedProviderRow = Omit<InsertUserProviderRow, 'orderKey'>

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

/** Upsert the managed DeepSeek provider row and refresh its display name on existing rows. */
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
}

export class DeepseekProviderSeeder implements ISeeder {
  readonly name = 'deepseekProvider'
  readonly description = 'Ensure the managed DeepSeek provider row (API key filled by user via settings)'
  readonly version: string

  constructor() {
    this.version = hashObject({
      provider: createDeepseekProviderRow()
    })
  }

  run(db: DbType): void {
    db.transaction((tx) => ensureDeepseekProviderTx(tx))
  }
}
