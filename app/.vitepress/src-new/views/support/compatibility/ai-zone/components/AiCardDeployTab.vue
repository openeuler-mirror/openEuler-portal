<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  OCollapse,
  OCollapseItem,
  OIcon,
  OInput,
  OLink,
  OPagination,
  OSkeleton,
  OSkeletonText,
  OTag,
  OToggle,
} from '@opensig/opendesign';

import IconClose from '~icons/app-new/icon-close.svg';
import IconExternalLink from '~icons/app-new/icon-external-link.svg';
import IconSearch from '~icons/app-new/icon-search.svg';

import { getAiCardDeployments } from '~@/api/api-ai-zone';
import type { AiDeployCommandResT, AiDeploymentSeriesT } from '~@/@types/type-ai-zone-api';
import AiDeployGroup from '~@/views/support/compatibility/ai-zone/components/AiDeployGroup.vue';

import { useLocale } from '~@/composables/useLocale';
import { useScreen } from '~@/composables/useScreen';
import { buildAiCardHref, extractAiParam } from '~@/utils/ai-zone';

const props = defineProps<{
  cardId: string;
  framework: string;
  frameworkName?: string;
}>();
const emit = defineEmits<{ (e: 'update:framework'): void }>();

const { locale, t } = useLocale();
const { lePadV } = useScreen();

const PAGE_SIZES = [10, 20, 50];

const groups = ref<AiDeploymentSeriesT[]>([]);
const loading = ref(false);
const expanded = ref<string[]>([]);
const keyword = ref('');
const page = ref(1);
const pageSize = ref(10);

const filteredGroups = computed(() => {
  const query = keyword.value.trim().toLowerCase();
  if (!query) return groups.value;
  return groups.value.filter((group) => group.name.toLowerCase().includes(query));
});
const total = computed(() => filteredGroups.value.length);

const filteredDeployPlanCount = computed(() => {
  const guides = new Set<string>();
  const collect = (bundle: AiDeployCommandResT | null | undefined) => {
    if (!bundle) return;
    Object.values(bundle.byOs).forEach((byMode) => {
      [byMode.image, byMode.bare].forEach((byScene) => {
        Object.values(byScene).forEach((guide) => {
          if (guide) guides.add(guide);
        });
      });
    });
  };
  filteredGroups.value.forEach((group) => {
    group.sizes.forEach((size) => {
      size.infer.forEach((framework) => {
        framework.quants.forEach((quant) => collect(quant.commands));
      });
      size.train.forEach((framework) => collect(framework.commands));
    });
  });
  return guides.size;
});

const pagedGroups = computed(() =>
  filteredGroups.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value)
);

const rowParams = (group: AiDeploymentSeriesT) => {
  if (group.paramsSummary) return group.paramsSummary;
  const values = group.sizes
    .map((item) => extractAiParam(item.modelId) || extractAiParam(group.name))
    .filter(Boolean);
  return [...new Set(values)].join('/') || '—';
};

const reportHref = (seriesId: string) =>
  buildAiCardHref({
    locale: locale.value,
    id: props.cardId,
    path: 'report',
    series: seriesId,
  });

let requestSeq = 0;

