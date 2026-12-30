<script setup lang="ts">
import { computed } from 'vue';
import { useData } from 'vitepress';
import { OFloatPoster } from '@opendesign-plus/components';
import { useScreen } from '~@/composables/useScreen';
import { ANNUAL_REPORT_URL } from '~@/shared/config';

import posterImgZhDesktop from '@/assets/category/year/openeuler-year-zh-float.png';
import posterImgZhMobile from '@/assets/category/year/openeuler-year-zh-float-mb.png';
import posterImgEnDesktop from '@/assets/category/year/openeuler-year-en-float.png';
import posterImgEnMobile from '@/assets/category/year/openeuler-year-en-float-mb.png';

const { lePadV } = useScreen();
const { lang } = useData();

const posterImg = computed(() => {
  if (lang.value !== 'zh') {
    return lePadV.value ? posterImgEnMobile : posterImgEnDesktop;
  }
  return lePadV.value ? posterImgZhMobile : posterImgZhDesktop;
});

const posterLink = computed(() =>
  lang.value !== 'zh' ? ANNUAL_REPORT_URL.en : ANNUAL_REPORT_URL.zh,
);
</script>

<template>
  <OFloatPoster
    id="year-poster"
    :img="posterImg"
    :href="posterLink"
    target="_blank"
    close-storage-key="summary-close"
  />
</template>
