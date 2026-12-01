<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { OButton, OLink, OPagination, OTable, OTag } from '@opensig/opendesign';

import AiZoneFilter from '~@/views/support/compatibility/ai-zone/components/AiZoneFilter.vue';
import AiZoneCardCollapse from '~@/views/support/compatibility/ai-zone/components/AiZoneCardCollapse.vue';

import { getAiZoneCards, getAiZoneMeta } from '~@/api/api-ai-zone';
import type { AiZoneCardT, AiZoneMetaT } from '~@/@types/type-ai-zone-api';

import { useDebounceSearch } from '~@/composables/useDebounceSearch';
import { useLocale } from '~@/composables/useLocale';
import { useScreen } from '~@/composables/useScreen';
import { buildAiCardHref, normalizeAiOsVersions } from '~@/utils/ai-zone';

const { locale, t } = useLocale();
const { lePadV, lePad } = useScreen();

const FETCH_PAGE_SIZE = 50;

const meta = ref<AiZoneMetaT>({
  osVersions: [],
  pageSizeOptions: [10, 20, 50],
  frameworks: [],
  sceneGroups: [],
});
const baseCards = ref<AiZoneCardT[]>([]);
const scopedCards = ref<AiZoneCardT[]>([]);
const osSeries = ref('all');
const frameworkId = ref('all');
const keyword = ref('');
const queryKeyword = ref('');
const page = ref(1);
const pageSize = ref(10);
const loading = ref(false);
const mounted = ref(false);

const osSeriesOptions = computed(() => {
  const labels = new Set<string>();
  baseCards.value.forEach((card) => {
    normalizeAiOsVersions(card.osVersionsShort).forEach((item) => {
      labels.add(`openEuler ${item}`);
    });
  });
  return [...labels].sort((a, b) => a.localeCompare(b));
});
const frameworkOptions = computed(() => meta.value.frameworks ?? []);
const pageSizeOptions = computed(() =>
  meta.value.pageSizeOptions?.length ? meta.value.pageSizeOptions : [10, 20, 50]
);
const osMatched = (card: AiZoneCardT) => {
  if (osSeries.value === 'all') return true;
  const selected = osSeries.value.replace(/^openEuler\s+/, '');
  return normalizeAiOsVersions(card.osVersionsShort).includes(selected);
};

const cardSearchText = (card: AiZoneCardT) => {
  const labels = normalizeAiOsVersions(card.osVersionsShort);
  const parts = [card.model, card.vendor, card.chip, ...card.osVersionsShort, ...labels];
  labels.forEach((label) => {
    parts.push(`openEuler ${label}`, label.replace(' LTS', ''));
  });
  return parts.join(' ').toLowerCase();
};

const filteredCards = computed(() => {
  const kw = queryKeyword.value.trim().toLowerCase();
  return scopedCards.value.filter(
    (card) => osMatched(card) && (!kw || cardSearchText(card).includes(kw))
  );
});
const total = computed(() => filteredCards.value.length);
const pagedCards = computed(() => {
  const start = (page.value - 1) * pageSize.value;
  return filteredCards.value.slice(start, start + pageSize.value);
});

const tableWrap = ref<HTMLElement | null>(null);
const rowHeight = ref(48);
const tableShadowHeight = ref(0);
const hasOverflow = ref(false);
let resizeObserver: ResizeObserver | null = null;
let lastWidth = 0;

/** 内联文本按行高向上取整，避免换行后的墨迹高度小于实际行盒。 */
const childBoxHeight = (child: Element) => {
  const height = child.getBoundingClientRect().height;
  const style = getComputedStyle(child);
  if (style.display !== 'inline') return height;
  const lineHeight = parseFloat(style.lineHeight) || 24;
  return Math.ceil(height / lineHeight) * lineHeight;
};

/** 同一行有内容换行时，当前页所有行统一为该高度。 */
const measureRowHeight = () => {
  const wrap = tableWrap.value;
  if (!wrap) return;
  const scroller = wrap.querySelector<HTMLElement>('.o-table-wrap');
  hasOverflow.value = !!scroller && scroller.scrollWidth > scroller.clientWidth + 1;
  const rows = Array.from(wrap.querySelectorAll<HTMLElement>('tbody tr'));
  const cells = Array.from(wrap.querySelectorAll<HTMLElement>('tbody td'));
  if (!cells.length) return;
  const max = cells.reduce((height, td) => {
    const lineHeight = parseFloat(getComputedStyle(td).lineHeight) || 24;
    const content = Array.from(td.children).reduce(
      (cellHeight, child) => Math.max(cellHeight, childBoxHeight(child)),
      lineHeight
    );
    return Math.max(height, Math.ceil(content + 24));
  }, 48);
  rowHeight.value = max;
  tableShadowHeight.value = 48 + rows.length * max;
};

