<script setup lang="ts">
import { ref, computed, watch } from 'vue';

import AiChip from '~@/views/support/compatibility/ai-zone/components/AiChip.vue';
import AiQuantPicker from '~@/views/support/compatibility/ai-zone/components/AiQuantPicker.vue';
import AiDeployCommand from '~@/views/support/compatibility/ai-zone/components/AiDeployCommand.vue';

import type {
  AiDeployCommandResT,
  AiDeploymentInferT,
  AiDeploymentSeriesT,
  AiDeploymentSizeT,
  AiDeploymentTrainT,
} from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { extractAiParam } from '~@/utils/ai-zone';

type WorkloadT = 'infer' | 'train';
type ModeT = 'image' | 'bare';
type SceneT = 'single' | 'multi';

const props = defineProps<{ series: AiDeploymentSeriesT }>();

const { t } = useLocale();

const sizes = computed<AiDeploymentSizeT[]>(() => props.series.sizes);

const sizeIndex = ref(0);

const sizeLabel = (item: AiDeploymentSizeT) =>
  item.params || extractAiParam(item.modelId) || extractAiParam(props.series.name) || '—';
const size = computed<AiDeploymentSizeT | undefined>(() => sizes.value[sizeIndex.value]);

const hasInfer = computed(() => (size.value?.infer.length ?? 0) > 0);
const hasTrain = computed(() => (size.value?.train.length ?? 0) > 0);

const workload = ref<WorkloadT>('infer');
const frameworkId = ref('');
const quantId = ref('');
const mode = ref<ModeT>('image');
const scene = ref<SceneT>('single');
const os = ref('');

const frameworkList = computed(() => {
  if (!size.value) return [];
  return workload.value === 'infer' ? size.value.infer : size.value.train;
});

const MODES: ModeT[] = ['image', 'bare'];
const SCENES: SceneT[] = ['single', 'multi'];

const hasGuide = (bundle: AiDeployCommandResT | null | undefined) => {
  if (!bundle) return false;
  return Object.values(bundle.byOs).some(
    (entry) =>
      !!entry.image.single ||
      !!entry.image.multi ||
      !!entry.bare.single ||
      !!entry.bare.multi
  );
};

const frameworkAvailable = (framework: AiDeploymentInferT | AiDeploymentTrainT) => {
  if (workload.value === 'infer') {
    return (framework as AiDeploymentInferT).quants.some(
      (quant) => quant.enabled && hasGuide(quant.commands)
    );
  }
  return hasGuide((framework as AiDeploymentTrainT).commands);
};

const osHasGuide = (osValue: string) => {
  const entry = commands.value?.byOs?.[osValue];
  return !!entry && (
    !!entry.image.single ||
    !!entry.image.multi ||
    !!entry.bare.single ||
    !!entry.bare.multi
  );
};

const modeAvailable = (modeValue: ModeT) => {
  const entry = commands.value?.byOs?.[os.value]?.[modeValue];
  return !!entry && (!!entry.single || !!entry.multi);
};

const sceneAvailable = (modeValue: ModeT, sceneValue: SceneT) =>
  !!commands.value?.byOs?.[os.value]?.[modeValue]?.[sceneValue];

const currentFramework = computed(() =>
  frameworkList.value.find((item) => item.frameworkId === frameworkId.value)
);

const currentInfer = computed(() =>
  workload.value === 'infer'
    ? size.value?.infer.find((item) => item.frameworkId === frameworkId.value)
    : undefined
);

const currentTrain = computed(() =>
  workload.value === 'train'
    ? size.value?.train.find((item) => item.frameworkId === frameworkId.value)
    : undefined
);

const quantList = computed(() => currentInfer.value?.quants ?? []);

const currentQuant = computed(() =>
  quantList.value.find((quant) => quant.id === quantId.value)
);

const commands = computed<AiDeployCommandResT | null>(() =>
  workload.value === 'infer'
    ? currentQuant.value?.commands ?? null
    : currentTrain.value?.commands ?? null
);

const guide = computed(() => {
  const bundle = commands.value;
  if (!bundle) return '';
  return bundle.byOs?.[os.value]?.[mode.value]?.[scene.value] ?? '';
});

const title = computed(() => {
  if (workload.value === 'infer') {
    return `${t('compatibility.aiCardDeployCmd')} · ${props.series.name} × ${
      currentFramework.value?.frameworkName ?? ''
    } × ${currentQuant.value?.name ?? ''}`;
  }
  return `${t('compatibility.aiCardTrainCmd')} · ${props.series.name} × ${
    currentFramework.value?.frameworkName ?? ''
  }`;
});

