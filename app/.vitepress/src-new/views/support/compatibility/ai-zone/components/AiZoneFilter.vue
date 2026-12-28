<script setup lang="ts">
import { ref, computed } from 'vue';
import { OButton, OIcon, OInput } from '@opensig/opendesign';

import AiChip from '~@/views/support/compatibility/ai-zone/components/AiChip.vue';

import IconSearch from '~icons/app-new/icon-search.svg';
import IconChevronDown from '~icons/app-new/icon-chevron-down.svg';

import { useLocale } from '~@/composables/useLocale';

const props = defineProps<{
  osOptions: string[];
  frameworks: Array<{ id: string; name: string }>;
  osSeries: string;
  frameworkId: string;
  keyword: string;
  total: number;
}>();

const emit = defineEmits<{
  (e: 'update:osSeries', value: string): void;
  (e: 'update:frameworkId', value: string): void;
  (e: 'update:keyword', value: string): void;
}>();

const { t } = useLocale();

const OS_COLLAPSED_COUNT = 10;

const osExpanded = ref(false);
const hasMoreOs = computed(() => props.osOptions.length > OS_COLLAPSED_COUNT);
const visibleOs = computed(() =>
  osExpanded.value ? props.osOptions : props.osOptions.slice(0, OS_COLLAPSED_COUNT)
);

const keywordModel = computed({
  get: () => props.keyword,
  set: (value: string) => emit('update:keyword', value),
});
</script>

<template>
  <div class="ai-filter">
    <div class="filter-group">
      <span class="filter-group__label">{{ t('compatibility.aiZoneOsSeries') }}</span>
      <div class="filter-group__body">
        <div class="chips">
          <AiChip :active="osSeries === 'all'" @click="emit('update:osSeries', 'all')">
            {{ t('compatibility.all') }}
          </AiChip>
          <AiChip
            v-for="item in visibleOs"
            :key="item"
            :active="osSeries === item"
            @click="emit('update:osSeries', item)"
          >
            {{ item }}
          </AiChip>
          <AiChip v-if="hasMoreOs && !osExpanded" class="chip--more" @click="osExpanded = true">
            ···
          </AiChip>
        </div>
      </div>
      <OButton
        v-if="hasMoreOs"
        class="expand-btn"
        variant="text"
        size="small"
        @click="osExpanded = !osExpanded"
      >
        {{ osExpanded ? t('compatibility.aiZoneCollapse') : t('compatibility.aiZoneExpand') }}
        <IconChevronDown class="expand-btn__icon" :class="{ 'is-up': osExpanded }" />
      </OButton>
    </div>

    <div class="filter-group filter-group--single">
      <span class="filter-group__label">{{ t('compatibility.aiZoneFrameworkFilter') }}</span>
      <div class="filter-group__body">
        <div class="chips">
          <AiChip
            :active="frameworkId === 'all'"
            @click="emit('update:frameworkId', 'all')"
          >
            {{ t('compatibility.all') }}
          </AiChip>
          <AiChip
            v-for="framework in frameworks"
            :key="framework.id"
            :active="frameworkId === framework.id"
            @click="emit('update:frameworkId', framework.id)"
          >
            {{ framework.name }}
          </AiChip>
        </div>
      </div>
    </div>

    <div class="search-row">
      <OInput
        v-model="keywordModel"
        :placeholder="t('compatibility.aiZoneSearchPlaceholder')"
        clearable
        class="zone-search"
      >
        <template #prefix>
          <OIcon><IconSearch /></OIcon>
        </template>
      </OInput>
      <span v-if="total === 0" class="search-count">
        {{ t('compatibility.aiZoneCardTotal', { count: total }) }}
      </span>
    </div>
  </div>
</template>

<style scoped lang="scss">
.ai-filter {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 48px 56px;
  background-color: var(--o-color-fill2);
}

.filter-group {
  display: flex;
  align-items: flex-start;
  padding-bottom: 23px;
  border-bottom: 1px solid var(--o-color-control4);
}

.filter-group__label {
  flex: none;
  width: auto;
  min-width: 64px;
  margin-right: 40px;
  color: var(--o-color-info1);
  font-weight: 500;
  white-space: nowrap;
  @include text1;
  line-height: 32px;
}

.filter-group__body {
  flex: 1;
  min-width: 0;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 8px;
}

.chip--more {
  min-width: 56px;
}

.expand-btn.o-btn {
  --btn-padding: 0;
  --btn-height: 32px;
  --btn-color: var(--o-color-primary1);
  --btn-color-hover: var(--o-color-primary2);

  flex: none;
  margin-left: 16px;
  @include text1;
}

.expand-btn__icon {
  width: 24px;
  height: 24px;
  color: var(--o-color-primary1);

  &.is-up {
    transform: rotate(180deg);
  }
}

.search-row {
  display: flex;
  align-items: center;
  gap: 24px;
}

.search-count {
  flex: none;
  color: var(--o-color-info3);
  white-space: nowrap;
  @include text1;
}

.zone-search {
  --_box-height: 40px;

  width: 480px;
  min-width: 0;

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

@include respond('<=laptop') {
  .ai-filter {
    gap: 24px;
    padding: 32px;
  }

  .filter-group__label {
    margin-right: 24px;
  }

  .zone-search {
    width: 400px;
  }
}

@include respond('pad_h') {
  .ai-filter {
    padding: 24px;
  }

  .zone-search {
    width: 100%;
  }
}

@include respond('<=pad_v') {
  .ai-filter {
    gap: 16px;
    padding: 16px;
  }

  .filter-group {
    flex-wrap: wrap;
    padding-bottom: 16px;
  }

  .filter-group__label {
    width: 100%;
    margin-right: 0;
    margin-bottom: 8px;
    line-height: 24px;
  }

  .filter-group__body {
    flex: 0 0 100%;
    width: 100%;
  }

  .search-row {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .search-count {
    white-space: normal;
  }

  .zone-search {
    width: 100%;
  }

  .expand-btn {
    margin-left: auto;
  }
}
</style>
