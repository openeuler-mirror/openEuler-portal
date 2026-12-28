<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { OOption, OSelect, OTable } from '@opensig/opendesign';

import AiDockerfileBlock from '~@/views/support/compatibility/ai-zone/components/AiDockerfileBlock.vue';
import AiRichText from '~@/views/support/compatibility/ai-zone/components/AiRichText.vue';

import type { AiSceneDetailT, AiSceneVariantT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';

const props = defineProps<{ scene: AiSceneDetailT; variant: AiSceneVariantT | null }>();

const { t } = useLocale();

const dockerfileIndex = ref(0);

const dockerfiles = computed(() => props.variant?.dockerfiles ?? []);
const dockerfile = computed(
  () => dockerfiles.value[dockerfileIndex.value] ?? dockerfiles.value[0] ?? null
);
const buildSteps = computed(() => props.variant?.buildSteps ?? []);
const hasDockerfile = computed(() => Boolean(dockerfile.value));
const hasBuildSteps = computed(() => buildSteps.value.length > 0);
const hasBuildContent = computed(() => hasDockerfile.value || hasBuildSteps.value);

const buildDescKey = computed(() => {
  if (hasDockerfile.value && hasBuildSteps.value) {
    return 'compatibility.aiSceneBuildDesc';
  }
  if (hasDockerfile.value) {
    return 'compatibility.aiSceneBuildDescDockerfileOnly';
  }
  if (hasBuildSteps.value) {
    return 'compatibility.aiSceneBuildDescStepsOnly';
  }
  return 'compatibility.aiSceneBuildDescEmpty';
});

watch(
  () => props.variant,
  () => {
    dockerfileIndex.value = 0;
  }
);

/** 构建参数表格列宽，集中维护设计稿比例。 */
const COLUMN_WIDTHS = {
  param: '33.333%',
  defaultValue: '33.333%',
} as const;

const buildParamColumns = computed(() => [
  {
    label: t('compatibility.aiSceneParam'),
    key: 'name',
    style: `width: ${COLUMN_WIDTHS.param}`,
  },
  {
    label: t('compatibility.aiSceneDefaultValue'),
    key: 'defaultValue',
    style: `width: ${COLUMN_WIDTHS.defaultValue}`,
  },
  { label: t('compatibility.aiSceneDescription'), key: 'description' },
]);
</script>

<template>
  <div class="build-tab">
    <p class="build-desc">{{ t(buildDescKey) }}</p>

    <template v-if="hasBuildContent">
      <OSelect v-if="dockerfiles.length > 1" v-model="dockerfileIndex" class="dockerfile-select">
        <OOption
          v-for="(item, index) in dockerfiles"
          :key="item.label"
          :label="item.label"
          :value="index"
        />
      </OSelect>

      <AiDockerfileBlock v-if="dockerfile" :dockerfile="dockerfile" />

      <section v-if="scene.buildParams.length" class="build-section">
        <h3 class="sub-title">{{ t('compatibility.aiSceneBuildParams') }}</h3>
        <OTable :columns="buildParamColumns" :data="scene.buildParams" class="param-table">
          <template #td_name="{ row }">{{ row.name }}</template>
          <template #td_defaultValue="{ row }">{{ row.defaultValue || '—' }}</template>
          <template #td_description="{ row }">
            <div>{{ row.description || '—' }}</div>
            <div class="param-meta">
              {{ t('compatibility.aiSceneRequired') }}{{ row.required || '—' }} ·
              {{ t('compatibility.aiSceneExample') }}{{ row.example || '—' }}
            </div>
          </template>
        </OTable>
      </section>

      <section v-if="buildSteps.length" class="build-section">
        <h3 class="sub-title">{{ t('compatibility.aiSceneBuildSteps') }}</h3>
        <div v-for="(step, index) in buildSteps" :key="step.sortOrder" class="step">
          <div class="step-head">
            <span class="step-index">{{ index + 1 }}</span>
            <span class="step-title">{{ step.title }}</span>
          </div>
          <AiRichText :content="step.body" command />
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped lang="scss">
.build-desc {
  margin: 16px 0 0;
  color: var(--o-color-info2);
  @include text1;
}

.dockerfile-select {
  width: 320px;
  max-width: 100%;
  margin-top: 16px;
}

.build-section {
  margin-top: 32px;
}

.sub-title {
  margin: 0 0 16px;
  color: var(--o-color-info1);
  font-weight: 600;
  @include text2;
}

.param-table {
  --table-head-cell-height: 44px;
  --table-cell-height: 76px;
  --table-head-bg: var(--o-color-fill2);
  --table-head-color: var(--o-color-info1);
  --table-head-cell-padding: 12px 0;
  --table-cell-padding: 12px 0;
  --table-edge-padding: 32px;
  --table-border-width: 0px;
  --h-border-width: 0px;

  :deep(th),
  :deep(td) {
    padding-right: 32px;
    padding-left: 0;
    border-bottom: 0;
    @include text1;
  }

  :deep(th) {
    font-weight: 600;
  }

  :deep(thead th) {
    border-bottom: 0;
    box-shadow: inset 0 -1px 0 var(--o-color-primary1);
  }

  :deep(tbody td) {
    box-shadow: inset 0 -1px 0 var(--o-color-control4);
  }

  :deep(tbody tr:last-child td) {
    box-shadow: none;
  }
}

.param-meta {
  color: var(--o-color-info3);
  @include text1;
}

.step {
  margin-top: 16px;
}

.step-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.step-index {
  display: inline-flex;
  width: 24px;
  height: 24px;
  flex: none;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: var(--o-color-white);
  background-color: var(--o-color-primary1);
  font-weight: 500;
  @include text1;
}

.step-title {
  color: var(--o-color-info1);
  font-weight: 600;
  @include text1;
}

.step {
  :deep(.code-block) {
    margin: 8px 0 0 32px;

    pre {
      padding: 8px 16px;
    }

    code {
      font-family: var(--o-font_family-code);
    }

    .is-comment {
      color: var(--o-color-success3);
    }
  }

  :deep(.code-copy.o-btn) {
    --btn-padding: 0;

    top: 7px;
    right: 8px;
    border: 0;
    font-size: 24px;
  }
}
</style>