const syncFramework = () => {
  const list = frameworkList.value;
  if (!list.some((item) => item.frameworkId === frameworkId.value && frameworkAvailable(item))) {
    frameworkId.value = list.find((item) => frameworkAvailable(item))?.frameworkId ?? '';
  }
};

const syncQuant = () => {
  const list = quantList.value;
  const available = list.filter((quant) => quant.enabled && hasGuide(quant.commands));
  if (!available.some((quant) => quant.id === quantId.value)) {
    quantId.value =
      available.find((quant) => quant.recommended)?.id ??
      available[0]?.id ??
      list.find((quant) => quant.enabled)?.id ??
      list[0]?.id ??
      '';
  }
};

const syncOs = () => {
  const bundle = commands.value;
  const options = bundle?.osOptions ?? [];
  if (!osHasGuide(os.value)) {
    os.value =
      options.find((item) => osHasGuide(item)) ??
      bundle?.defaultOs ??
      options[0] ??
      '';
  }
};

const syncModeScene = () => {
  const availableModes = MODES.filter((item) => modeAvailable(item));
  if (!availableModes.includes(mode.value)) {
    mode.value = availableModes[0] ?? mode.value;
  }
  const availableScenes = SCENES.filter((item) => sceneAvailable(mode.value, item));
  if (!availableScenes.includes(scene.value)) {
    scene.value = availableScenes[0] ?? scene.value;
  }
};

const selectMode = (value: ModeT) => {
  if (!modeAvailable(value)) return;
  mode.value = value;
  syncModeScene();
};

const selectScene = (value: SceneT) => {
  if (!sceneAvailable(mode.value, value)) return;
  scene.value = value;
};

watch(
  size,
  () => {
    if (!hasInfer.value && hasTrain.value) workload.value = 'train';
    if (!hasTrain.value && hasInfer.value) workload.value = 'infer';
    syncFramework();
  },
  { immediate: true }
);

watch(workload, syncFramework, { immediate: true });
watch(frameworkList, syncFramework);
watch(quantList, syncQuant, { immediate: true });
watch(
  commands,
  () => {
    syncOs();
    syncModeScene();
  },
  { immediate: true }
);
watch([mode, os], syncModeScene);

const setWorkload = (value: WorkloadT) => {
  if (value === 'infer' && !hasInfer.value) return;
  if (value === 'train' && !hasTrain.value) return;
  workload.value = value;
};

</script>

