<script setup lang="ts">
import { computed } from 'vue';
import { OTab, OTabPane } from '@opensig/opendesign';

import AiSceneBuildTab from '~@/views/support/compatibility/ai-zone/components/AiSceneBuildTab.vue';
import AiScenePullTab from '~@/views/support/compatibility/ai-zone/components/AiScenePullTab.vue';

import type { AiSceneDetailT, AiSceneVariantT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { findAiSceneVariant } from '~@/utils/ai-zone';

const props = defineProps<{ scene: AiSceneDetailT; tab?: 'pull' | 'build' }>();
const emit = defineEmits<{
  (event: 'update:tab', value: 'pull' | 'build'): void;
}>();

const { t } = useLocale();

const tab = computed({
  get: () => props.tab ?? 'pull',
  set: (value: 'pull' | 'build') => emit('update:tab', value),
});

const variant = computed<AiSceneVariantT | null>(() =>
  findAiSceneVariant(
    props.scene.variants,
    props.scene.defaultOs,
    props.scene.defaultArch
  )
);
</script>

<template>
  <section class="image-panel" :class="`is-${tab}`">
    <h2 class="panel-title">{{ t('compatibility.aiSceneImageSection') }}</h2>

    <OTab v-model="tab" variant="text" class="image-tabs">
      <OTabPane value="pull">
        <template #nav>{{ t('compatibility.aiScenePull') }}</template>
        <AiScenePullTab :scene="scene" />
      </OTabPane>

      <OTabPane value="build">
        <template #nav>{{ t('compatibility.aiSceneBuild') }}</template>
        <AiSceneBuildTab :scene="scene" :variant="variant" />
      </OTabPane>
    </OTab>
  </section>
</template>

<style scoped lang="scss">
.image-panel {
  padding: 24px;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);

  @include respond('>laptop') {
    padding: 40px 32px;
  }
}

.panel-title {
  margin: 0;
  color: var(--o-color-info1);
  font-weight: 600;
  @include h2;
}

.image-tabs {
  --tab-nav-gap: 40px;
  --tab-nav-justify: flex-start;
  --tab-nav-text-size: var(--o-font_size-h4);
  --tab-nav-text-height: var(--o-line_height-h4);

  margin-top: 24px;

  :deep(.o-tab-body) {
    margin-top: 24px;
  }

  @include respond('>laptop') {
    :deep(.o-tab-nav) {
      padding-bottom: 20px;
    }
  }
}

@include respond('<=laptop') {
  .image-panel {
    padding: 16px;
  }

  .image-tabs {
    --tab-nav-gap: 24px;
  }
}
</style>
