<script setup lang="ts">
import { computed } from 'vue';
import { OButton, OTag } from '@opensig/opendesign';

import sceneBg from '~@/assets/category/compatibility/compatibility-scene-card.png';
import sceneBgWebp from '~@/assets/category/compatibility/compatibility-scene-card.webp';
import sceneBgDark from '~@/assets/category/compatibility/compatibility-scene-card-dark.png';
import sceneBgDarkWebp from '~@/assets/category/compatibility/compatibility-scene-card-dark.webp';

import type { AiZoneSummaryT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';

const props = defineProps<{ zoneSummary: AiZoneSummaryT | null }>();

const { locale, t } = useLocale();

const sceneBackground = `url(${sceneBg})`;
const sceneBackgroundSet = `image-set(url(${sceneBgWebp}) type("image/webp"), url(${sceneBg}) type("image/png"))`;
const sceneBackgroundDark = `url(${sceneBgDark})`;
const sceneBackgroundDarkSet = `image-set(url(${sceneBgDarkWebp}) type("image/webp"), url(${sceneBgDark}) type("image/png"))`;

const stats = computed(() => [
  {
    value: props.zoneSummary ? `${props.zoneSummary.cardCount}` : '—',
    label: t('compatibility.aiSceneCards'),
  },
  {
    value: props.zoneSummary ? `${props.zoneSummary.verifiedFrameworkPairs}` : '—',
    label: t('compatibility.aiSceneFrameworks'),
  },
  {
    value: props.zoneSummary ? `${props.zoneSummary.deploySupportCount}` : '—',
    label: t('compatibility.aiScenePlans'),
  },
]);
</script>

<template>
  <div class="scene-card">
    <div class="scene-card__main">
      <div class="scene-card__head">
        <h3 class="scene-card__title">{{ t('compatibility.aiZoneTitle') }}</h3>
        <OTag class="scene-card__tag">{{ t('compatibility.aiSceneTag') }}</OTag>
      </div>
      <p class="scene-card__desc">{{ t('compatibility.aiSceneDesc') }}</p>
    </div>
    <div class="scene-card__aside">
      <div class="scene-card__stats">
        <div v-for="item in stats" :key="item.label" class="scene-card__stat">
          <span class="scene-card__value">{{ item.value }}</span>
          <span class="scene-card__label">{{ item.label }}</span>
        </div>
      </div>
      <OButton
        class="scene-card__enter"
        round
        size="large"
        color="primary"
        variant="solid"
        :href="`/${locale}/compatibility/ai/`"
      >
        {{ t('compatibility.aiZoneEnter') }}
      </OButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
.scene-card {
  display: flex;
  align-items: center;
  gap: 32px;
  min-height: 128px;
  margin-top: 40px;
  padding: 24px;
  box-sizing: border-box;
  overflow: hidden;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);
  background-image: v-bind(sceneBackground);
  background-image: v-bind(sceneBackgroundSet);
  background-repeat: no-repeat;
  background-size: 100% 100%;

  @include respond('<=laptop') {
    gap: 24px;
    min-height: 116px;
    margin-top: 32px;
    padding: 16px 24px;

    .scene-card__aside {
      gap: 24px;
    }

    .scene-card__stats {
      gap: 24px;
    }
  }

  @include respond('<=pad') {
    flex-direction: column;
    align-items: flex-start;
    height: auto;
    gap: 16px;
    margin-top: 24px;
    padding: 16px;

    .scene-card__aside {
      width: 100%;
      justify-content: space-between;
      margin-left: 0;
    }
  }

  @include respond('phone') {
    .scene-card__tag {
      display: none;
    }

    .scene-card__aside {
      flex-direction: column;
      align-items: stretch;
    }

    .scene-card__stats {
      justify-content: space-between;
      gap: 8px;
    }

    .scene-card__label {
      white-space: nowrap;
    }

    .scene-card__enter {
      width: 100%;
    }
  }

  .scene-card__main {
    min-width: 0;
  }

  .scene-card__head {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .scene-card__title {
    color: var(--o-color-info1);
    font-weight: 600;
    @include h1;
  }

  .scene-card__tag {
    --tag-height: 24px;
    --tag-padding: 0 12px;
    --tag-radius: var(--o-radius-xs);
    --tag-color: var(--o-color-info1);
    --tag-bg-color: var(--o-color-fill3);
    --tag-bd-color: var(--o-color-fill3);
    --tag-bd: none;

    flex-shrink: 0;
    white-space: nowrap;

    html:not(.dark) & {
      --tag-bg-color: var(--o-color-control2-light);
      --tag-bd-color: var(--o-color-control2-light);
    }
  }

  .scene-card__desc {
    margin-top: 12px;
    color: var(--o-color-info2);
    @include text1;
  }

  .scene-card__aside {
    display: flex;
    align-items: center;
    gap: 32px;
    margin-left: auto;
  }

  .scene-card__stats {
    display: flex;
    align-items: center;
    gap: 32px;
  }

  .scene-card__stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
  }

  .scene-card__value {
    color: var(--o-color-info2);
    font-weight: 600;
    @include h2;
  }

  .scene-card__label {
    color: var(--o-color-info3);
    @include tip1;
  }

  html.dark & {
    background-color: var(--o-color-fill2);
    background-image: v-bind(sceneBackgroundDark);
    background-image: v-bind(sceneBackgroundDarkSet);
    background-position: center top;
    background-size: cover;
  }
}
</style>
