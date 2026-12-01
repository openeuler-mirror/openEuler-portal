<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import {
  OBreadcrumb,
  OBreadcrumbItem,
  OLink,
  OSkeleton,
  OSkeletonText,
  OTable,
  OTag,
} from '@opensig/opendesign';

import ResultEmpty from '~@/components/ResultEmpty.vue';

import { getAiCardRecords } from '~@/api/api-ai-zone';
import type { AiCardRecordsResT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { useQueryParam } from '~@/composables/useQueryParam';
import { buildAiCardHref, formatAiDate } from '~@/utils/ai-zone';

const { locale, t } = useLocale();
const { value: cardId } = useQueryParam('id');

const records = ref<AiCardRecordsResT | null>(null);
const loading = ref(false);
const mounted = ref(false);

let requestSeq = 0;

const fetchRecords = async () => {
  if (!cardId.value) {
    records.value = null;
    return;
  }
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const res = await getAiCardRecords(cardId.value, locale.value);
    if (seq === requestSeq) records.value = res ?? null;
  } catch {
    if (seq === requestSeq) records.value = null;
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch([cardId, locale], fetchRecords, { immediate: true });
onMounted(() => {
  mounted.value = true;
});

const pageTitle = computed(() =>
  records.value ? t('compatibility.aiRecordTitle', { model: records.value.model }) : ''
);

const cardHref = computed(() =>
  buildAiCardHref({ locale: locale.value, id: cardId.value })
);

const columns = computed(() => [
  { label: t('compatibility.aiRecordDate'), key: 'date', style: 'width: 232px' },
  { label: t('compatibility.aiRecordType'), key: 'type', style: 'width: 232px' },
  { label: t('compatibility.aiRecordSubject'), key: 'subject', style: 'width: 232px' },
  { label: t('compatibility.aiRecordDetail'), key: 'detail' },
]);
</script>

<template>
  <div v-if="records" class="records-page">
    <div class="records-content">
      <OBreadcrumb class="record-breadcrumb">
        <OBreadcrumbItem :href="`/${locale}/compatibility/`">
          {{ t('compatibility.title') }}
        </OBreadcrumbItem>
        <OBreadcrumbItem :href="`/${locale}/compatibility/ai/`">
          {{ t('compatibility.aiZoneTitle') }}
        </OBreadcrumbItem>
        <OBreadcrumbItem :href="cardHref">{{ records.model }}</OBreadcrumbItem>
        <OBreadcrumbItem>{{ pageTitle }}</OBreadcrumbItem>
      </OBreadcrumb>

      <h1 class="record-title">{{ pageTitle }}</h1>

      <section class="summary-card">
        <div class="summary-item">
          <span class="summary-label">{{ t('compatibility.aiCardVendor') }}</span>
          <span class="summary-value">{{ records.vendor }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">{{ t('compatibility.aiRecordHdkCount') }}</span>
          <span class="summary-value">
            {{ t('compatibility.aiRecordCount', { count: records.driverVersionCount }) }}
          </span>
        </div>
        <div class="summary-item">
          <span class="summary-label">{{ t('compatibility.aiZoneVerifiedFrameworks') }}</span>
          <span class="summary-value">
            {{ t('compatibility.aiRecordCount', { count: records.verifiedFrameworkCount }) }}
          </span>
        </div>
        <div class="summary-item">
          <span class="summary-label">{{ t('compatibility.aiRecordSnapshotDate') }}</span>
          <span class="summary-value">{{ formatAiDate(records.snapshotDate) }}</span>
        </div>
      </section>

      <section class="records-panel">
        <p class="records-intro">{{ records.intro }}</p>
        <div class="table-scroll">
          <OTable
            :columns="columns"
            :data="records.items"
            :loading="loading"
            class="ai-table"
          >
          <template #td_date="{ row }">{{ formatAiDate(row.date) }}</template>
          <template #td_type="{ row }">
            <OTag class="tag tag--neutral">{{ row.typeLabel }}</OTag>
          </template>
          <template #td_subject="{ row }">{{ row.subject }}</template>
            <template #td_detail="{ row }">{{ row.detail }}</template>
          </OTable>
        </div>
      </section>
    </div>
  </div>

  <div v-else-if="loading" class="records-content records-loading" aria-busy="true">
    <OSkeleton animation class="records-skeleton">
      <template #template>
        <OSkeletonText class="records-skeleton__title" :rows="1" />
        <OSkeletonText class="records-skeleton__intro" :rows="2" />
        <OSkeletonText class="records-skeleton__table" :rows="8" />
      </template>
    </OSkeleton>
  </div>

  <div v-else-if="mounted" class="records-content records-empty">
    <ResultEmpty :description="t('compatibility.aiRecordNotFound')" />
    <div class="not-found-action">
      <OLink :href="`/${locale}/compatibility/ai/`" color="primary" :hover-underline="false">
        {{ t('compatibility.aiCardBackList') }}
      </OLink>
    </div>
  </div>
</template>

<style scoped lang="scss">
.records-page {
  padding: 32px 0 72px;
  background-color: var(--o-color-fill1);

  @include respond('>laptop') {
    --layout-content-max-width: 1488px;
  }
}

.records-content {
  width: var(--layout-content-max-width);
  max-width: calc(100% - var(--layout-content-padding) * 2);
  margin: 0 auto;
}

.record-breadcrumb {
  :deep(.o-breadcrumb-item:last-child .o-breadcrumb-item-label) {
    color: var(--o-color-primary1);
    font-weight: 500;
  }
}

.record-title {
  margin-top: 32px;
  color: var(--o-color-info1);
  font-weight: 500;
  @include h1;
}

.summary-card {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: 55px;
  margin-top: 32px;
  min-height: 110px;
  padding: 24px 32px;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);
  background-image:
    url('~@/assets/category/compatibility/compatibility-scene-card.png'),
    linear-gradient(
      90deg,
      var(--o-color-fill2) 0%,
      color-mix(in srgb, var(--o-color-primary4-light) 94%, var(--o-color-primary4)) 100%
    );
  background-image:
    image-set(
      url('~@/assets/category/compatibility/compatibility-scene-card.webp') type('image/webp'),
      url('~@/assets/category/compatibility/compatibility-scene-card.png') type('image/png')
    ),
    linear-gradient(
      90deg,
      var(--o-color-fill2) 0%,
      color-mix(in srgb, var(--o-color-primary4-light) 94%, var(--o-color-primary4)) 100%
    );
  background-position: center;
  background-size: cover, auto;
  background-repeat: no-repeat;
}

html.dark .summary-card {
  background-color: var(--o-color-fill2);
  background-position: center top;
  background-image:
    url('~@/assets/category/compatibility/compatibility-scene-card-dark.png'),
    linear-gradient(
      90deg,
      var(--o-color-fill2) 0%,
      color-mix(in srgb, var(--o-color-primary4-light) 35%, var(--o-color-fill2)) 100%
    );
  background-image:
    image-set(
      url('~@/assets/category/compatibility/compatibility-scene-card-dark.webp') type('image/webp'),
      url('~@/assets/category/compatibility/compatibility-scene-card-dark.png') type('image/png')
    ),
    linear-gradient(
      90deg,
      var(--o-color-fill2) 0%,
      color-mix(in srgb, var(--o-color-primary4-light) 35%, var(--o-color-fill2)) 100%
    );
}

.summary-item {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
}

.summary-label {
  color: var(--o-color-info3);
  @include text2;
}

.summary-value {
  color: var(--o-color-info1);
  font-weight: 600;
  @include text1;
}

.records-panel {
  margin-top: 32px;
  padding: 40px 32px;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);
}

.records-intro {
  margin: 0 0 12px;
  color: var(--o-color-info3);
  @include text1;
}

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

  :deep(table) {
    table-layout: fixed;
  }

  :deep(th),
  :deep(td) {
    padding-right: 0;
    padding-left: 32px;
    border-bottom: 0;
    @include text1;
  }

  :deep(th) {
    font-weight: 600;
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
}

.tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  vertical-align: middle;

  &.tag--neutral {
    --tag-bg-color: var(--o-color-control2-light);
    --tag-color: var(--o-color-info1);
    @include tip2;
  }
}

.table-scroll {
  overflow-x: auto;
}

.records-loading {
  min-height: 320px;
  padding-top: 32px;
}

.records-skeleton {
  --skeleton-item-gap: 16px;

  .records-skeleton__title {
    width: 240px;
    height: 40px;
  }

  .records-skeleton__intro {
    height: 48px;
  }

  .records-skeleton__table {
    height: 320px;
  }
}

.records-empty {
  padding: 32px 0 72px;
}

.not-found-action {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

@include respond('<=laptop') {
  .records-page {
    padding: 24px 0 48px;
  }

  .summary-card {
    gap: 16px;
    min-height: 120px;
    margin-top: 24px;
    padding: 24px;
  }

  .records-panel {
    margin-top: 24px;
    padding: 24px;
  }
}

@include respond('<=pad_v') {
  .records-page {
    padding: 16px 0 32px;
  }

  .record-breadcrumb {
    display: none;
  }

  .record-title {
    margin-top: 0;
  }

  .summary-card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-top: 16px;
    padding: 16px;
  }

  .records-panel {
    margin-top: 16px;
    padding: 16px;
  }

  .ai-table {
    min-width: 900px;
  }
}
</style>
