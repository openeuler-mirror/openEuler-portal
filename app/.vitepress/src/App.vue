<script setup lang="ts">
import { useData, useRoute, useRouter } from 'vitepress';
import type { Component } from 'vue';
import { computed, nextTick, onMounted, ref, watch } from 'vue';

import zhCn from 'element-plus/es/locale/lang/zh-cn';
import en from 'element-plus/es/locale/lang/en';

import AppHeader from '~@/components/AppHeader.vue';
import AppFooter from '~@/components/AppFooter.vue';
import LayoutBlog from '@/layouts/LayoutBlog.vue';
import LayoutNews from '@/layouts/LayoutNews.vue';
import LayoutShowcase from '@/layouts/LayoutShowcase.vue';
import LayoutMigration from '@/layouts/LayoutMigration.vue';
import LayoutAboutUs from '@/layouts/LayoutAboutUs.vue';
import LayoutAboutUsArchived from '@/layouts/LayoutAboutUsArchived.vue';
import LayoutDownload from './layouts/LayoutDownload.vue';
import LayoutEvent from './layouts/LayoutEvent.vue';
import LayoutSecurity from './layouts/LayoutSecurity.vue';
import LayoutWiki from './layouts/LayoutWiki.vue';
import LayoutFAQ from '@/layouts/LayoutFAQ.vue';
import LayouWhitePaper from '@/layouts/LayouWhitePaper.vue';

import FloatingButton from '~@/components/FloatingButton.vue';
import FloatingButtonEn from '~@/components/FloatingButtonEn.vue';

import AppYear from '@/components/AppYear.vue';

import AppTour from '~@/components/AppTour.vue';

import commonContent from '#content/common';
import { useLocale } from '~@/composables/useLocale';
import {
  OCookieNotice,
  OPlusConfigProvider,
} from '@opendesign-plus/components';
import { useCookieStore } from '~@/stores/common';
import { tryLogin, useTheme } from '@opendesign-plus/composables';
import { queryPermission } from './api/api-login';
import { useUserInfoStore } from './stores/user';

const { changeLocale } = useLocale();
const { frontmatter, lang } = useData();
const router = useRouter();

const elLocale = computed(() => {
  return lang.value === 'zh' ? zhCn : en;
});

// 站点主题：透传给 OPlusConfigProvider，组件库内部（如 header shortcut 的 pictureDark）依赖 inject 的主题值
const { theme: opTheme } = useTheme();
const currentTheme = computed(() => (opTheme?.value as 'light' | 'dark') ?? 'light');

const compMapping: {
  [name: string]: Component;
} = {
  blog: LayoutBlog,
  news: LayoutNews,
  showcase: LayoutShowcase,
  migration: LayoutMigration,
  'about-us': LayoutAboutUs,
  'about-us-archived': LayoutAboutUsArchived,
  download: LayoutDownload,
  event: LayoutEvent,
  security: LayoutSecurity,
  faq: LayoutFAQ,
  wiki: LayoutWiki,
  'white-paper': LayouWhitePaper,
};

const isCustomLayout = computed(() => {
  return (
    !!frontmatter.value.category &&
    commonContent.category.indexOf(frontmatter.value.category) !== -1
  );
});

const comp = computed(() => {
  return compMapping[frontmatter.value.category];
});

// 是否添加footer 边距
const isDocs = computed(() => {
  return (
    frontmatter.value.category === 'migration' ||
    frontmatter.value.category === 'about-us' ||
    frontmatter.value.category === 'wiki'
  );
});

const isReport = computed(() => {
  return frontmatter.value.category === 'report';
});

const isStandalone = computed(() => {
  return frontmatter.value.category === 'html-viewer';
});
// ----------------------------- new ----------------------------

const showNss = computed(() => {
  return !commonContent.nss.some((route) => router?.route?.path?.includes(route));
});

watch(
  () => lang.value,
  () => {
    changeLocale(lang.value);
  },
  {
    immediate: true,
  }
);

 onMounted(async () => {
  const userInfoStore = useUserInfoStore();
  const userInfo = await tryLogin(queryPermission as any);

  if (userInfo) {
    userInfoStore.setGuardAuthClient(userInfo);
  }
});

const COOKIE_DOMAIN = import.meta.env.VITE_COOKIE_DOMAIN;
const cookieStore = useCookieStore();
const cookieRef = ref();
const route = useRoute();
watch(
  () => route.path,
  async () => {
    await nextTick();
    cookieRef.value?.check();
  }
);
</script>

<template>
  <template v-if="!isReport && !isStandalone">
    <OPlusConfigProvider :locale="lang" :theme="currentTheme">
      <AppHeader />
      <el-config-provider :locale="elLocale">
        <main :class="frontmatter.class ? frontmatter.class : ''">
          <component :is="comp" v-if="isCustomLayout"></component>
          <Content v-else />
          <FloatingButton v-if="lang === 'zh' && !isReport && showNss" />
          <FloatingButtonEn v-else-if="!isReport && showNss" />
        </main>
      </el-config-provider>
    </OPlusConfigProvider>
    <OPlusConfigProvider :locale="lang" :theme="currentTheme">
      <OCookieNotice
        ref="cookieRef"
        v-model:visible="cookieStore.isNoticeVisible"
        v-model:analysis-allowed="cookieStore.analysisAllowed"
        community="openEuler"
        :detail-url="`/${lang}/other/cookies`"
        :cookie-domain="COOKIE_DOMAIN"
      />
    </OPlusConfigProvider>
    <AppFooter :class="{ 'is-docs': isDocs }" :lang="lang" />
    <ClientOnly>
      <AppTour />
    </ClientOnly>
  </template>
  <ClientOnly v-else>
    <main class="standalone-main">
      <Content />
    </main>
  </ClientOnly>
  <ClientOnly>
    <AppYear />
  </ClientOnly>
