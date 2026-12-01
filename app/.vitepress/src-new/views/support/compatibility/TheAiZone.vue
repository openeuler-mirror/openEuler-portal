<script setup lang="ts">
import { ref, computed } from 'vue';
import { OButton } from '@opensig/opendesign';

import CompatibilityBanner from '~@/views/support/compatibility/components/CompatibilityBanner.vue';
import AiZoneCardList from '~@/views/support/compatibility/ai-zone/components/AiZoneCardList.vue';
import AiZoneRoadmap from '~@/views/support/compatibility/ai-zone/components/AiZoneRoadmap.vue';

import IconCardList from '~icons/app-new/icon-ai-card-list.svg';
import IconRoadmap from '~icons/app-new/icon-ai-roadmap.svg';

import { useLocale } from '~@/composables/useLocale';

const { locale, t, isZh } = useLocale();

const activeTab = ref<'list' | 'roadmap'>('list');

const breadcrumbItems = computed(() => [
  { label: t('compatibility.title'), href: `/${locale.value}/compatibility/` },
  { label: t('compatibility.aiZoneTitle') },
]);

const tabs = computed(() => [
  { id: 'list' as const, label: t('compatibility.aiZoneTabList'), icon: IconCardList },
  { id: 'roadmap' as const, label: t('compatibility.aiZoneTabRoadmap'), icon: IconRoadmap },
]);

const bannerStyle = computed(() =>
  isZh.value ? { '--compat-banner-title-gap': '22px', '--compat-banner-desc-width': '717px' } : {}
);
</script>

<template>
  <div class="ai-zone">
    <CompatibilityBanner
      class="zone-banner"
      variant="page"
      :title="t('compatibility.aiZoneTitle')"
      :desc="t('compatibility.aiZoneDesc')"
      :breadcrumb="breadcrumbItems"
      :style="bannerStyle"
    />

    <div class="zone-switch" role="tablist">
      <OButton
        v-for="tab in tabs"
        :key="tab.id"
        class="zone-switch__item"
        :class="{ 'is-active': activeTab === tab.id }"
        variant="solid"
        size="large"
        role="tab"
        :aria-selected="activeTab === tab.id"
        @click="activeTab = tab.id"
      >
        <component :is="tab.icon" class="zone-switch__icon" />
        <span>{{ tab.label }}</span>
      </OButton>
    </div>

    <div class="zone-content" :class="{ 'is-roadmap': activeTab === 'roadmap' }">
      <AiZoneCardList v-if="activeTab === 'list'" />
      <AiZoneRoadmap v-else />
    </div>
  </div>
</template>

<style scoped lang="scss">
.ai-zone {
  background-color: var(--o-color-fill1);

  @include respond('>laptop') {
    --layout-content-max-width: 1488px;
  }
}

.zone-banner {

  @include respond('<=pad') {
    height: 240px;
  }

  :deep(.compat-banner__desc) {
    @include text2;
  }
}

.zone-switch {
  display: flex;
  height: 72px;
  overflow: hidden;
  background-color: var(--o-color-fill2);
}

.zone-switch__item.o-btn {
  --btn-height: 72px;
  --btn-radius: 0;
  --btn-padding: 0 24px;
  --btn-color: var(--o-color-info1);
  --btn-color-hover: var(--o-color-primary1);
  --btn-color-active: var(--o-color-primary1);
  --btn-bg-color: var(--o-color-fill2);
  --btn-bg-color-hover: var(--o-color-fill2);
  --btn-bg-color-active: var(--o-color-fill2);
  --btn-bg-image: none;
  --btn-bg-image-hover: none;
  --btn-bg-image-active: none;
  --btn-bd-color: transparent;
  --btn-bd-color-hover: transparent;
  --btn-bd-color-active: transparent;
  --btn-gap: 12px;

  border: 0;
  flex: 0 0 50%;
  min-width: 0;
  gap: 12px;
  font-weight: 400;
  transition: none;
  @include text2;

  &.is-active {
    --btn-color: var(--o-color-white);
    --btn-color-hover: var(--o-color-white);
    --btn-color-active: var(--o-color-white);
    --btn-bg-color: var(--o-color-primary1);
    --btn-bg-color-hover: var(--o-color-primary1);
    --btn-bg-color-active: var(--o-color-primary1);
    --btn-bg-image: linear-gradient(90deg, var(--o-color-primary4) 0%, var(--o-color-primary1) 100%);
    --btn-bg-image-hover: linear-gradient(90deg, var(--o-color-primary4) 0%, var(--o-color-primary1) 100%);
    --btn-bg-image-active: linear-gradient(90deg, var(--o-color-primary4) 0%, var(--o-color-primary1) 100%);
    --btn-bd-color-active: transparent;

    font-weight: 500;
  }

  // 仅 normal/hover/active 三态：按下不改变任何颜色
  &.o-btn-solid:active:not(:hover) {
    color: var(--btn-color);
    border-color: var(--btn-bd-color);
    background-color: var(--btn-bg-color);
    background-image: var(--btn-bg-image);
  }

  &.o-btn-solid:active:hover {
    color: var(--btn-color-hover);
    border-color: var(--btn-bd-color-hover);
    background-color: var(--btn-bg-color-hover);
    background-image: var(--btn-bg-image-hover);
  }
}

.zone-switch__icon {
  flex: none;
  width: 40px;
  height: 40px;
}

.zone-content {
  width: var(--layout-content-max-width);
  max-width: calc(100% - var(--layout-content-padding) * 2);
  margin: 0 auto;
  padding: 40px 0 72px;

  &.is-roadmap {
    padding-top: 32px;
  }
}

@include respond('<=laptop') {
  .zone-switch {
    height: 64px;
  }

  .zone-switch__item.o-btn {
    --btn-height: 64px;

    gap: 8px;
  }

  .zone-switch__icon {
    width: 32px;
    height: 32px;
  }

  .zone-content {
    padding: 32px 0 48px;

    &.is-roadmap {
      padding-top: 24px;
    }
  }
}

@include respond('<=pad_v') {
  .zone-switch {
    height: 56px;
  }

  .zone-switch__item.o-btn {
    --btn-height: 56px;
    --btn-padding: 0 8px;

    gap: 8px;
  }

  .zone-switch__icon {
    width: 24px;
    height: 24px;
  }

  .zone-content {
    padding: 24px 0;

    &.is-roadmap {
      padding-top: 16px;
    }
  }
}
</style>