const fetchDeployments = async () => {
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const res = await getAiCardDeployments(props.cardId, locale.value, {
      framework: props.framework === 'all' ? undefined : props.framework,
    });
    if (seq !== requestSeq) return;
    groups.value = res?.items ?? [];
    page.value = 1;
    expanded.value = [];
  } catch {
    if (seq === requestSeq) groups.value = [];
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch([() => props.cardId, () => props.framework, locale], fetchDeployments, { immediate: true });

watch(keyword, () => {
  page.value = 1;
  expanded.value = [];
});

const onPageChange = (value: { page: number; pageSize: number }) => {
  const sizeChanged = value.pageSize !== pageSize.value;
  pageSize.value = value.pageSize;
  page.value = sizeChanged ? 1 : value.page;
  expanded.value = [];
};
</script>

<template>
  <div class="deploy-page">
    <div class="deploy-toolbar">
      <div class="deploy-toolbar__meta">
        <i18n-t
          keypath="compatibility.aiCardDeploySummary"
          tag="span"
          class="deploy-toolbar__count"
        >
          <template #models>
            <strong class="deploy-toolbar__num">{{ total }}</strong>
          </template>
          <template #plans>
            <strong class="deploy-toolbar__num">{{ filteredDeployPlanCount }}</strong>
          </template>
        </i18n-t>
        <OToggle
          v-if="framework !== 'all'"
          class="deploy-toolbar__framework"
          @click="emit('update:framework')"
        >
          {{ frameworkName || framework }}
          <OIcon class="deploy-toolbar__close" @click.stop="emit('update:framework')">
            <IconClose />
          </OIcon>
        </OToggle>
      </div>
      <OInput
        v-model="keyword"
        class="deploy-search"
        :placeholder="t('compatibility.aiCardDeploySearch')"
        clearable
      >
        <template #prefix>
          <OIcon><IconSearch /></OIcon>
        </template>
      </OInput>
    </div>

    <div class="deploy-table">
      <div class="deploy-head">
        <span>{{ t('compatibility.aiCardModel') }}</span>
        <span>{{ t('compatibility.aiCardParams') }}</span>
        <span>{{ t('compatibility.aiCardRecQuant') }}</span>
        <span>{{ t('compatibility.aiCardFrameworks') }}</span>
        <span>{{ t('compatibility.aiCardReportColumn') }}</span>
      </div>

    <div v-if="loading" class="deploy-loading" aria-busy="true">
      <OSkeleton animation class="deploy-skeleton">
        <template #template>
          <OSkeletonText
            v-for="row in 4"
            :key="row"
            class="deploy-skeleton__row"
            :rows="1"
          />
        </template>
      </OSkeleton>
    </div>

    <OCollapse v-else-if="pagedGroups.length" v-model="expanded" accordion class="deploy-list">
      <OCollapseItem
        v-for="group in pagedGroups"
        :key="group.seriesId"
        :value="group.seriesId"
        class="deploy-item"
      >
        <template #title>
          <div class="deploy-row">
            <span class="cell-main">{{ group.name }}</span>
            <span>
              <OTag
                v-if="rowParams(group) !== '—'"
                class="tag tag--neutral param-tag"
                :title="rowParams(group)"
              >
                {{ rowParams(group) }}
              </OTag>
              <span v-else class="cell-none">—</span>
            </span>
            <span>
              <OTag v-if="group.recommendedQuant" class="tag tag--success">
                {{ t('compatibility.aiCardRecQuant') }} {{ group.recommendedQuant.name }}
              </OTag>
              <span v-else class="cell-none">—</span>
            </span>
            <span class="cell-sub">
              {{ group.inferFrameworkCount }}{{ t('compatibility.aiCardInferCount') }} ·
              {{ group.trainFrameworkCount }}{{ t('compatibility.aiCardTrainCount') }}
            </span>
            <span class="cell-action">
              <OLink
                v-if="group.report"
                class="report-link"
                color="primary"
                :href="reportHref(group.seriesId)"
                target="_blank"
                rel="noopener noreferrer"
                :hover-underline="false"
              >
                {{ t('compatibility.aiCardViewReport') }}<IconExternalLink class="report-link__icon" />
              </OLink>
              <span v-else class="cell-none">{{ t('compatibility.aiCardNoReport') }}</span>
            </span>
          </div>
        </template>

        <AiDeployGroup v-if="expanded.includes(group.seriesId)" :series="group" />
      </OCollapseItem>
    </OCollapse>

    <p v-else class="empty-note">{{ t('compatibility.aiCardNoModels') }}</p>

      <div v-if="total > pageSize" class="pagination">
        <OPagination
          :total="total"
          :page="page"
          :page-size="pageSize"
          :page-sizes="PAGE_SIZES"
          :layout="['total', 'pagesize', 'pager', 'jumper']"
          :show-more="false"
          :simple="lePadV"
          @change="onPageChange"
        />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.deploy-page {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.deploy-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}

.deploy-search {
  --_box-height: 40px;

  width: 472px;
  max-width: 100%;

  :deep(.o_box-main) {
    padding-left: 15px;
    border-color: var(--o-color-control1);
  }

  :deep(.o_box-main:hover) {
    border-color: var(--o-color-primary1);
  }

  :deep(.o_input) {
    @include text1;
  }

  :deep(.o-icon) {
    font-size: 24px;
  }
}

.deploy-toolbar__meta {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--o-color-info3);
  @include text1;
}

.deploy-toolbar__count {
  white-space: nowrap;
}

.deploy-toolbar__num {
  color: var(--o-color-info1);
  font-weight: 600;
}

.deploy-toolbar__framework.o-toggle {
  --toggle-size: 32px;
  --toggle-padding: 0 16px;
  --toggle-radius: var(--o-radius-xs);
  --toggle-color: var(--o-color-info1);
  --toggle-color-hover: var(--o-color-info1);
  --toggle-color-active: var(--o-color-info1);
  --toggle-bg-color: var(--o-color-control2-light);
  --toggle-bg-color-hover: var(--o-color-control3-light);
  --toggle-bg-color-active: var(--o-color-control3-light);
  --toggle-bd-color: transparent;
  --toggle-bd-color-hover: transparent;
  --toggle-bd-color-active: transparent;

  color: var(--o-color-info1);
  @include text1;
}

.deploy-toolbar__close {
  margin-left: 4px;
  color: var(--o-color-info1);
  font-size: 24px;
  opacity: 0.8;
}

.deploy-table {
  --deploy-col-model: 24%;
  --deploy-col-params: 18.2%;
  --deploy-col-quant: 18.2%;
  --deploy-col-frameworks: 18.2%;
  --deploy-col-report: 21.4%;

  background-color: var(--o-color-control5);
  border-radius: var(--o-radius-xs);
}

