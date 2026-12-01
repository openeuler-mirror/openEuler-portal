<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue';
import { OBreadcrumb, OBreadcrumbItem, OLink, OTag } from '@opensig/opendesign';

import IconExternalLink from '~icons/app-new/icon-external-link.svg';

import ResultEmpty from '~@/components/ResultEmpty.vue';

import { getAiCardDeployments, getAiCardDetail } from '~@/api/api-ai-zone';
import type { AiCardDetailT, AiDeployReportT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { useQueryParam } from '~@/composables/useQueryParam';
import { buildAiCardHref } from '~@/utils/ai-zone';

const { locale, t } = useLocale();
const { value: cardId } = useQueryParam('id');
const { value: seriesId } = useQueryParam('series');

const card = ref<AiCardDetailT | null>(null);
const report = ref<AiDeployReportT | null>(null);
const loading = ref(false);
const mounted = ref(false);

let requestSeq = 0;

const loadReport = async () => {
  if (!cardId.value || !seriesId.value) {
    card.value = null;
    report.value = null;
    return;
  }
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const [cardRes, deployRes] = await Promise.all([
      getAiCardDetail(cardId.value, locale.value),
      getAiCardDeployments(cardId.value, locale.value, { series: seriesId.value }),
    ]);
    if (seq !== requestSeq) return;
    card.value = cardRes ?? null;
    const series = deployRes?.items?.find((item) => item.seriesId === seriesId.value);
    report.value = series?.report ?? null;
  } catch {
    if (seq === requestSeq) {
      card.value = null;
      report.value = null;
    }
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch([cardId, seriesId, locale], loadReport, { immediate: true });

onMounted(() => {
  mounted.value = true;
});

const cardHref = computed(() =>
  buildAiCardHref({ locale: locale.value, id: cardId.value, tab: 'deploy' })
);

const pageTitle = computed(() =>
  card.value ? t('compatibility.aiReportTitle', { model: card.value.model }) : ''
);

const envLines = computed(() => (report.value?.env ?? []).filter(Boolean));
</script>

<template>
  <div v-if="card && report" class="report-page">
    <div class="report-content">
      <OBreadcrumb class="report-breadcrumb">
        <OBreadcrumbItem :href="`/${locale}/compatibility/`">
          {{ t('compatibility.title') }}
        </OBreadcrumbItem>
        <OBreadcrumbItem :href="`/${locale}/compatibility/ai/`">
          {{ t('compatibility.aiZoneTitle') }}
        </OBreadcrumbItem>
        <OBreadcrumbItem :href="cardHref">{{ card.model }}</OBreadcrumbItem>
        <OBreadcrumbItem>{{ pageTitle }}</OBreadcrumbItem>
      </OBreadcrumb>

      <h1 class="report-title">{{ pageTitle }}</h1>

      <section class="summary-card">
        <div class="summary-item">
          <span class="summary-label">{{ t('compatibility.aiReportCard') }}</span>
          <span class="summary-value">{{ card.model }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">{{ t('compatibility.aiCardOsVersion') }}</span>
          <span class="summary-value">{{ report.osVersion || '—' }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">{{ t('compatibility.aiReportScope') }}</span>
          <span class="summary-value">{{ report.scope || '—' }}</span>
        </div>
        <div class="summary-item">
          <span class="summary-label">{{ t('compatibility.aiReportConclusion') }}</span>
          <OTag v-if="report.conclusion" class="conclusion-tag">{{ report.conclusion }}</OTag>
          <span v-else class="summary-value">—</span>
        </div>
      </section>

      <section class="report-panel">
        <section class="report-section">
          <h2 class="section-title">{{ t('compatibility.aiReportEnv') }}</h2>
          <div v-if="envLines.length" class="env-text">
            <p v-for="(line, index) in envLines" :key="index">{{ line }}</p>
          </div>
          <p v-else class="env-text">—</p>
        </section>

        <section class="report-section">
          <h2 class="section-title">{{ t('compatibility.aiReportInferMetrics') }}</h2>
          <div class="metrics-scroll">
            <div class="metrics-table">
              <div class="metrics-row metrics-row--head">
                <span>{{ t('compatibility.aiReportSupportStatus') }}</span>
                <span>{{ t('compatibility.aiReportMaxContext') }}</span>
                <span>{{ t('compatibility.aiReportOfficialImage') }}</span>
                <span>{{ t('compatibility.aiReportOfficialTutorial') }}</span>
              </div>
              <div class="metrics-row metrics-row--infer">
                <span :class="{ 'cell-none': !report.infer?.status }">
                  {{ report.infer?.status || '—' }}
                </span>
                <span :class="{ 'cell-none': !report.infer?.maxContext }">
                  {{ report.infer?.maxContext || '—' }}
                </span>
                <span :class="{ 'cell-none': !report.infer?.image }">
                  {{ report.infer?.image || '—' }}
                </span>
                <span>
                  <OLink
                    v-if="report.infer?.tutorialUrl"
                    class="tutorial-link"
                    color="primary"
                    :href="report.infer.tutorialUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    :hover-underline="true"
                  >
                    {{ t('compatibility.aiReportView') }}<IconExternalLink class="tutorial-link__icon" />
                  </OLink>
                  <span v-else class="cell-none">—</span>
                </span>
              </div>
            </div>
          </div>
        </section>

        <section class="report-section">
          <h2 class="section-title">{{ t('compatibility.aiReportTrainMetrics') }}</h2>
          <div class="metrics-scroll">
            <div class="metrics-table">
              <div class="metrics-row metrics-row--head">
                <span>{{ t('compatibility.aiReportSupportStatus') }}</span>
                <span>{{ t('compatibility.aiReportTrainFramework') }}</span>
                <span>{{ t('compatibility.aiReportTrainPrecision') }}</span>
                <span>{{ t('compatibility.aiReportDistributed') }}</span>
              </div>
              <div class="metrics-row">
                <span :class="{ 'cell-none': !report.train?.status }">
                  {{ report.train?.status || '—' }}
                </span>
                <span :class="{ 'cell-none': !report.train?.frameworks }">
                  {{ report.train?.frameworks || '—' }}
                </span>
                <span :class="{ 'cell-none': !report.train?.precision }">
                  {{ report.train?.precision || '—' }}
                </span>
                <span :class="{ 'cell-none': !report.train?.distributed }">
                  {{ report.train?.distributed || '—' }}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section class="report-section">
          <h2 class="section-title">{{ t('compatibility.aiReportConclusion') }}</h2>
          <p class="conclusion-text">{{ report.conclusionNote || '—' }}</p>
        </section>
      </section>
    </div>
  </div>

  <div v-else-if="loading || !mounted" class="report-content report-loading" />

  <div v-else class="report-content report-empty">
    <ResultEmpty :description="t('compatibility.aiReportNotFound')" />
    <div class="empty-action">
      <OLink v-if="cardId" :href="cardHref" color="primary" :hover-underline="false">
        {{ t('compatibility.aiSceneBackCard') }}
      </OLink>
      <OLink v-else :href="`/${locale}/compatibility/ai/`" color="primary" :hover-underline="false">
        {{ t('compatibility.aiCardBackList') }}
      </OLink>
    </div>
  </div>
</template>

<style scoped lang="scss">
.report-page {
  padding: 32px 0 72px;
  background-color: var(--o-color-fill1);

  @include respond('>laptop') {
    --layout-content-max-width: 1488px;
  }
}

.report-content {
  width: var(--layout-content-max-width);
  max-width: calc(100% - var(--layout-content-padding) * 2);
  margin: 0 auto;
}

.report-breadcrumb {
  :deep(.o-breadcrumb-item:last-child .o-breadcrumb-item-label) {
    color: var(--o-color-primary1);
    font-weight: 500;
  }
}

.report-title {
  margin-top: 32px;
  color: var(--o-color-info1);
  font-weight: 600;
  @include h1;
}

.summary-card {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  column-gap: 55px;
  margin-top: 32px;
  padding: 24px 32px;
  overflow: hidden;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);
  background-image: url('~@/assets/category/compatibility/compatibility-scene-card.png');
  background-image: image-set(
    url('~@/assets/category/compatibility/compatibility-scene-card.webp') type('image/webp'),
    url('~@/assets/category/compatibility/compatibility-scene-card.png') type('image/png')
  );
  background-position: left top;
  background-repeat: no-repeat;
  background-size: 100% auto;
}

[data-o-theme='e.dark'] .summary-card {
  background-color: var(--o-color-fill2);
  background-image: url('~@/assets/category/compatibility/compatibility-scene-card-dark.png');
  background-image: image-set(
    url('~@/assets/category/compatibility/compatibility-scene-card-dark.webp') type('image/webp'),
    url('~@/assets/category/compatibility/compatibility-scene-card-dark.png') type('image/png')
  );
  background-position: center top;
  background-size: cover;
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
  overflow-wrap: break-word;
  @include text1;
}

.conclusion-tag {
  align-self: flex-start;
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  --tag-bg-color: var(--o-color-success1);
  --tag-color: var(--o-color-white);
  @include tip2;
}

.report-panel {
  margin-top: 32px;
  padding: 40px 32px;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);
}

.report-section + .report-section {
  margin-top: 48px;
}

.section-title {
  margin: 0 0 16px;
  color: var(--o-color-info1);
  font-weight: 500;
  @include h2;
}

.env-text {
  margin: 0;
  color: var(--o-color-info2);
  @include text1;

  p {
    margin: 0;
    overflow-wrap: break-word;
  }
}

.metrics-scroll {
  overflow-x: auto;
}

.metrics-row {
  --metrics-col-os: 9.27%;
  --metrics-col-scope: 23.31%;
  --metrics-col-conclusion: 32.58%;

  display: grid;
  grid-template-columns:
    var(--metrics-col-os)
    var(--metrics-col-scope)
    var(--metrics-col-conclusion)
    minmax(0, 1fr);
  align-items: center;
  min-height: 48px;
  color: var(--o-color-info1);
  @include text1;

  > span {
    min-width: 0;
    padding: 0 32px;
    overflow-wrap: break-word;
  }
}

.metrics-row--head {
  border-bottom: 1px solid var(--o-color-primary1);
  color: var(--o-color-info2);
  font-weight: 600;
}

.metrics-row--infer {
  min-height: 56px;
}

.cell-none {
  color: var(--o-color-info3);
}

.tutorial-link {
  font-weight: 400;
  font-size: 14px;
  line-height: 22px;

  &:hover {
    color: var(--o-color-primary2);
  }

  :deep(.o-link-main) {
    display: inline-flex;
    align-items: center;
  }
}

.tutorial-link__icon {
  width: 20px;
  height: 20px;
  margin-left: 4px;
}

.conclusion-text {
  margin: 0;
  color: var(--o-color-info2);
  overflow-wrap: break-word;
  @include text1;
}

.report-loading {
  min-height: 320px;
}

.report-empty {
  padding: 32px 0 72px;
}

.empty-action {
  display: flex;
  justify-content: center;
  margin-top: 24px;
}

@include respond('<=laptop') {
  .report-page {
    padding: 24px 0 48px;
  }

  .report-title {
    margin-top: 20px;
  }

  .summary-card {
    column-gap: 24px;
    margin-top: 24px;
    padding: 24px;
  }

  .report-panel {
    margin-top: 24px;
    padding: 24px;
  }

  .report-section + .report-section {
    margin-top: 32px;
  }
}

@include respond('<=pad_v') {
  .report-page {
    padding: 16px 0 32px;
  }

  .report-breadcrumb {
    display: none;
  }

  .report-title {
    margin-top: 0;
  }

  .summary-card {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    row-gap: 16px;
    margin-top: 16px;
    padding: 16px;
  }

  .report-panel {
    margin-top: 16px;
    padding: 16px;
  }

  .metrics-table {
    min-width: 960px;
  }

  .metrics-row {
    grid-template-columns: 100px 280px 360px minmax(0, 1fr);
  }

  .metrics-row > span {
    padding: 0 16px;
  }
}
</style>
