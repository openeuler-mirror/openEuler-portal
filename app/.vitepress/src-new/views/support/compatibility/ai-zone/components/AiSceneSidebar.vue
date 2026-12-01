<script setup lang="ts">
import { computed } from 'vue';
import { OTag } from '@opensig/opendesign';

import type { AiSceneDetailT, AiSceneLayerT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { splitAiArch } from '~@/utils/ai-zone';

const props = defineProps<{ scene: AiSceneDetailT; layers: AiSceneLayerT[] }>();

const { t } = useLocale();

const architectures = computed(() => {
  if (props.scene.architectures.length) return props.scene.architectures;

  const fromVariants = [
    ...new Set(props.scene.variants.flatMap((variant) => splitAiArch(variant.arch))),
  ];
  if (fromVariants.length) return fromVariants;

  return props.scene.archOptions.filter((item) => item.enabled).map((item) => item.id);
});

/** 接口按 base → 上层返回，页面需要从上层到 base 展示。 */
const orderedLayers = computed(() => [...props.layers].reverse());

const layerMeta = (layer: AiSceneLayerT) => {
  const meta = [layer.description, layer.version].filter(Boolean).join(' · ');
  if (meta) return meta;
  return layer.presence === 'off' ? t('compatibility.aiSceneLayerInherited') : '';
};

const legendItems = computed(() => [
  {
    key: 'off',
    className: 'is-off',
    label: t('compatibility.aiSceneLayerUnmodifiedLabel'),
    description: t('compatibility.aiSceneLayerUnmodifiedDesc'),
  },
  {
    key: 'on',
    className: 'is-on',
    label: t('compatibility.aiSceneLayerModifiedLabel'),
    description: t('compatibility.aiSceneLayerModifiedDesc'),
  },
  {
    key: 'half',
    className: 'is-half',
    label: t('compatibility.aiSceneLayerAttachedLabel'),
    description: t('compatibility.aiSceneLayerAttachedDesc'),
  },
]);
</script>

<template>
  <aside class="scene-aside">
    <section class="side-card">
      <h2 class="side-title">{{ t('compatibility.aiSceneBasicInfo') }}</h2>
      <dl class="info-list">
        <div class="info-row">
          <dt>{{ t('compatibility.aiSceneSource') }}</dt>
          <dd>{{ scene.publisher || '—' }}</dd>
        </div>
        <div class="info-row">
          <dt>{{ t('compatibility.aiSceneServicePort') }}</dt>
          <dd>{{ scene.ports || '—' }}</dd>
        </div>
        <div class="info-row">
          <dt>{{ t('compatibility.aiSceneSupportedArch') }}</dt>
          <dd class="arch-list">
            <OTag v-for="arch in architectures" :key="arch" class="tag tag--neutral">
              {{ arch }}
            </OTag>
            <span v-if="!architectures.length">—</span>
          </dd>
        </div>
      </dl>
    </section>

    <section v-if="orderedLayers.length" class="side-card">
      <h2 class="side-title">{{ t('compatibility.aiSceneLayerTitle') }}</h2>
      <div class="layer-list">
        <div
          v-for="layer in orderedLayers"
          :key="layer.name"
          class="layer"
          :class="`is-${layer.presence}`"
        >
          <div class="layer-head">
            <span class="layer-name">{{ layer.name }}</span>
          </div>
          <p v-if="layerMeta(layer)" class="layer-desc">{{ layerMeta(layer) }}</p>
        </div>
      </div>
      <div class="legend">
        <span
          v-for="item in legendItems"
          :key="item.key"
          class="legend-item"
          :class="item.className"
        >
          <span class="legend-item__text">
            <span class="legend-item__label">{{ item.label }}</span><span class="legend-item__desc">{{ item.description }}</span>
          </span>
        </span>
      </div>
    </section>
  </aside>
</template>

<style scoped lang="scss">
.scene-aside {
  display: flex;
  flex-direction: column;
  gap: 21px;
}

.side-card {
  padding: 24px;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);
}

