<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { OCard, OLink, OSkeleton, OSkeletonText } from '@opensig/opendesign';

import ContentWrapper from '~@/components/ContentWrapper.vue';

import { getAiZoneCards } from '~@/api/api-ai-zone';
import type { AiZoneCardT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { buildAiCardHref } from '~@/utils/ai-zone';

const { locale, t } = useLocale();

const cards = ref<AiZoneCardT[]>([]);
const loading = ref(true);

onMounted(async () => {
  try {
    const first = await getAiZoneCards(locale.value, { page: 1, pageSize: 50 });
    const pageCount = Math.ceil((first.total ?? 0) / 50);
    const rest = await Promise.all(
      Array.from({ length: Math.max(pageCount - 1, 0) }, (_, index) =>
        getAiZoneCards(locale.value, { page: index + 2, pageSize: 50 })
      )
    );
    cards.value = [first, ...rest].flatMap((item) => item?.items ?? []);
  } catch {
    cards.value = [];
  } finally {
    loading.value = false;
  }
});
</script>

<template>
  <ContentWrapper :vertical-padding="['32px', '72px']">
    <h1 class="picker-title">{{ t('compatibility.aiCardPickTitle') }}</h1>
    <p class="picker-desc">{{ t('compatibility.aiCardPickDesc') }}</p>
    <div v-if="loading" class="picker-grid" aria-busy="true">
      <OSkeleton
        v-for="index in 6"
        :key="index"
        animation
        class="picker-skeleton"
      >
        <template #template>
          <OSkeletonText class="picker-skeleton__title" :rows="1" />
          <OSkeletonText class="picker-skeleton__meta" :rows="1" />
          <OSkeletonText class="picker-skeleton__action" :rows="1" />
        </template>
      </OSkeleton>
    </div>
    <div v-else class="picker-grid">
      <OCard v-for="card in cards" :key="card.id" class="picker-card">
        <h2 class="picker-card__model">{{ card.model }}</h2>
        <p class="picker-card__meta">{{ card.vendor }} · {{ card.chip }}</p>
        <OLink
          :href="buildAiCardHref({ locale, id: card.id })"
          color="primary"
          :hover-underline="false"
        >
          {{ t('compatibility.aiZoneViewCard') }}
        </OLink>
      </OCard>
    </div>
  </ContentWrapper>
</template>

<style scoped lang="scss">
.picker-title {
  color: var(--o-color-info1);
  font-weight: 500;
  @include h2;
}

.picker-desc {
  margin-top: 8px;
  color: var(--o-color-info3);
  @include text1;
}

.picker-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  margin-top: 24px;
}

.picker-skeleton {
  min-height: 156px;
  padding: 24px;
  border: 1px solid var(--o-color-control4);
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);

  .picker-skeleton__title {
    width: 60%;
    height: 24px;
  }

  .picker-skeleton__meta {
    width: 80%;
    height: 20px;
  }

  .picker-skeleton__action {
    width: 40%;
    height: 20px;
  }
}

.picker-card {
  height: 100%;

  :deep(.el-card__body) {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
    padding: 24px;
  }
}

.picker-card__model {
  color: var(--o-color-info1);
  font-weight: 600;
  @include text1;
}

.picker-card__meta {
  color: var(--o-color-info3);
  @include tip1;
}
</style>
