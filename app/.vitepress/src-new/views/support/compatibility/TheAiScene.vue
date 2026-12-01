<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { OBreadcrumb, OBreadcrumbItem, OLink, OTag } from '@opensig/opendesign';

import ResultEmpty from '~@/components/ResultEmpty.vue';

import AiSceneImagePanel from '~@/views/support/compatibility/ai-zone/components/AiSceneImagePanel.vue';
import AiSceneSidebar from '~@/views/support/compatibility/ai-zone/components/AiSceneSidebar.vue';
import AiSceneUsage from '~@/views/support/compatibility/ai-zone/components/AiSceneUsage.vue';

import { getAiCardDetail, getAiCardScene } from '~@/api/api-ai-zone';
import type { AiCardDetailT, AiSceneDetailT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { useQueryParam } from '~@/composables/useQueryParam';
import { buildAiCardHref, findAiSceneVariant } from '~@/utils/ai-zone';

const { locale, t } = useLocale();
const { value: cardId } = useQueryParam('id');
const { value: imageId } = useQueryParam('image');

const card = ref<AiCardDetailT | null>(null);
const scene = ref<AiSceneDetailT | null>(null);
const loading = ref(false);
const mounted = ref(false);
const imageTab = ref<'pull' | 'build'>('pull');

let requestSeq = 0;

const loadScene = async () => {
  if (!cardId.value || !imageId.value) {
    card.value = null;
    scene.value = null;
    return;
  }
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const [cardRes, sceneRes] = await Promise.all([
      getAiCardDetail(cardId.value, locale.value),
      getAiCardScene(cardId.value, imageId.value, locale.value),
    ]);
    if (seq !== requestSeq) return;
    card.value = cardRes ?? null;
    scene.value = sceneRes ?? null;
  } catch {
    if (seq === requestSeq) {
      card.value = null;
      scene.value = null;
    }
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch([cardId, imageId, locale], loadScene, { immediate: true });

onMounted(() => {
  mounted.value = true;
});

const defaultVariant = computed(() => {
  if (!scene.value) return null;
  return findAiSceneVariant(
    scene.value.variants,
    scene.value.defaultOs,
    scene.value.defaultArch
  );
});

const layers = computed(() => defaultVariant.value?.layers ?? []);
const verifySteps = computed(() => defaultVariant.value?.verifySteps ?? []);
const runCommand = computed(() => defaultVariant.value?.runCommand ?? '');

const pageTitle = computed(() =>
  scene.value ? `${scene.value.name} ${t('compatibility.aiSceneDetailTitle')}` : ''
);

const cardHref = computed(() =>
  buildAiCardHref({ locale: locale.value, id: cardId.value, tab: 'scene' })
);

const recordHref = computed(() =>
  buildAiCardHref({ locale: locale.value, id: cardId.value, path: 'records' })
);


</script>

<template>
  <div v-if="scene" class="scene-page">
    <div class="scene-content">
      <OBreadcrumb class="scene-breadcrumb">
        <OBreadcrumbItem :href="`/${locale}/compatibility/`">
          {{ t('compatibility.title') }}
        </OBreadcrumbItem>
        <OBreadcrumbItem :href="`/${locale}/compatibility/ai/`">
          {{ t('compatibility.aiZoneTitle') }}
        </OBreadcrumbItem>
        <OBreadcrumbItem :href="cardHref">{{ card?.model || scene.name }}</OBreadcrumbItem>
        <OBreadcrumbItem>{{ pageTitle }}</OBreadcrumbItem>
      </OBreadcrumb>

      <section class="scene-hero">
        <div class="scene-hero__head">
          <h1 class="scene-title">{{ scene.name }}</h1>
          <OTag class="scene-tag">{{ scene.scene }}</OTag>
        </div>
        <p class="scene-desc">{{ scene.description }}</p>
      </section>

      <div class="scene-layout">
        <div class="scene-main">
          <AiSceneImagePanel v-model:tab="imageTab" :scene="scene" />

          <AiSceneUsage
            :class="`is-${imageTab}`"
            :requirements="scene.requirements"
            :run-command="runCommand"
            :verify-steps="verifySteps"
            :record-href="recordHref"
          />
        </div>

        <AiSceneSidebar :scene="scene" :layers="layers" />
      </div>
    </div>
  </div>

  <div v-else-if="loading || !mounted" class="scene-content scene-loading" />

  <div v-else class="scene-content scene-empty">
    <ResultEmpty :description="t('compatibility.aiSceneNotFound')" />
    <div class="empty-action">
      <OLink v-if="cardId" :href="cardHref" color="primary" :hover-underline="false">
        {{ t('compatibility.aiSceneBackCard') }}
      </OLink>
      <OLink v-else :href="`/${locale}/compatibility/ai/`" color="primary" :hover-underline="false">
        {{ t('compatibility.aiCardBackList') }}
      </OLink>
    </div>
  </div>
</template>

<style scoped lang="scss">
.scene-page {
  padding: 32px 0 72px;
  background-color: var(--o-color-fill1);

  @include respond('>laptop') {
    --layout-content-max-width: 1488px;
  }
}

.scene-content {
  width: var(--layout-content-max-width);
  max-width: calc(100% - var(--layout-content-padding) * 2);
  margin: 0 auto;
}

.scene-breadcrumb {
  :deep(.o-breadcrumb-item:last-child .o-breadcrumb-item-label) {
    color: var(--o-color-primary1);
    font-weight: 500;
  }
}

.scene-hero {
  margin-top: 24px;
  padding: 24px 32px;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);
  background-image: url('~@/assets/category/compatibility/compatibility-scene-card.png');
  background-image: image-set(
    url('~@/assets/category/compatibility/compatibility-scene-card.webp') type('image/webp'),
    url('~@/assets/category/compatibility/compatibility-scene-card.png') type('image/png')
  );
  background-position: center;
  background-size: cover;
  background-repeat: no-repeat;
}

html.dark .scene-hero {
  background-color: var(--o-color-fill2);
  background-image: url('~@/assets/category/compatibility/compatibility-scene-card-dark.png');
  background-image: image-set(
    url('~@/assets/category/compatibility/compatibility-scene-card-dark.webp') type('image/webp'),
    url('~@/assets/category/compatibility/compatibility-scene-card-dark.png') type('image/png')
  );
  background-position: center top;
}

.scene-hero__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.scene-title {
  position: relative;
  top: -2px;
  margin: 0;
  color: var(--o-color-info1);
  font-weight: 600;
  @include h2;
}

.scene-tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-color: var(--o-color-info1);
  --tag-bg-color: var(--o-color-control2-light);
  --tag-bd-color: var(--o-color-control2-light);
}

.scene-desc {
  margin: 12px 0 0;
  color: var(--o-color-info2);
  @include text1;
}

.scene-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 348px;
  gap: 32px;
  margin-top: 24px;
}

.scene-main {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 24px;
}

@include respond('>laptop') {
  .scene-hero {
    margin-top: 32px;
    padding: 32px 40px;
  }

  .scene-hero__head {
    gap: 16px;
  }

  .scene-desc {
    margin-top: 24px;
  }

  .scene-layout {
    margin-top: 32px;
  }

  .scene-main {
    gap: 32px;
  }
}

.scene-loading {
  min-height: 320px;
}

.scene-empty {
  padding: 32px 0 72px;
}

.empty-action {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

@include respond('<=laptop') {
  .scene-page {
    padding: 24px 0 48px;
  }

  .scene-layout {
    grid-template-columns: minmax(0, 1fr) 280px;
  }

  .scene-hero {
    padding: 24px;
  }
}

@include respond('<=pad') {
  .scene-layout {
    grid-template-columns: 1fr;
  }

  .scene-hero {
    margin-top: 16px;
    padding: 16px;
  }

  .scene-page {
    padding: 16px 0 32px;
  }

  .scene-breadcrumb {
    display: none;
  }
}
</style>
