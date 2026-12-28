<script setup lang="ts">
import { ref } from 'vue';
import { OCollapse, OCollapseItem, OLink } from '@opensig/opendesign';

import type { AiZoneCardT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { buildAiCardHref } from '~@/utils/ai-zone';
import { normalizeAiOsVersions } from '~@/utils/ai-zone';

defineProps<{ cards: AiZoneCardT[] }>();

const { locale, t } = useLocale();

const active = ref<string[]>([]);

const cardLink = (cardId: string) => buildAiCardHref({ locale: locale.value, id: cardId });
</script>

<template>
  <OCollapse v-model="active" accordion class="card-collapse">
    <OCollapseItem v-for="card in cards" :key="card.id" :value="card.id">
      <template #title>
        <div class="collapse-title">
          <span class="cell-main">{{ card.model }}</span>
          <span class="cell-sub">{{ card.vendor }}</span>
        </div>
      </template>
      <div class="collapse-body">
        <div class="info-item">
          <span class="label">{{ t('compatibility.aiZoneChip') }}</span>
          <span class="text">{{ card.chip }}</span>
        </div>
        <div class="info-item">
          <span class="label">{{ t('compatibility.aiZoneCertifiedOs') }}</span>
          <span class="text">{{ normalizeAiOsVersions(card.osVersionsShort).sort((a, b) => a.localeCompare(b)).join(' / ') }}</span>
        </div>
        <div class="info-item">
          <span class="label">{{ t('compatibility.aiZoneVerifiedFrameworks') }}</span>
          <span class="text">{{ card.verifiedFrameworkCount }}/{{ card.frameworkCount }}</span>
        </div>
        <div class="info-item">
          <span class="label">{{ t('compatibility.aiZoneDeployPlans') }}</span>
          <span class="text">
            {{
              card.deployPlanCount
                ? t('compatibility.aiZonePlanCount', { count: card.deployPlanCount })
                : t('compatibility.aiZoneNone')
            }}
          </span>
        </div>
        <OLink color="primary" :href="cardLink(card.id)" :hover-underline="false" class="card-link">
          {{ t('compatibility.aiZoneViewCard') }}
        </OLink>
      </div>
    </OCollapseItem>
  </OCollapse>
</template>

<style scoped lang="scss">
.card-collapse {
  overflow: auto;
}

.collapse-title {
  display: flex;
  flex-direction: column;
}

.cell-main {
  color: var(--o-color-info1);
  @include text1;
}

.cell-sub {
  margin-top: 4px;
  color: var(--o-color-info3);
  @include tip1;
}

.collapse-body {
  .info-item {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    @include tip1;
  }

  .info-item + .info-item {
    margin-top: 12px;
  }

  .label {
    color: var(--o-color-info3);
  }

  .text {
    color: var(--o-color-info1);
    text-align: right;
  }

  .card-link {
    margin-top: 16px;
    @include text1;
  }
}
</style>