watch([pagedCards, loading], () => nextTick(measureRowHeight));

/** 到达水平边缘时拦截横向滚轮，禁止触控板继续产生弹性回弹。 */
const onTableWheel = (event: WheelEvent) => {
  const wrap = tableWrap.value;
  if (!wrap || Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
  const scroller = wrap.querySelector<HTMLElement>('.o-table-wrap');
  if (!scroller) return;
  const max = scroller.scrollWidth - scroller.clientWidth;
  const atStart = scroller.scrollLeft <= 0 && event.deltaX < 0;
  const atEnd = scroller.scrollLeft >= max && event.deltaX > 0;
  if (atStart || atEnd) event.preventDefault();
};

onMounted(() => {
  const wrap = tableWrap.value;
  if (!wrap) return;
  wrap.addEventListener('wheel', onTableWheel, { passive: false });
  if (typeof ResizeObserver === 'undefined') return;
  lastWidth = wrap.clientWidth;
  resizeObserver = new ResizeObserver(() => {
    if (wrap.clientWidth === lastWidth) return;
    lastWidth = wrap.clientWidth;
    nextTick(measureRowHeight);
  });
  resizeObserver.observe(wrap);
});

onBeforeUnmount(() => {
  tableWrap.value?.removeEventListener('wheel', onTableWheel);
  resizeObserver?.disconnect();
  resizeObserver = null;
});

let requestSeq = 0;

const fetchAllCards = async (framework?: string) => {
  const first = await getAiZoneCards(locale.value, {
    framework,
    page: 1,
    pageSize: FETCH_PAGE_SIZE,
  });
  const pages = Math.ceil(first.total / FETCH_PAGE_SIZE);
  const rest = await Promise.all(
    Array.from({ length: Math.max(pages - 1, 0) }, (_, index) =>
      getAiZoneCards(locale.value, {
        framework,
        page: index + 2,
        pageSize: FETCH_PAGE_SIZE,
      })
    )
  );
  return [first, ...rest].flatMap((res) => res?.items ?? []);
};

const loadAllCards = async () => {
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const base = await fetchAllCards();
    const scoped =
      frameworkId.value === 'all'
        ? base
        : base.filter((card) => card.verifiedFrameworks?.includes(frameworkId.value));
    if (seq !== requestSeq) return;
    baseCards.value = base;
    scopedCards.value = scoped;
  } catch {
    // 保留上一次结果；首次失败时表格保持空态
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

const loadScopedCards = async () => {
  page.value = 1;
  if (frameworkId.value === 'all') {
    scopedCards.value = baseCards.value;
    return;
  }
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const list = baseCards.value.filter((card) =>
      card.verifiedFrameworks?.includes(frameworkId.value)
    );
    if (seq === requestSeq) scopedCards.value = list;
  } catch {
    if (seq === requestSeq) scopedCards.value = [];
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

const syncKeyword = useDebounceSearch(() => {
  queryKeyword.value = keyword.value.trim();
  page.value = 1;
});

watch(keyword, syncKeyword);
watch(osSeries, () => {
  page.value = 1;
});
watch(frameworkId, loadScopedCards);
watch(locale, async () => {
  await loadAllCards();
  try {
    const res = await getAiZoneMeta(locale.value);
    if (res) meta.value = res;
  } catch {
    // 保留现有筛选项
  }
});

onMounted(async () => {
  mounted.value = true;
  loadAllCards();
  try {
    const res = await getAiZoneMeta(locale.value);
    if (res) meta.value = res;
  } catch {
    // 保留本地默认筛选项
  }
});

const columns = computed(() => [
  { label: t('compatibility.aiZoneModel'), key: 'model' },
  { label: t('compatibility.aiZoneVendor'), key: 'vendor' },
  { label: t('compatibility.aiZoneChip'), key: 'chip' },
  { label: t('compatibility.aiZoneCertifiedOs'), key: 'os' },
  { label: t('compatibility.aiZoneVerifiedFrameworks'), key: 'fw' },
  { label: t('compatibility.aiZoneDeployPlans'), key: 'plans' },
  { label: t('compatibility.aiZoneAction'), key: 'action', style: 'width: 1px' },
]);

const cardLink = (cardId: string) => buildAiCardHref({ locale: locale.value, id: cardId });

const cardOsTags = (row: Record<string, unknown>) =>
  normalizeAiOsVersions((row.osVersionsShort as string[]) ?? []).sort((a, b) => a.localeCompare(b));

const cardFrameworks = (row: Record<string, unknown>) =>
  (row.verifiedFrameworks as string[]) ?? [];

const onPaginationChange = (val: { page: number; pageSize: number }) => {
  const sizeChanged = val.pageSize !== pageSize.value;
  pageSize.value = val.pageSize;
  page.value = sizeChanged ? 1 : val.page;
};

const clearFilters = () => {
  osSeries.value = 'all';
  frameworkId.value = 'all';
  keyword.value = '';
  queryKeyword.value = '';
  page.value = 1;
};
</script>

<template>
  <div class="card-list">
    <AiZoneFilter
      v-model:os-series="osSeries"
      v-model:framework-id="frameworkId"
      v-model:keyword="keyword"
      :os-options="osSeriesOptions"
      :frameworks="frameworkOptions"
      :total="total"
    />

    <div class="panel table-panel" :class="{ 'is-empty': !total && !loading }">
      <div ref="tableWrap" class="table-wrap">
      <OTable
        v-if="!lePad && !loading"
        :columns="columns"
        :data="pagedCards"
        border="none"
        :style="{
          '--table-cell-height': `${rowHeight}px`,
          '--table-shadow-height': `${tableShadowHeight}px`,
        }"
        class="ai-table"
        :class="{ 'has-fixed-shadow': pagedCards.length && hasOverflow }"
      >
        <template #td_model="{ row }">
          <span class="cell-main cell-clamp cell-clamp--model">{{ row.model }}</span>
        </template>
        <template #td_vendor="{ row }">
          <span class="cell-main cell-clamp cell-clamp--vendor">{{ row.vendor }}</span>
        </template>
        <template #td_chip="{ row }">
          <span class="cell-main cell-clamp cell-clamp--chip">{{ row.chip }}</span>
        </template>
        <template #td_os="{ row }">
          <div class="os-tags">
            <OTag v-for="os in cardOsTags(row)" :key="os" class="os-tag">
              {{ os }}
            </OTag>
          </div>
        </template>
        <template #td_fw="{ row }">
          <div v-if="cardFrameworks(row).length" class="fw-tags">
            <OTag v-for="fw in cardFrameworks(row)" :key="fw" class="os-tag">
              {{ fw }}
            </OTag>
          </div>
          <span v-else class="cell-none">{{ t('compatibility.aiZoneNone') }}</span>
        </template>
        <template #td_plans="{ row }">
          <div v-if="row.deployPlanCount" class="plan-tags">
            <OTag class="plan-tag">
              {{ t('compatibility.aiZonePlanCount', { count: row.deployPlanCount }) }}
            </OTag>
          </div>
          <span v-else class="cell-none">{{ t('compatibility.aiZoneNone') }}</span>
        </template>
        <template #td_action="{ row }">
          <OLink color="primary" :href="cardLink(String(row.id))" :hover-underline="false" class="card-link">
            {{ t('compatibility.aiZoneViewCard') }}
          </OLink>
        </template>
        <template #empty>
          <div v-if="mounted" class="list-empty">
            <p class="list-empty__title">{{ t('compatibility.aiZoneNoResult') }}</p>
            <p class="list-empty__desc">{{ t('compatibility.aiZoneNoResultDesc') }}</p>
            <OButton color="primary" variant="outline" size="small" @click="clearFilters">
              {{ t('compatibility.aiZoneClearFilter') }}
            </OButton>
          </div>
        </template>
      </OTable>
      </div>

      <AiZoneCardCollapse
        v-if="lePad && !loading && pagedCards.length"
        :cards="pagedCards"
      />

      <div v-if="lePad && mounted && !loading" class="list-empty">
        <p class="list-empty__title">{{ t('compatibility.aiZoneNoResult') }}</p>
        <p class="list-empty__desc">{{ t('compatibility.aiZoneNoResultDesc') }}</p>
        <OButton color="primary" variant="outline" size="small" @click="clearFilters">
          {{ t('compatibility.aiZoneClearFilter') }}
        </OButton>
      </div>

      <div v-if="total" class="pagination">
        <OPagination
          :total="total"
          :page="page"
          :page-size="pageSize"
          :page-sizes="pageSizeOptions"
          :layout="['total', 'pagesize', 'pager', 'jumper']"
          :show-more="false"
          :simple="lePadV"
          @change="onPaginationChange"
        >
          <template #total="{ total: count }">
            {{ t('compatibility.aiZoneTotalData', { count }) }}
          </template>
        </OPagination>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.panel {
  background-color: var(--o-color-fill2);
}

.table-panel {
  margin-top: 32px;
  padding: 24px;
}

.ai-table {
  --table-head-cell-height: 48px;
  --table-cell-height: 48px;
  --table-head-cell-padding: 12px 0;
  --table-cell-padding: 12px 0;
  --table-head-bg: var(--o-color-fill2);
  --table-head-color: var(--o-color-info2);
  --table-radius: 12px;

  overflow: hidden;
  border-radius: 12px;

  :deep(.o-table-wrap) {
    overflow-x: auto;
    overflow-y: hidden;
    border-radius: 12px;
    overscroll-behavior-x: contain;
  }

  :deep(.o-table-tip-wrap) {
    min-height: 0;
  }

  :deep(table) {
    width: max-content;
    min-width: 100%;
    table-layout: auto;
  }

  :deep(th),
  :deep(td) {
    padding-right: 32px;
    padding-left: 0;
  }

  :deep(th:nth-child(n + 4)),
  :deep(td:nth-child(n + 4)) {
    white-space: nowrap;
  }

  :deep(th:first-child),
  :deep(td:first-child) {
    padding-left: 32px;
  }

  // 操作列固定在右侧：宽度收缩为内容宽度，不参与剩余空间分配
  :deep(th:last-child),
  :deep(td:last-child) {
    position: sticky;
    right: 0;
    z-index: 1;
    width: 1px;
    padding-right: 32px;
    padding-left: 32px;
    background-color: var(--o-color-fill2);
    white-space: nowrap;
  }

  :deep(th:last-child) {
    z-index: 2;
  }

  // 操作列投影随固定列一起移动：0 2px 24px rgba(0, 0, 0, 0.15)
  &.has-fixed-shadow {
    :deep(th:last-child)::after {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: var(--table-shadow-height);
      content: '';
      pointer-events: none;
      box-shadow: 0 2px 24px rgba(0, 0, 0, 0.15);
      clip-path: inset(0 100% 0 -32px);
    }
  }

  :deep(td) {
    line-height: 24px;
  }

  :deep(th) {
    border-bottom: 0;
    font-weight: 600;
  }

  // 表头底部分隔线：1px primary1，贯穿整表（含固定列）
  :deep(thead)::after {
    display: none;
  }

  :deep(thead th) {
    box-shadow: inset 0 -1px 0 var(--o-color-primary1);
  }

  // 行与行分隔：1px rgba(0,0,0,0.1)，最后一行不画
  :deep(tbody tr:not(:last-child) td) {
    box-shadow: inset 0 -1px 0 var(--o-color-control4);
  }

  :deep(tbody tr:hover td) {
    background-color: var(--o-color-control2-light);
  }
}

.cell-main {
  color: var(--o-color-info1);
  @include text1;
}

.cell-clamp {
  display: block;
  overflow-wrap: anywhere;
}

.cell-clamp--model {
  max-width: 200px;
}

.cell-clamp--vendor,
.cell-clamp--chip {
  max-width: 160px;
}

.cell-none {
  color: var(--o-color-info3);
}

.os-tags,
.fw-tags,
.plan-tags {
  display: flex;
  gap: 4px;
}

.os-tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  --tag-bg-color: var(--o-color-control2-light);
  --tag-color: var(--o-color-info1);
  @include tip2;
}

.plan-tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  --tag-bg-color: var(--o-color-success4-light);
  --tag-color: var(--o-color-success3);
  @include tip2;
}