.side-title {
  margin: 0 0 24px;
  color: var(--o-color-info1);
  font-weight: 500;
  @include h3;
}

.info-list {
  display: flex;
  flex-direction: column;
  gap: 24px;
  margin: 0;
  padding-top: 24px;
  border-top: 1px solid var(--o-color-control4);
}

.info-row {
  display: flex;
  gap: 16px;
  align-items: flex-start;
  justify-content: space-between;
  @include text1;

  dt {
    flex: none;
    color: var(--o-color-info3);
    font-weight: 500;
    line-height: 26px;
  }

  dd {
    margin: 0;
    color: var(--o-color-info1);
    text-align: right;
    word-break: break-all;
  }
}

.arch-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
}

.layer-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 24px;
  border-top: 1px solid var(--o-color-control4);
}

.layer {
  padding: 12px;
  border-radius: var(--o-radius-xs);

  &.is-on {
    background-color: var(--o-color-control3-light);
  }

  &.is-half {
    background-color: var(--o-color-warning4-light);
  }

  &.is-off {
    background-color: var(--o-color-fill1);
  }
}

.layer-head {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}

.layer-name {
  color: var(--o-color-info1);
  font-weight: 600;
  @include text1;
}

.layer-desc {
  margin: 8px 0 0;
  color: var(--o-color-info3);
  @include tip2;
}

.tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  @include tip2;

  &.tag--neutral {
    --tag-bg-color: var(--o-color-control2-light);
    --tag-color: var(--o-color-info1);
  }
}

.legend {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 16px;
  color: var(--o-color-info3);
  font-weight: 400;
  @include tip2;
}

.legend-item {
  display: inline-flex;
  align-items: flex-start;
  gap: 8px;

  &::before {
    width: 18px;
    height: 18px;
    flex: none;
    border-radius: 2px;
    content: '';
  }

  &.is-off::before {
    background-color: var(--o-color-fill1);
  }

  &.is-on::before {
    background-color: var(--o-color-control3-light);
  }

  &.is-half::before {
    background-color: var(--o-color-warning4-light);
  }
}

.legend-item__text {
  display: inline;
}

.legend-item__label {
  color: var(--o-color-info1);
  font-weight: 600;
}

.legend-item__desc {
  color: var(--o-color-info3);
  font-weight: 400;
}

html[data-o-theme='e.dark'] .scene-aside .layer.is-on,
html.dark .scene-aside .layer.is-on {
  background-color: color-mix(in srgb, var(--o-color-primary4) 45%, var(--o-color-control3-light));
}

html[data-o-theme='e.dark'] .scene-aside .layer.is-off,
html.dark .scene-aside .layer.is-off {
  background-color: var(--o-color-control2-light);
}

html[data-o-theme='e.dark'] .scene-aside .layer.is-half,
html.dark .scene-aside .layer.is-half {
  background-color: color-mix(in srgb, var(--o-color-warning4-light) 20%, var(--o-color-control3-light));
}

html[data-o-theme='e.dark'] .scene-aside .legend-item.is-half::before,
html.dark .scene-aside .legend-item.is-half::before {
  background-color: color-mix(in srgb, var(--o-color-warning4-light) 20%, var(--o-color-control3-light));
}

html[data-o-theme='e.dark'] .scene-aside .legend-item.is-on::before,
html.dark .scene-aside .legend-item.is-on::before {
  background-color: color-mix(in srgb, var(--o-color-primary4) 45%, var(--o-color-control3-light));
}

html[data-o-theme='e.dark'] .scene-aside .legend-item.is-off::before,
html.dark .scene-aside .legend-item.is-off::before {
  background-color: var(--o-color-control2-light);
}

@include respond('<=laptop') {
  .side-card {
    padding: 16px;
  }
}
</style>