.deploy-head {
  display: grid;
  grid-template-columns:
    var(--deploy-col-model)
    var(--deploy-col-params)
    var(--deploy-col-quant)
    var(--deploy-col-frameworks)
    var(--deploy-col-report);
  align-items: center;
  height: 52px;
  padding: 0 32px 0 72px;
  margin-bottom: 0;
  color: var(--o-color-info1);
  box-shadow: inset 0 -1px 0 var(--o-color-primary1);
  font-weight: 600;
  @include text1;
}

.deploy-list {
  --collapse-padding: 0;
  --collapse-radius: 0;
  --collapse-bg-color: var(--o-color-fill2);

  :deep(.o-collapse-item) {
    border-bottom: 1px solid var(--o-color-control4);
    box-shadow: none;
  }

  :deep(.o-collapse-item:last-child) {
    border-bottom: 0;
  }

  :deep(.o-collapse-item-header) {
    position: relative;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    gap: 0;
    height: 52px;
    padding: 0 32px 0 72px;
  }

  :deep(.o-collapse-item:not(.o-collapse-item-expanded) .o-collapse-item-header:hover) {
    background-color: var(--o-color-control2-light);
  }

  :deep(.o-collapse-item-title) {
    flex: 1;
    min-width: 0;
    overflow: visible;
    white-space: normal;
  }

  :deep(.o-collapse-item-icon) {
    position: absolute;
    top: 14px;
    left: 32px;
    display: flex;
    align-items: center;
    width: 24px;
    height: 24px;
    margin-top: 0;
  }

  :deep(.o-collapse-item-expanded .o-collapse-item-title) {
    font-weight: 400;
  }

  :deep(.o-collapse-item-expanded .o-collapse-item-header) {
    height: 52px;
    background-color: var(--o-color-control3-light);
  }

  :deep(.o-collapse-item-icon) {
    color: var(--o-color-info1);
    font-size: 24px;
  }

  :deep(.o-collapse-item-body) {
    margin-bottom: 0;
  }
}

.deploy-row {
  display: grid;
  grid-template-columns:
    var(--deploy-col-model)
    var(--deploy-col-params)
    var(--deploy-col-quant)
    var(--deploy-col-frameworks)
    var(--deploy-col-report);
  align-items: center;
  width: 100%;
}

.deploy-row > span {
  display: flex;
  align-items: center;
  min-width: 0;
  padding-right: 32px;

  &:first-child {
    padding-left: 0;
  }

  &:nth-child(2),
  &:nth-child(3) {
    padding-left: 0;
  }

  &:nth-child(2) {
    overflow: hidden;
  }
}

.cell-main {
  color: var(--o-color-info1);
  font-weight: 400;
  @include text1;
}

.cell-sub {
  color: var(--o-color-info1);
  @include text1;
}

.cell-none {
  color: var(--o-color-info3);
  @include text1;
}

.cell-action {
  justify-content: flex-start;
}

.report-link {
  display: inline-flex;
  align-items: center;
  color: var(--o-color-primary1);
  font-size: 14px;
  line-height: 22px;
  text-decoration: none;

  &:hover {
    color: var(--o-color-primary2);
  }
}

.report-link__icon {
  width: 20px;
  height: 20px;
  margin-left: 4px;
}

.param-tag {
  max-width: 100%;
  min-width: 0;
  overflow: hidden;

  :deep(.o-tag-label) {
    display: block;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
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

  &.tag--success {
    --tag-bg-color: var(--o-color-success4-light);
    --tag-color: var(--o-color-success3);
  }
}

.empty-note {
  padding: 48px 24px;
  color: var(--o-color-info3);
  text-align: center;
  @include text1;
}

.deploy-loading {
  min-height: 200px;
  padding: 16px 32px;
}

.deploy-skeleton {
  --skeleton-item-gap: 12px;
  display: flex;
  flex-direction: column;
  gap: 12px;

  .deploy-skeleton__row {
    height: 48px;
  }
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 24px 32px;
}

@include respond('<=laptop') {
  .deploy-toolbar {
    gap: 16px;
  }

  .deploy-head {
    padding: 0 16px 0 48px;
  }

  .deploy-list :deep(.o-collapse-item-header) {
    padding: 0 16px 0 48px;
  }

  .deploy-list :deep(.o-collapse-item-icon) {
    left: 16px;
  }

  .pagination {
    padding: 16px;
  }
}

@include respond('<=pad_v') {
  .deploy-toolbar {
    align-items: stretch;
    flex-direction: column;
    gap: 12px;
  }

  .deploy-search {
    width: 100%;
  }

  .deploy-toolbar__meta {
    justify-content: space-between;
  }

  .deploy-head {
    display: none;
  }

  .deploy-list :deep(.o-collapse-item-header),
  .deploy-list :deep(.o-collapse-item-expanded .o-collapse-item-header) {
    height: auto;
    min-height: 52px;
    padding: 16px;
  }

  .deploy-list :deep(.o-collapse-item-icon) {
    top: 16px;
    left: 16px;
    margin-top: 0;
  }

  .deploy-row {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .deploy-row > span {
    padding-right: 0;

    &:first-child {
      padding-left: 55px;
    }

    &:nth-child(2),
    &:nth-child(3) {
      display: none;
    }
  }
}
</style>