.card-link {
  @include text1;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-top: 32px;

  :deep(.o-pagination) {
    --pagination-item-color: var(--o-color-info1);
  }

  :deep(.o-pagination-item.active) {
    font-weight: 400;
  }
}

.list-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 64px 24px;
}

.list-empty__title {
  color: var(--o-color-info1);
  font-weight: 500;
  @include h4;
}

.list-empty__desc {
  color: var(--o-color-info3);
  text-align: center;
  @include text1;
}

@include respond('>laptop') {
  .table-panel.is-empty {
    padding-bottom: 56px;
  }

  .list-empty {
    gap: 0;
    padding: 72px 24px 0;
  }

  .list-empty__title {
    font-weight: 600;
    @include h2;
  }

  .list-empty__desc {
    margin-top: 8px;
  }

  .list-empty .o-btn {
    --btn-height: 32px;
    margin-top: 24px;
  }
}

@include respond('<=laptop') {
  .table-panel {
    padding: 16px;
  }

  .os-tag,
  .plan-tag {
    --tag-padding: 0 7px;
  }

  .ai-table {
    --table-cell-height: 48px;

    :deep(th:first-child),
    :deep(td:first-child) {
      padding-left: 16px;
    }

    :deep(th:last-child),
    :deep(td:last-child) {
      padding-right: 16px;
    }
  }
}

@include respond('<=pad_v') {
  .table-panel {
    margin-top: 16px;
    padding: 0;
    background-color: transparent;
  }

  .pagination {
    justify-content: center;
    margin-top: 16px;
  }
}
</style>