</template>

<style lang="scss" scoped>
// TODO: 导航高度使用变量
#app {
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.o-scroller {
  height: 100vh;
  background-color: var(--o-color-fill1);
  --scrollbar-height: calc(100vh - var(--layout-header-height) * 2 - 10px);
  :deep(.o-scroller-container) {
    scroll-padding-top: var(--layout-header-height);
  }
}

main {
  position: relative;
  min-height: calc(100vh - 259px);
  background-color: var(--o-color-fill1);
  padding-top: 72px;
  &:has(.ai-card-page, .records-page, .report-page) {
    min-height: 0;
  }
  &::after {
    content: '';
    display: table;
  }
  @include respond('<=laptop_s') {
    padding-top: 64px;
  }
  @include respond('<=pad') {
    padding-top: 56px;
  }
  &.download-page {
    @media (max-width: 1100px) {
      overflow: visible;
    }
  }
  &.standalone-main {
    min-height: 100vh;
    padding-top: 0;
  }
}
.is-docs {
  margin-left: 300px;
  @media (max-width: 1100px) {
    margin-left: 0;
  }
}
</style>

<style lang="scss">
main:has(.compatibility-main, .ai-zone, .ai-card-content, .records-content, .scene-content, .report-content) {
  font-family: var(--o-font_family);
}

html .tag.tag--neutral,
html .tag.tag--primary,
html .os-tag {
  --tag-bg-color-hover: var(--tag-bg-color);
}

html[data-o-theme='e.dark'] .tag.tag--neutral,
html.dark .tag.tag--neutral,
html[data-o-theme='e.dark'] .tag.tag--primary,
html.dark .tag.tag--primary,
html[data-o-theme='e.dark'] .os-tag,
html.dark .os-tag {
  --tag-bg-color: var(--o-color-control3-light);
}

html[data-o-theme='e.dark'] .o-collapse-item-expanded .tag.tag--neutral,
html.dark .o-collapse-item-expanded .tag.tag--neutral,
html[data-o-theme='e.dark'] .o-collapse-item-expanded .tag.tag--primary,
html.dark .o-collapse-item-expanded .tag.tag--primary {
  --tag-bg-color: var(--o-color-control2-light);
}

html:not(.dark):not([data-o-theme='e.dark']) tr:hover .tag.tag--neutral,
html:not(.dark):not([data-o-theme='e.dark']) tr:hover .tag.tag--primary,
html:not(.dark):not([data-o-theme='e.dark']) tr:hover .os-tag,
html:not(.dark):not([data-o-theme='e.dark']) .o-table-highlight .tag.tag--neutral,
html:not(.dark):not([data-o-theme='e.dark']) .o-table-highlight .tag.tag--primary,
html:not(.dark):not([data-o-theme='e.dark']) .o-table-highlight .os-tag,
html[data-o-theme='e.light'] tr:hover .tag.tag--neutral,
html[data-o-theme='e.light'] tr:hover .tag.tag--primary,
html[data-o-theme='e.light'] tr:hover .os-tag,
html[data-o-theme='e.light'] .o-table-highlight .tag.tag--neutral,
html[data-o-theme='e.light'] .o-table-highlight .tag.tag--primary,
html[data-o-theme='e.light'] .o-table-highlight .os-tag {
  --tag-bg-color: var(--o-color-control3-light);
}

html:not(.dark):not([data-o-theme='e.dark']) .o-collapse-item:not(.o-collapse-item-expanded) .o-collapse-item-header:hover .tag.tag--neutral,
html:not(.dark):not([data-o-theme='e.dark']) .o-collapse-item:not(.o-collapse-item-expanded) .o-collapse-item-header:hover .tag.tag--primary,
html[data-o-theme='e.light'] .o-collapse-item:not(.o-collapse-item-expanded) .o-collapse-item-header:hover .tag.tag--neutral,
html[data-o-theme='e.light'] .o-collapse-item:not(.o-collapse-item-expanded) .o-collapse-item-header:hover .tag.tag--primary {
  --tag-bg-color: var(--o-color-control3-light);
}

#app {
  --layout-content-max-width: 1544px;
  --layout-content-padding: 64px;
  --layout-header-height: 72px;

  @include respond('<=laptop_s') {
    --layout-content-max-width: 100%;
    --layout-content-padding: 40px;
    --layout-header-height: 64px;
  }

  @include respond('<=pad') {
    --layout-content-padding: 32px;
    --layout-header-height: 56px;
  }

  @include respond('phone') {
    --layout-content-padding: 24px;
  }
}
</style>
