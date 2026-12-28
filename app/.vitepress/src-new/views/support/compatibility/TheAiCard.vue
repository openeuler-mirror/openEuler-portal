<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  OBreadcrumb,
  OBreadcrumbItem,
  OLink,
  OSkeleton,
  OSkeletonText,
  OTab,
  OTabPane,
} from '@opensig/opendesign';

import ResultEmpty from '~@/components/ResultEmpty.vue';

import AiCardPicker from '~@/views/support/compatibility/ai-zone/components/AiCardPicker.vue';
import AiCardOsFilter from '~@/views/support/compatibility/ai-zone/components/AiCardOsFilter.vue';
import AiCardDriverTab from '~@/views/support/compatibility/ai-zone/components/AiCardDriverTab.vue';
import AiCardFrameworkTab from '~@/views/support/compatibility/ai-zone/components/AiCardFrameworkTab.vue';
import AiCardDeployTab from '~@/views/support/compatibility/ai-zone/components/AiCardDeployTab.vue';
import AiCardSceneTab from '~@/views/support/compatibility/ai-zone/components/AiCardSceneTab.vue';
import AiCardSpecCard from '~@/views/support/compatibility/ai-zone/components/AiCardSpecCard.vue';

import { getAiCardDetail } from '~@/api/api-ai-zone';
import type { AiCardDetailT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { useQueryParam } from '~@/composables/useQueryParam';
import { buildAiCardHref } from '~@/utils/ai-zone';

const { locale, t } = useLocale();

type TabIdT = 'driver' | 'framework' | 'deploy' | 'scene';

const TAB_IDS: TabIdT[] = ['driver', 'framework', 'deploy', 'scene'];

const { value: cardId } = useQueryParam('id');
const { value: tabParam } = useQueryParam('tab');

const activeTab = ref<TabIdT>('driver');
const osFilter = ref('all');
const deployFramework = ref('all');
const deployFrameworkName = ref('');
const detail = ref<AiCardDetailT | null>(null);
const loading = ref(false);

const resetView = () => {
  activeTab.value = TAB_IDS.includes(tabParam.value as TabIdT)
    ? (tabParam.value as TabIdT)
    : 'driver';
  osFilter.value = 'all';
  deployFramework.value = 'all';
  deployFrameworkName.value = '';
};

watch([cardId, tabParam], resetView);

let requestSeq = 0;

const fetchDetail = async () => {
  if (!cardId.value) {
    detail.value = null;
    return;
  }
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const res = await getAiCardDetail(cardId.value, locale.value);
    if (seq !== requestSeq) return;
    detail.value = res ?? null;
  } catch {
    if (seq === requestSeq) {
      detail.value = null;
    }
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch([cardId, locale], fetchDetail, { immediate: true });

const osOptions = computed(() => detail.value?.osVersions ?? []);

const recordHref = computed(() =>
  buildAiCardHref({ locale: locale.value, id: detail.value?.id, path: 'records' })
);

const tabs = computed(() => [
  {
    id: 'driver' as const,
    label: t('compatibility.aiCardTabDriver'),
    count: detail.value?.tabCounts?.drivers ?? 0,
  },
  {
    id: 'framework' as const,
    label: t('compatibility.aiCardTabFramework'),
    count: detail.value?.tabCounts?.frameworks ?? 0,
  },
  {
    id: 'deploy' as const,
    label: t('compatibility.aiCardTabDeploy'),
    count: detail.value?.tabCounts?.deployments ?? 0,
  },
  {
    id: 'scene' as const,
    label: t('compatibility.aiCardTabScene'),
    count: detail.value?.tabCounts?.scenes ?? 0,
  },
]);

const showDeployFor = (frameworkId: string, frameworkName: string) => {
  deployFramework.value = frameworkId;
  deployFrameworkName.value = frameworkName;
  activeTab.value = 'deploy';
  osFilter.value = 'all';
};

const onTabChange = (value: string | number) => {
  if (value === 'deploy') osFilter.value = 'all';
};
</script>

<template>
  <div v-if="detail" class="ai-card-page">
    <div class="ai-card-content">
      <OBreadcrumb class="card-breadcrumb">
        <OBreadcrumbItem :href="`/${locale}/compatibility/`">
          {{ t('compatibility.title') }}
        </OBreadcrumbItem>
        <OBreadcrumbItem :href="`/${locale}/compatibility/ai/`">
          {{ t('compatibility.aiZoneTitle') }}
        </OBreadcrumbItem>
        <OBreadcrumbItem>{{ detail.model }}</OBreadcrumbItem>
      </OBreadcrumb>

      <h1 class="card-title">
        {{ detail.model }}
      </h1>

      <AiCardSpecCard :detail="detail" :record-href="recordHref" />

      <OTab
        v-model="activeTab"
        variant="text"
        class="card-tabs"
        :class="{ 'card-tabs--deploy': activeTab === 'deploy' }"
        @change="onTabChange"
      >
        <OTabPane v-for="tab in tabs" :key="tab.id" :value="tab.id">
          <template #nav>
            <span class="tab-label">{{ tab.label }}</span>
            <span class="tab-count">{{ tab.count }}</span>
          </template>

          <template v-if="tab.id === 'driver'">
            <AiCardOsFilter v-model="osFilter" :options="osOptions" />
            <AiCardDriverTab :card-id="detail.id" :os-filter="osFilter" />
          </template>
          <template v-else-if="tab.id === 'framework'">
            <AiCardOsFilter v-model="osFilter" :options="osOptions" />
            <AiCardFrameworkTab
              :card-id="detail.id"
              :os-filter="osFilter"
              @show-deploy="showDeployFor"
            />
          </template>
          <AiCardDeployTab
            v-else-if="tab.id === 'deploy'"
            :card-id="detail.id"
            :framework="deployFramework"
            :framework-name="deployFrameworkName"
            @update:framework="deployFramework = 'all'; deployFrameworkName = ''"
          />
          <AiCardSceneTab v-else :card-id="detail.id" />
        </OTabPane>
      </OTab>
    </div>
  </div>

  <AiCardPicker v-else-if="!cardId" />

  <div v-else-if="loading" class="ai-card-content" aria-busy="true">
    <OSkeleton animation class="card-skeleton">
      <template #template>
        <OSkeletonText class="card-skeleton__crumb" :rows="1" />
        <OSkeletonText class="card-skeleton__title" :rows="1" />
        <OSkeletonText class="card-skeleton__summary" :rows="3" />
        <OSkeletonText class="card-skeleton__tabs" :rows="1" />
        <OSkeletonText class="card-skeleton__body" :rows="6" />
      </template>
    </OSkeleton>
  </div>

  <div v-else class="ai-card-content not-found">
    <ResultEmpty :description="t('compatibility.aiCardNotFound')" />
    <div class="not-found-action">
      <OLink :href="`/${locale}/compatibility/ai/`" color="primary" :hover-underline="false">
        {{ t('compatibility.aiCardBackList') }}
      </OLink>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ai-card-page {
  padding: 32px 0 72px;
  background-color: var(--o-color-fill1);

  @include respond('>laptop') {
    --layout-content-max-width: 1488px;
  }
}

.ai-card-content {
  width: var(--layout-content-max-width);
  max-width: calc(100% - var(--layout-content-padding) * 2);
  margin: 0 auto;
}

.card-breadcrumb {
  :deep(.o-breadcrumb-item:last-child .o-breadcrumb-item-label) {
    color: var(--o-color-primary1);
    font-weight: 500;
  }
}

.card-title {
  margin-top: 32px;
  color: var(--o-color-info1);
  font-weight: 600;
  @include h1;
}

.card-tabs {
  --tab-nav-gap: 40px;
  --tab-nav-justify: flex-start;

  margin-top: 32px;

  :deep(.o-tab-nav) {
    padding: 2px 0 18px;
  }

  :deep(.o-tab-body) {
    margin-top: 24px;
  }

  :deep(.o-tab-pane) {
    padding-top: 0;
  }
}

.card-tabs--deploy {
  :deep(.o-tab-body) {
    margin-top: 32px;
  }
}

.tab-label {
  font-weight: inherit;
  @include h4;
}

.tab-count {
  display: inline-flex;
  height: 20px;
  min-width: 0;
  align-items: center;
  justify-content: center;
  margin-left: 8px;
  padding: 0 8px;
  border-radius: var(--o-radius-xs);
  color: var(--o-color-info1);
  background-color: var(--o-color-control1-light);
  font-weight: 400;
  @include tip2;
}

.card-tabs :deep(.o-tab-nav-active) .tab-count {
  background-color: var(--o-color-control3-light);
}

html[data-o-theme='e.dark'] .tab-count,
html.dark .tab-count,
html[data-o-theme='e.dark'] .card-tabs :deep(.o-tab-nav-active) .tab-count,
html.dark .card-tabs :deep(.o-tab-nav-active) .tab-count {
  background-color: var(--o-color-control2-light);
}

.card-skeleton {
  --skeleton-item-gap: 16px;

  .card-skeleton__crumb {
    width: 280px;
    height: 20px;
  }

  .card-skeleton__title {
    width: 240px;
    height: 40px;
  }

  .card-skeleton__summary {
    height: 140px;
  }

  .card-skeleton__tabs {
    width: 100%;
    height: 48px;
  }

  .card-skeleton__body {
    height: 320px;
  }
}

.not-found {
  padding: 32px 0 72px;
}

.not-found-action {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

@include respond('<=laptop') {
  .ai-card-page {
    padding: 24px 0 48px;
  }

  .card-title {
    margin-top: 20px;
  }

  .card-tabs {
    --tab-nav-gap: 24px;

    margin-top: 24px;
  }
}

@include respond('<=pad_v') {
  .ai-card-page {
    padding: 16px 0 32px;
  }

  .card-breadcrumb {
    display: none;
  }

  .card-title {
    margin-top: 0;
  }

  .card-tabs {
    --tab-nav-gap: 16px;

    margin-top: 16px;

    :deep(.o-tab-nav) {
      padding: 0 0 4px;
    }

    :deep(.o-tab-navs-container) {
      overflow-x: auto;
      overflow-y: hidden;
      scrollbar-width: none;
      -webkit-overflow-scrolling: touch;
    }

    :deep(.o-tab-navs-container::-webkit-scrollbar) {
      display: none;
    }
  }

  .tab-label {
    @include text1;
  }

  .tab-count {
    height: 18px;
    margin-left: 4px;
    padding: 0 5px;
    @include tip2;
  }

  .card-tabs--deploy {
    :deep(.o-tab-body) {
      margin-top: 24px;
    }
  }
}
</style>
