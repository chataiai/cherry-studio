import { application } from '@application'
import { defineUtilityProcess } from '@main/core/utilityProcess/defineUtilityProcess'
import type {
  UtilityProcessContract,
  UtilityProcessDefinition,
  UtilityProcessMethod,
  UtilityProcessStreamMethod
} from '@main/core/utilityProcess/types'

import type { AsrSegment, AsrTranscribePayload } from '../capabilities/asr/protocol'
import type { EmbeddingCountTokensPayload, EmbeddingEmbedPayload } from '../capabilities/embedding/protocol'
import type { OcrLine, OcrRecognizePayload } from '../capabilities/ocr/protocol'
import type { SharedArtifactId } from '../catalog/types'
import { localModelStorageService } from '../installation/LocalModelStorageService'
import { resolveLocalInferenceProfile } from './inferenceAcceleration'
import type { InferenceInitData, LocalInferenceRuntimeProfile } from './protocol'

export type EmbeddingInferenceContract = {
  methods: {
    embed: UtilityProcessMethod<EmbeddingEmbedPayload, number[][]>
    countTokens: UtilityProcessMethod<EmbeddingCountTokensPayload, number[]>
  }
}

export type OcrInferenceContract = {
  methods: {
    recognize: UtilityProcessMethod<OcrRecognizePayload, { text: string; lines: OcrLine[][] }>
  }
}

export type AsrInferenceContract = {
  methods: {
    transcribe: UtilityProcessMethod<AsrTranscribePayload, { text: string; segments: AsrSegment[] }>
  }
  streams: {
    transcribe: UtilityProcessStreamMethod<
      { modelDir: string; sampleRate: number },
      { metadata: { startFrame: number }; payload: Uint8Array },
      {
        metadata:
          | { type: 'ready' }
          | { type: 'revision'; revision: number; text: string; provisionalStart: number; final: boolean }
      },
      { text: string }
    >
  }
}

const DEFAULT_IDLE_UNLOAD_MINUTES = 5
const MIN_IDLE_UNLOAD_MINUTES = 1
const MAX_IDLE_UNLOAD_MINUTES = 24 * 60

/**
 * Idle threshold for tearing down a local inference process (releasing its VRAM),
 * resolved each time the host arms the idle timer so the user preference applies
 * without a restart. Invalid / out-of-range values fall back to the default.
 */
function resolveIdleUnloadMs(): number {
  try {
    const minutes = application.get('PreferenceService').get('feature.local_model.idle_unload_minutes')
    const normalized = Number.isFinite(minutes)
      ? Math.min(Math.max(Math.round(minutes), MIN_IDLE_UNLOAD_MINUTES), MAX_IDLE_UNLOAD_MINUTES)
      : DEFAULT_IDLE_UNLOAD_MINUTES
    return normalized * 60 * 1000
  } catch {
    return DEFAULT_IDLE_UNLOAD_MINUTES * 60 * 1000
  }
}

type RuntimeProfileResolver = () => LocalInferenceRuntimeProfile

export type InferenceProcessDefinition<Contract extends UtilityProcessContract> = UtilityProcessDefinition<
  Contract,
  InferenceInitData
> &
  Readonly<{ resolveRuntimeProfile: RuntimeProfileResolver }>

function resolveConfiguredRuntimeProfile(): LocalInferenceRuntimeProfile {
  return resolveLocalInferenceProfile(
    application.get('PreferenceService').get('feature.local_model.hardware_acceleration.enabled')
  )
}

function createInferenceInitData(
  artifacts: readonly SharedArtifactId[],
  resolveRuntimeProfile: RuntimeProfileResolver
): InferenceInitData {
  return {
    appPath: application.getPath('app.root'),
    artifactPaths: Object.fromEntries(artifacts.map((id) => [id, localModelStorageService.artifactPath(id)])),
    runtimeProfile: resolveRuntimeProfile()
  }
}

export function defineInferenceProcess<Contract extends UtilityProcessContract>({
  artifacts,
  id,
  entry,
  resolveRuntimeProfile = resolveConfiguredRuntimeProfile
}: {
  artifacts: readonly SharedArtifactId[]
  id: string
  entry: string
  resolveRuntimeProfile?: RuntimeProfileResolver
}): InferenceProcessDefinition<Contract> {
  const definition = defineUtilityProcess<Contract, InferenceInitData>({
    id,
    entry,
    cancellation: 'terminate',
    idleTimeoutMs: resolveIdleUnloadMs,
    createInitData: () => createInferenceInitData(artifacts, resolveRuntimeProfile)
  })
  return Object.freeze({ ...definition, resolveRuntimeProfile })
}

export const embeddingInferenceProcess = defineInferenceProcess<EmbeddingInferenceContract>({
  artifacts: ['onnxruntime-node'],
  id: 'inference.embedding',
  entry: 'inference-embedding'
})

export const ocrInferenceProcess = defineInferenceProcess<OcrInferenceContract>({
  artifacts: ['onnxruntime-node'],
  id: 'inference.ocr',
  entry: 'inference-ocr'
})
