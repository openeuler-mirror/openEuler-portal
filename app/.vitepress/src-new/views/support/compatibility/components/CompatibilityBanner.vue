<script lang="ts" setup>
import { computed } from 'vue';
import { OBreadcrumb, OBreadcrumbItem } from '@opensig/opendesign';

import homeBanner from '~@/assets/category/compatibility/compatibility-list-banner.png';
import homeBannerWebp from '~@/assets/category/compatibility/compatibility-list-banner.webp';
import innerBanner from '~@/assets/category/compatibility/compatibility-inner-banner.png';
import innerBannerWebp from '~@/assets/category/compatibility/compatibility-inner-banner.webp';

interface CompatibilityBannerCrumbT {
  label: string;
  href?: string;
}

interface CompatibilityBannerPropsT {
  variant: 'home' | 'page';
  title: string;
  desc?: string;
  breadcrumb?: CompatibilityBannerCrumbT[];
}

const props = withDefaults(defineProps<CompatibilityBannerPropsT>(), {
  desc: '',
  breadcrumb: () => [],
});

const background = computed(() =>
  props.variant === 'home'
    ? { png: homeBanner, webp: homeBannerWebp }
    : { png: innerBanner, webp: innerBannerWebp }
);
</script>

<template>
  <div class="compat-banner" :class="`is-${props.variant}`">
    <picture class="compat-banner__picture">
      <source :srcset="background.webp" type="image/webp" />
      <img class="compat-banner__bg" :src="background.png" alt="" />
    </picture>
    <div class="compat-banner__inner">
      <OBreadcrumb v-if="props.breadcrumb.length" class="compat-banner__breadcrumb">
        <OBreadcrumbItem
          v-for="item in props.breadcrumb"
          :key="item.label"
          :href="item.href"
        >
          {{ item.label }}
        </OBreadcrumbItem>
      </OBreadcrumb>
      <h1 class="compat-banner__title">{{ props.title }}</h1>
      <p v-if="props.desc" class="compat-banner__desc">{{ props.desc }}</p>
      <div v-if="$slots.default" class="compat-banner__extra">
        <slot></slot>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.compat-banner {
  position: relative;
  width: 100%;
  height: 280px;
  overflow: hidden;
  background-color: var(--o-color-fill2);

  @include respond('<=laptop') {
    height: 240px;
  }

  @include respond('<=pad') {
    height: 200px;

    &.is-page .compat-banner__inner {
      padding-top: 24px;
    }

    &.is-page .compat-banner__title {
      margin-top: 24px;
    }
  }

  @include respond('phone') {
    height: 184px;
  }

  .compat-banner__picture {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .compat-banner__bg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 50% 50%;
    user-select: none;
  }

  .compat-banner__inner {
    position: relative;
    z-index: 1;
    display: flex;
    flex-direction: column;
    width: var(--layout-content-max-width);
    max-width: calc(100% - var(--layout-content-padding) * 2);
    height: 100%;
    margin: 0 auto;
    box-sizing: border-box;
  }

  &.is-home {
    overflow: visible;
    background-color: var(--o-color-primary4-light);
  }

  &.is-home .compat-banner__inner {
    justify-content: center;
  }

  &.is-page .compat-banner__inner {
    padding-top: 32px;
  }

  .compat-banner__breadcrumb {
    :deep(.o-breadcrumb-item:last-child .o-breadcrumb-item-label) {
      font-weight: 500;
    }
  }

  .compat-banner__title {
    color: var(--o-color-info1);
    font-weight: 600;
    @include display2;
  }

  &.is-page .compat-banner__title {
    margin-top: var(--compat-banner-title-gap, 36px);
  }

  .compat-banner__desc {
    max-width: var(--compat-banner-desc-width, none);
    margin-top: 8px;
    color: var(--o-color-info1);
    @include text1;
  }

  .compat-banner__extra {
    margin-top: 12px;
  }

  @include respond('<=pad') {
    .compat-banner__bg {
      object-position: 65% 50%;
    }
  }

  html.dark & .compat-banner__bg {
    filter: brightness(0.8) grayscale(0.2) contrast(1.2);
  }

  html.dark & .compat-banner__title,
  html.dark & .compat-banner__desc {
    color: var(--o-color-black);
  }

  html.dark & .compat-banner__breadcrumb {
    --breadcrumb-color: color-mix(in srgb, var(--o-color-black) 60%, transparent);
    --breadcrumb-color-hover: var(--o-color-black);
    --breadcrumb-color-active: var(--o-color-black);
    --breadcrumb-color-selected: var(--o-color-primary1);
  }
}
</style>