<template>
  <div class="deploy-detail">
    <div class="control-stack">
      <div v-if="sizes.length" class="control-row">
        <span class="control-label">{{ t('compatibility.aiCardModelSize') }}</span>
        <div class="chip-list">
          <AiChip
            v-for="(item, index) in sizes"
            :key="item.modelId"
            :active="sizeIndex === index"
            @click="sizeIndex = index"
          >
            {{ sizeLabel(item) }}
          </AiChip>
        </div>
      </div>

      <div class="control-row">
        <span class="control-label">{{ t('compatibility.aiCardWorkloadType') }}</span>
        <div class="chip-list">
          <AiChip :active="workload === 'infer'" :disabled="!hasInfer" @click="setWorkload('infer')">
            {{ t('compatibility.aiCardInfer') }}
          </AiChip>
          <AiChip :active="workload === 'train'" :disabled="!hasTrain" @click="setWorkload('train')">
            {{ t('compatibility.aiCardTrain') }}
          </AiChip>
        </div>
      </div>

      <div class="control-row">
        <span class="control-label">
          {{
            workload === 'infer'
              ? t('compatibility.aiCardInferFw')
              : t('compatibility.aiCardTrainFw')
          }}
        </span>
        <div class="chip-list">
          <AiChip
            v-for="framework in frameworkList"
            :key="framework.frameworkId"
            :active="frameworkId === framework.frameworkId && frameworkAvailable(framework)"
            :disabled="!frameworkAvailable(framework)"
            @click="frameworkId = framework.frameworkId"
          >
            {{ framework.frameworkName }}
          </AiChip>
        </div>
      </div>

      <div v-if="workload === 'infer'" class="quant-block">
        <div class="quant-head">
          <span class="control-label">{{ t('compatibility.aiCardQuant') }}</span>
          <span v-if="currentQuant?.description" class="quant-note">
            {{ currentQuant.description }}
          </span>
        </div>
        <AiQuantPicker v-model="quantId" :quants="quantList" />
      </div>

      <div class="command-block">
        <div class="command-title">{{ title }}</div>
        <div class="command-controls">
          <div class="mini-control">
            <span class="mini-label">{{ t('compatibility.aiCardDeployMode') }}</span>
            <div class="chip-list">
              <AiChip
                class="chip--fixed"
                :active="mode === 'image' && modeAvailable('image')"
                :disabled="!modeAvailable('image')"
                @click="selectMode('image')"
              >
                {{ t('compatibility.aiCardImageMode') }}
              </AiChip>
              <AiChip
                class="chip--fixed"
                :active="mode === 'bare' && modeAvailable('bare')"
                :disabled="!modeAvailable('bare')"
                @click="selectMode('bare')"
              >
                {{ t('compatibility.aiCardBareMode') }}
              </AiChip>
            </div>
          </div>

          <div class="mini-control">
            <span class="mini-label">{{ t('compatibility.aiCardDeployScene') }}</span>
            <div class="chip-list">
              <AiChip
                class="chip--fixed"
                :active="scene === 'single' && sceneAvailable(mode, 'single')"
                :disabled="!sceneAvailable(mode, 'single')"
                @click="selectScene('single')"
              >
                {{ t('compatibility.aiCardSingleNode') }}
              </AiChip>
              <AiChip
                class="chip--fixed"
                :active="scene === 'multi' && sceneAvailable(mode, 'multi')"
                :disabled="!sceneAvailable(mode, 'multi')"
                @click="selectScene('multi')"
              >
                {{ t('compatibility.aiCardMultiNode') }}
              </AiChip>
            </div>
          </div>

          <div v-if="(commands?.osOptions?.length ?? 0) > 0" class="mini-control">
            <span class="mini-label">{{ t('compatibility.aiCardOsVersion') }}</span>
            <div class="chip-list">
              <AiChip
                v-for="item in commands?.osOptions ?? []"
                :key="item"
                :active="os === item"
                @click="os = item"
              >
                {{ item }}
              </AiChip>
            </div>
          </div>
        </div>

        <AiDeployCommand :guide="guide" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.deploy-detail {
  min-width: 0;
  padding: 24px 72px;
  background-color: var(--o-color-fill2);
}

.control-stack {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 24px;
}

.control-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.control-label {
  flex: none;
  width: 96px;
  color: var(--o-color-info1);
  font-weight: 500;
  @include text1;
}

.deploy-detail :deep(.ai-chip.is-on) {
  font-weight: 600;
}

.chip-list {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.chip--fixed {
  width: 96px;
}

.quant-block {
  display: flex;
  flex-direction: column;

  :deep(.quant-list) {
    margin-left: calc(96px + 8px);
  }
}

.quant-head {
  display: flex;
  align-items: center;
  gap: 40px;

  .control-label {
    width: auto;
  }
}

.quant-note {
  color: var(--o-color-info3);
  @include tip2;
}

.command-block {
  display: flex;
  min-width: 0;
  flex-direction: column;
}

.command-title {
  color: var(--o-color-info1);
  font-weight: 600;
  @include text1;
}

.command-controls {
  display: flex;
  flex-wrap: wrap;
  gap: 32px;
  margin-top: 16px;
}

.mini-control {
  display: flex;
  align-items: center;
  gap: 24px;
}

.mini-label {
  flex: none;
  color: var(--o-color-info3);
  @include tip1;
}

@include respond('<=laptop') {
  .deploy-detail {
    padding: 24px 16px 24px 40px;
  }

  .control-row,
  .quant-head {
    gap: 16px;
  }

  .mini-control {
    gap: 16px;
  }
}

@include respond('<=pad_v') {
  .quant-block :deep(.quant-list) {
    margin-left: 0;
  }

  .deploy-detail {
    padding: 16px;
  }

  .control-row {
    flex-direction: column;
    gap: 8px;
  }

  .command-controls {
    gap: 16px;
  }

  .control-label {
    width: auto;
    line-height: 24px;
  }

  .quant-head {
    align-items: flex-start;
    flex-direction: column;
    gap: 4px;
  }

  .mini-control {
    flex-wrap: wrap;
    gap: 8px;
  }

  .chip--fixed {
    width: auto;
  }
}
</style>
