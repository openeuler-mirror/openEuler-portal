<script lang="ts" setup>
import { reactive, computed, ref, watch, onMounted } from 'vue';
import { OCard, OIcon, OTag } from '@opensig/opendesign';

import CompatibilityBanner from '~@/views/support/compatibility/components/CompatibilityBanner.vue';
import CompatibilityAiEntry from '~@/views/support/compatibility/components/CompatibilityAiEntry.vue';

import cardBg from '~@/assets/category/compatibility/compatibility-category-card.png';
import cardBgWebp from '~@/assets/category/compatibility/compatibility-category-card.webp';
import cardBgDark from '~@/assets/category/compatibility/compatibility-category-card-dark.png';
import cardBgDarkWebp from '~@/assets/category/compatibility/compatibility-category-card-dark.webp';

import IconChevronRight from '~icons/app-new/icon-chevron-right.svg';

import { getCompatibilityList, getDriverList, getBusinessSoftwareList, getSolutionList } from '~@/api/api-security';
import { getAiZoneSummary } from '~@/api/api-ai-zone';

import { CompatibilityQueryT } from '~@/@types/type-support';
import type { AiZoneSummaryT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';

const { locale, t, isZh } = useLocale();

const cardBackground = `url(${cardBg})`;
const cardBackgroundSet = `image-set(url(${cardBgWebp}) type("image/webp"), url(${cardBg}) type("image/png"))`;
const cardBackgroundDark = `url(${cardBgDark})`;
const cardBackgroundDarkSet = `image-set(url(${cardBgDarkWebp}) type("image/webp"), url(${cardBgDark}) type("image/png"))`;

const categoryCounts = reactive<Record<string, number | null>>({
  machine: null,
  board: null,
  software: null,
  solution: null,
});

const categoryCards = computed(() => {
  const cards = [
    {
      key: 'machine',
      path: `/${locale.value}/compatibility/machine/`,
      title: t('compatibility.completeMachine'),
      tag: t('compatibility.machineTag'),
      unit: t('compatibility.machineUnit'),
      desc: t('compatibility.machineDesc'),
      action: t('compatibility.queryMachine'),
    },
    {
      key: 'board',
      path: `/${locale.value}/compatibility/board/`,
      title: t('compatibility.board'),
      tag: t('compatibility.boardTag'),
      unit: t('compatibility.boardUnit'),
      desc: t('compatibility.boardDesc'),
      action: t('compatibility.queryBoard'),
    },
    {
      key: 'software',
      path: `/${locale.value}/compatibility/commercial-software/`,
      title: t('compatibility.commercialSoftware'),
      tag: t('compatibility.softwareTag'),
      unit: t('compatibility.softwareUnit'),
      desc: t('compatibility.softwareDesc'),
      action: t('compatibility.querySoftware'),
    },
    {
      key: 'solution',
      path: `/${locale.value}/compatibility/solution/`,
      title: t('compatibility.solution'),
      tag: t('compatibility.solutionTag'),
      unit: t('compatibility.solutionUnit'),
      desc: t('compatibility.solutionDesc'),
      action: t('compatibility.querySolution'),
    },
  ];
  return isZh.value ? cards : cards.filter((item) => item.key !== 'software');
});

const getCategoryCounts = () => {
  const params: CompatibilityQueryT = {
    pages: { page: 1, size: 1 },
    architecture: '',
    keyword: '',
    cpu: '',
    os: '',
    testOrganization: '',
    type: '',
    cardType: '',
    lang: locale.value,
    dataSource: 'assessment',
    solution: '',
    certificationType: '',
  };
  getCompatibilityList(params).then((res) => {
    categoryCounts.machine = res.result.totalCount;
  }).catch((error) => console.error(error));
  getDriverList(params).then((res) => {
    categoryCounts.board = res.result.totalCount;
  }).catch((error) => console.error(error));
  if (isZh.value) {
    getBusinessSoftwareList(params).then((res) => {
      categoryCounts.software = res.result.totalNum;
    }).catch((error) => console.error(error));
  }
  getSolutionList(params).then((res) => {
    categoryCounts.solution = res.result.totalCount;
  }).catch((error) => console.error(error));
};

const zoneSummary = ref<AiZoneSummaryT | null>(null);

const fetchZoneSummary = () => {
  getAiZoneSummary(locale.value)
    .then((res) => {
      zoneSummary.value = res;
    })
    .catch((error) => console.error(error));
};

onMounted(() => {
  getCategoryCounts();
  fetchZoneSummary();
});

watch(locale, fetchZoneSummary);
</script>

<template>
  <CompatibilityBanner variant="home" :title="t('compatibility.title')" />

  <div class="compatibility-main">
    <section class="compat-section">
      <h2 class="compat-section__title">{{ t('compatibility.certQueryTitle') }}</h2>
      <div class="category-cards" :class="{ 'is-three': categoryCards.length === 3 }">
        <OCard
          v-for="card in categoryCards"
          :key="card.key"
          hoverable
          :href="card.path"
          class="category-card"
        >
          <template #card>
            <div class="category-card__inner">
              <div class="category-card__head">
                <h3 class="category-card__title">{{ card.title }}</h3>
                <OTag class="category-card__tag">{{ card.tag }}</OTag>
              </div>
              <div class="category-card__figure">
                <span class="category-card__count">{{ categoryCounts[card.key] ?? '—' }}</span>
                <span class="category-card__unit">{{ card.unit }}</span>
              </div>
              <p class="category-card__desc">{{ card.desc }}</p>
              <span class="category-card__action">
                {{ card.action }}
                <OIcon class="category-card__arrow"><IconChevronRight /></OIcon>
              </span>
            </div>
          </template>
        </OCard>
      </div>
    </section>

    <section class="compat-section">
      <h2 class="compat-section__title">{{ t('compatibility.sceneTitle') }}</h2>
      <CompatibilityAiEntry :zone-summary="zoneSummary" />
      </section>
  </div>
</template>

<style scoped lang="scss">
.compatibility-main {
  --layout-content-max-width: 1488px;
  width: var(--layout-content-max-width);
  max-width: calc(100% - var(--layout-content-padding) * 2);
  margin: 0 auto;
  padding: 72px 0;

  @include respond('<=laptop') {
    padding: 48px 0;
  }

  @include respond('<=pad') {
    padding: 32px 0;
  }
}

.compat-section + .compat-section {
  margin-top: 72px;

  @include respond('<=laptop') {
    margin-top: 48px;
  }

  @include respond('<=pad') {
    margin-top: 32px;
  }
}

.compat-section__title {
  color: var(--o-color-info1);
  font-weight: 600;
  text-align: center;
  @include display3;
}

.category-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 32px;
  margin-top: 40px;

  &.is-three {
    grid-template-columns: repeat(3, 1fr);
  }

  @include respond('<=laptop') {
    gap: 24px;
    margin-top: 32px;
  }

  @include respond('pad_h') {
    grid-template-columns: repeat(2, 1fr);

    &.is-three {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @include respond('<=pad_v') {
    grid-template-columns: 1fr;
    gap: 12px;
    margin-top: 24px;

    &.is-three {
      grid-template-columns: 1fr;
    }
  }
}

.category-card {
  height: auto;
  min-height: 248px;
  overflow: hidden;
  border-radius: var(--o-radius-xs);
  background-image: v-bind(cardBackground);
  background-image: v-bind(cardBackgroundSet);
  background-repeat: no-repeat;
  background-position: center;
  background-size: cover;

  @include respond('<=pad_v') {
    height: auto;
    min-height: 0;

    .category-card__inner {
      padding: 16px;
    }
  }

  .category-card__inner {
    display: flex;
    flex-direction: column;
    height: 100%;
    padding: 24px;
    box-sizing: border-box;
  }

  .category-card__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .category-card__title {
    color: var(--o-color-info1);
    font-weight: 600;
    @include h2;
  }

  .category-card__tag {
    --tag-height: 24px;
    --tag-padding: 0 12px;
    --tag-radius: var(--o-radius-xs);
    --tag-color: var(--o-color-info1);
    --tag-bg-color: var(--o-color-fill3);
    --tag-bd-color: var(--o-color-fill3);
    --tag-bd: none;

    flex-shrink: 0;

    html:not(.dark) & {
      --tag-bg-color: var(--o-color-control2-light);
      --tag-bd-color: var(--o-color-control2-light);
    }
  }

  .category-card__figure {
    display: flex;
    align-items: flex-end;
    gap: 8px;
    margin-top: 12px;
  }

  .category-card__count {
    color: var(--o-color-info2);
    font-weight: 600;
    @include h1;
  }

  .category-card__unit {
    color: var(--o-color-info2);
    @include text1;
  }

  .category-card__desc {
    flex: 1 0 auto;
    max-width: 288px;
    margin-top: 12px;
    color: var(--o-color-info2);
    @include text1;
  }

  .category-card__action {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: 4px;
    height: 40px;
    margin-top: 12px;
    color: var(--o-color-info2);
    @include text1;
  }

  .category-card__arrow {
    width: var(--o-icon_size-m);
    height: var(--o-icon_size-m);
    flex-shrink: 0;
    font-size: var(--o-icon_size-m);
  }

  html.dark & {
    background-image: v-bind(cardBackgroundDark);
    background-image: v-bind(cardBackgroundDarkSet);
  }
}

</style>
