<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onBeforeUnmount } from 'vue';
import { OButton, OTable, OTag } from '@opensig/opendesign';

import { getAiCardFrameworks } from '~@/api/api-ai-zone';
import type {
  AiFrameworkItemT,
  AiFrameworkStatusT,
} from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { normalizeAiOsVersions } from '~@/utils/ai-zone';

const props = defineProps<{ cardId: string; osFilter: string }>();
const emit = defineEmits<{ (e: 'show-deploy', frameworkId: string, frameworkName: string): void }>();

const { locale, t } = useLocale();

const STATUS_CLASS: Record<AiFrameworkStatusT, string> = {
  adapted: 'success',
  testing: 'warning',
  planned: 'normal',
  unsupported: 'warning',
};

const rows = ref<AiFrameworkItemT[]>([]);
const loading = ref(false);

let requestSeq = 0;

const fetchFrameworks = async () => {
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const res = await getAiCardFrameworks(
      props.cardId,
      locale.value,
      props.osFilter === 'all' ? undefined : props.osFilter
    );
    if (seq === requestSeq) rows.value = res?.items ?? [];
  } catch {
    if (seq === requestSeq) rows.value = [];
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch([() => props.cardId, () => props.osFilter, locale], fetchFrameworks, { immediate: true });

const tableWrap = ref<HTMLElement | null>(null);
const rowHeight = ref(48);
let resizeObserver: ResizeObserver | null = null;
let lastWidth = 0;

/** 同一行有内容换行时，整表所有行统一为该高度。 */
const measureRowHeight = () => {
  const wrap = tableWrap.value;
  if (!wrap) return;
  const cells = [...wrap.querySelectorAll<HTMLElement>('tbody td')];
  if (!cells.length) return;
  const max = cells.reduce((height, td) => {
    const lineHeight = parseFloat(getComputedStyle(td).lineHeight) || 24;
    const content = [...td.children].reduce(
      (cellHeight, child) => Math.max(cellHeight, child.getBoundingClientRect().height),
      lineHeight
    );
    return Math.max(height, Math.ceil(content + 24));
  }, 48);
  rowHeight.value = max;
};

watch(rows, () => nextTick(measureRowHeight));

onMounted(() => {
  const wrap = tableWrap.value;
  if (!wrap || typeof ResizeObserver === 'undefined') return;
  lastWidth = wrap.clientWidth;
  resizeObserver = new ResizeObserver(() => {
    if (wrap.clientWidth === lastWidth) return;
    lastWidth = wrap.clientWidth;
    nextTick(measureRowHeight);
  });
  resizeObserver.observe(wrap);
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
});

/** 框架验证表格列宽，集中维护设计稿比例。 */
const COLUMN_WIDTHS = {
  name: '15.5914%',
  workload: '8.871%',
  os: '18.2796%',
  status: '8.871%',
  statusNote: '23.1183%',
  action: '25.2687%',
} as const;

const columns = computed(() => [
  { label: t('compatibility.aiCardFramework'), key: 'name', style: `width: ${COLUMN_WIDTHS.name}` },
  { label: t('compatibility.aiCardWorkload'), key: 'workload', style: `width: ${COLUMN_WIDTHS.workload}` },
  { label: t('compatibility.aiCardVerifiedOs'), key: 'os', style: `width: ${COLUMN_WIDTHS.os}` },
  { label: t('compatibility.aiCardStatus'), key: 'status', style: `width: ${COLUMN_WIDTHS.status}` },
  { label: t('compatibility.aiCardSupportNote'), key: 'statusNote', style: `width: ${COLUMN_WIDTHS.statusNote}` },
  { label: t('compatibility.aiZoneAction'), key: 'action', style: `width: ${COLUMN_WIDTHS.action}` },
]);
</script>

<template>
  <div ref="tableWrap" class="table-scroll">
    <OTable
      :columns="columns"
      :data="rows"
      :loading="loading"
      :style="{ '--table-cell-height': `${rowHeight}px` }"
      class="ai-table"
    >
    <template #td_name="{ row }">
      <span class="cell-main">{{ row.name }}</span>
    </template>
    <template #td_workload="{ row }">
      <OTag class="tag tag--neutral">{{ row.workloadLabel }}</OTag>
    </template>
    <template #td_os="{ row }">
      <div v-if="row.osTags.length" class="tag-row">
        <OTag v-for="os in normalizeAiOsVersions(row.osTags)" :key="os" class="tag tag--neutral">{{ os }}</OTag>
      </div>
      <span v-else class="cell-none">—</span>
    </template>
    <template #td_status="{ row }">
      <OTag class="tag" :class="`tag--${STATUS_CLASS[row.status]}`">{{ row.statusLabel }}</OTag>
    </template>
    <template #td_statusNote="{ row }">
      <span class="cell-sub">{{ row.statusNote || '—' }}</span>
    </template>
    <template #td_action="{ row }">
      <OButton
        v-if="row.canOpenDeploy && row.actionLabel"
        class="action-link"
        variant="text"
        size="small"
        @click="emit('show-deploy', row.id, row.name)"
      >
        {{ row.actionLabel }}
      </OButton>
        <span v-else class="cell-none">—</span>
      </template>
    </OTable>
  </div>
</template>

<style scoped lang="scss">
.ai-table {
  --table-head-cell-height: 48px;
  --table-cell-height: 48px;
  --table-head-bg: var(--o-color-fill2);
  --table-head-color: var(--o-color-info1);
  --table-head-cell-padding: 12px 0;
  --table-cell-padding: 12px 0;
  --table-edge-padding: 32px;
  --table-border-width: 0px;
  --h-border-width: 0px;

  @include respond('<=laptop') {
    --table-edge-padding: 16px;
  }

  :deep(table) {
    table-layout: fixed;
  }

  :deep(th),
  :deep(td) {
    padding-right: 32px;
    padding-left: 0;
    border-bottom: 0;
    @include text1;
  }

  :deep(th:last-child),
  :deep(td:last-child) {
    padding-right: 0;
  }

  :deep(th) {
    font-weight: 600;
  }

  :deep(td) {
    line-height: 24px;
  }

  :deep(thead th) {
    border-bottom: 0;
    box-shadow: inset 0 -1px 0 var(--o-color-primary1);
  }

  :deep(tbody td) {
    box-shadow: inset 0 -1px 0 var(--o-color-control4);
  }

  :deep(tbody tr:last-child td) {
    box-shadow: none;
  }

  :deep(tbody tr:hover td) {
    background-color: var(--o-color-control2-light);
  }
}

.table-scroll {
  overflow-x: auto;
}

@include respond('<=pad_v') {
  .ai-table {
    min-width: 960px;
  }
}

.cell-main {
  color: var(--o-color-info1);
}

.cell-sub {
  color: var(--o-color-info2);
}

.cell-none {
  color: var(--o-color-info3);
}

.tag-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  vertical-align: top;
  @include tip2;

  &.tag--neutral {
    --tag-bg-color: var(--o-color-control2-light);
    --tag-color: var(--o-color-info1);
  }

  &.tag--success {
    --tag-bg-color: var(--o-color-success4-light);
    --tag-color: var(--o-color-success3);
  }

  &.tag--warning {
    --tag-bg-color: var(--o-color-warning4-light);
    --tag-color: var(--o-color-warning3);
  }

  &.tag--normal {
    --tag-bg-color: var(--o-color-control2-light);
    --tag-color: var(--o-color-info2);
  }
}

.action-link.o-btn {
  --btn-padding: 0;
  --btn-height: 24px;
  --btn-color: var(--o-color-primary1);
  --btn-color-hover: var(--o-color-primary2);
  @include text1;
}
</style>
