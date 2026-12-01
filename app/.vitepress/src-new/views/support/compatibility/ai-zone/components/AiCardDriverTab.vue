<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { OLink, OTable, OTag } from '@opensig/opendesign';

import IconExternalLink from '~icons/app-new/icon-external-link.svg';

import { getAiCardDrivers } from '~@/api/api-ai-zone';
import type { AiDriverItemT, AiDriverStatusT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { formatAiDate, normalizeAiOsVersions } from '~@/utils/ai-zone';

const props = defineProps<{ cardId: string; osFilter: string }>();

const { locale, t } = useLocale();

const STATUS_CLASS: Record<AiDriverStatusT, string> = {
  certified: 'success',
  testing: 'warning',
  planned: 'normal',
};

const rows = ref<AiDriverItemT[]>([]);
const loading = ref(false);

let requestSeq = 0;

const fetchDrivers = async () => {
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const res = await getAiCardDrivers(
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

watch([() => props.cardId, () => props.osFilter, locale], fetchDrivers, { immediate: true });

/** 驱动认证表格列宽，集中维护设计稿比例。 */
const COLUMN_WIDTHS = {
  name: '22.3118%',
  status: '7.1909%',
  os: '20.0269%',
  sdk: '20.0941%',
  certifiedOn: '8.1989%',
  download: '22.1774%',
} as const;

const columns = computed(() => [
  { label: t('compatibility.aiCardDriverVersion'), key: 'name', style: `width: ${COLUMN_WIDTHS.name}` },
  { label: t('compatibility.aiCardStatus'), key: 'status', style: `width: ${COLUMN_WIDTHS.status}` },
  { label: t('compatibility.aiCardCoverOs'), key: 'os', style: `width: ${COLUMN_WIDTHS.os}` },
  { label: t('compatibility.aiCardRuntime'), key: 'sdk', style: `width: ${COLUMN_WIDTHS.sdk}` },
  {
    label: t('compatibility.aiCardCertDate'),
    key: 'certifiedOn',
    style: `width: ${COLUMN_WIDTHS.certifiedOn}; min-width: 120px`,
  },
  { label: t('compatibility.aiCardDownload'), key: 'download', style: `width: ${COLUMN_WIDTHS.download}` },
]);
</script>

<template>
  <div class="table-scroll">
    <OTable :columns="columns" :data="rows" :loading="loading" class="ai-table">
    <template #td_name="{ row }">
      <span class="cell-main">{{ row.name }}</span>
      <OTag v-if="row.recommended" class="tag tag--primary">
        {{ t('compatibility.aiCardRecommended') }}
      </OTag>
    </template>
    <template #td_status="{ row }">
      <OTag class="tag" :class="`tag--${STATUS_CLASS[row.status]}`">{{ row.statusLabel }}</OTag>
    </template>
    <template #td_os="{ row }">
      <div class="tag-row">
        <OTag v-for="os in normalizeAiOsVersions(row.osTags)" :key="os" class="tag tag--neutral">{{ os }}</OTag>
      </div>
    </template>
    <template #td_sdk="{ row }">
      <span :class="{ 'cell-none': !row.sdk }">{{ row.sdk || '—' }}</span>
    </template>
    <template #td_download="{ row }">
      <OLink
        v-if="row.downloadUrl"
        class="download-link"
        color="primary"
        :href="row.downloadUrl"
        target="_blank"
        rel="noopener noreferrer"
        hover-underline
      >
        {{ row.downloadLabel || t('compatibility.aiCardDriverDownload') }}<IconExternalLink class="link-icon" />
      </OLink>
      <span v-else class="cell-none">—</span>
    </template>
    <template #td_certifiedOn="{ row }">
      <span :class="{ 'cell-none': !row.certifiedOn }">{{ formatAiDate(row.certifiedOn) }}</span>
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
  --table-cell-padding: 11.5px 0;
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
    overflow-wrap: anywhere;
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
    min-width: 1060px;
  }
}

.cell-main {
  color: var(--o-color-info1);
}

.cell-none {
  color: var(--o-color-info3);
}

.download-link {
  font-weight: 400;
  @include text1;

  :deep(.o-link-main),
  :deep(.o-link-label) {
    display: inline-flex;
    align-items: center;
  }
}

.link-icon {
  width: 20px;
  height: 20px;
  margin-left: 4px;
}

.cell-main + .tag {
  margin-left: 4px;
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

  &.tag--primary {
    --tag-bg-color: var(--o-color-control2-light);
    --tag-color: var(--o-color-main1);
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

@include respond('>laptop') {
  .tag {
    position: relative;
    top: -1px;

    :deep(.o-tag-label) {
      position: relative;
      top: 1px;
    }
  }
}
</style>
