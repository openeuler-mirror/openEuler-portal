<script setup lang="ts">
import { OOption, OSelect } from '@opensig/opendesign';

import { useLocale } from '~@/composables/useLocale';

const props = defineProps<{ modelValue: string; options: string[] }>();
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

const { t } = useLocale();
</script>

<template>
  <div class="os-filter-row">
    <span class="os-filter-label">{{ t('compatibility.aiCardOsVersion') }}</span>
    <OSelect
      :model-value="props.modelValue"
      class="os-select"
      size="large"
      @update:model-value="emit('update:modelValue', $event)"
    >
      <OOption :label="t('compatibility.all')" value="all" />
      <OOption v-for="os in props.options" :key="os" :label="os" :value="os" />
    </OSelect>
  </div>
</template>

<style scoped lang="scss">
.os-filter-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 32px;
}

.os-filter-label {
  flex: none;
  color: var(--o-color-info1);
  @include text2;
}

.os-select {
  --_box-height: 40px;

  width: 256px;

  :deep(.o_box-main) {
    border-color: var(--o-color-control3);
  }

  :deep(.o_input) {
    @include text1;
  }
}

@include respond('<=pad_v') {
  .os-filter-row {
    align-items: stretch;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 24px;
  }

  .os-select {
    width: 100%;
  }
}
</style>
