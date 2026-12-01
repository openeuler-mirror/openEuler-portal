<script setup lang="ts">
import { OButton, OTag } from '@opensig/opendesign';

import type { AiDeploymentQuantT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';

defineProps<{ quants: AiDeploymentQuantT[]; modelValue: string }>();
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

const { t } = useLocale();
</script>

<template>
  <div class="quant-list">
    <OButton
      v-for="quant in quants"
      :key="quant.id"
      class="quant-chip"
      :class="{ 'is-active': modelValue === quant.id }"
      variant="solid"
      :disabled="!quant.enabled"
      @click="emit('update:modelValue', quant.id)"
    >
      <span class="quant-chip__name">
        {{ quant.name }}
        <OTag v-if="quant.recommended" class="tag">
          {{ t('compatibility.aiCardRecommended') }}
        </OTag>
      </span>
      <span class="quant-chip__meta">
        <template v-if="quant.weightSize">
          {{ t('compatibility.aiCardVolume') }} {{ quant.weightSize }}
        </template>
        <template v-if="quant.vram">
          · {{ t('compatibility.aiCardVram') }} {{ quant.vram }}
        </template>
        <template v-if="quant.suggestMulti"> · {{ t('compatibility.aiCardMulti') }}</template>
      </span>
    </OButton>
  </div>
</template>

<style scoped lang="scss">
.quant-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 16px;
}

.quant-chip.o-btn {
  --btn-height: 60px;
  --btn-padding: 3px 16px;
  --btn-radius: var(--o-radius-xs);
  --btn-color: var(--o-color-info1);
  --btn-color-hover: var(--o-color-info1);
  --btn-bg-color: var(--o-color-control2-light);
  --btn-bg-color-hover: var(--o-color-control3-light);
  --btn-bd-color: transparent;
  --btn-bd-color-hover: transparent;

  display: flex;
  width: auto;
  min-width: 207px;
  min-height: 60px;
  max-width: 100%;
  height: auto;
  flex: 0 0 auto;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  gap: 4px;
  text-align: left;

  &.is-active {
    --btn-bd-color: var(--o-color-primary1);
    --btn-bd-color-hover: var(--o-color-primary1);
    --btn-color: var(--o-color-primary1);
    --btn-color-hover: var(--o-color-primary1);
    --btn-bg-color: transparent;
    --btn-bg-color-hover: transparent;
  }

  &.o-btn-disabled {
    --btn-bg-color-disabled: var(--o-color-fill2);
    --btn-bd-color-disabled: var(--o-color-control4);
    --btn-color-disabled: var(--o-color-info4);

    opacity: 1;

    .quant-chip__meta {
      color: var(--o-color-info4);
    }
  }
}

.quant-chip__name {
  display: flex;
  align-items: center;
  gap: 4px;
  font-weight: 400;
  @include text1;

  .quant-chip.is-active & {
    font-weight: 600;
  }
}

.quant-chip__meta {
  color: var(--o-color-info3);
  white-space: nowrap;
  @include text1;
}

.tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  --tag-bg-color: var(--o-color-success4-light);
  --tag-color: var(--o-color-success3);
  @include tip2;
}

@include respond('<=pad_v') {
  .quant-chip.o-btn {
    width: 100%;
    min-width: 0;
  }
}
</style>
