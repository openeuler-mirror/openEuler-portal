<script setup lang="ts">
import { OButton } from '@opensig/opendesign';

withDefaults(
  defineProps<{
    active?: boolean;
    disabled?: boolean;
  }>(),
  {
    active: false,
    disabled: false,
  }
);
</script>

<template>
  <OButton
    class="ai-chip"
    :class="{ 'is-on': active }"
    variant="solid"
    size="small"
    :disabled="disabled"
    :aria-pressed="active"
  >
    <slot />
  </OButton>
</template>

<style scoped lang="scss">
.ai-chip.o-btn {
  --btn-height: 32px;
  --btn-padding: 0 15px;
  --btn-radius: var(--o-radius-xs);
  --btn-color: var(--o-color-info1);
  --btn-color-hover: var(--o-color-info1);
  --btn-color-active: var(--o-color-info1);
  --btn-bg-color: var(--o-color-control2-light);
  --btn-bg-color-hover: var(--o-color-control3-light);
  --btn-bg-color-active: var(--o-color-control3-light);
  --btn-bd-color: transparent;
  --btn-bd-color-hover: transparent;
  --btn-bd-color-active: transparent;

  font-weight: 400;
  @include text1;

  &.is-on {
    --btn-color: var(--o-color-primary1);
    --btn-color-hover: var(--o-color-primary1);
    --btn-color-active: var(--o-color-primary1);
    --btn-bg-color: transparent;
    --btn-bg-color-hover: transparent;
    --btn-bg-color-active: transparent;
    --btn-bd-color: var(--o-color-primary1);
    --btn-bd-color-hover: var(--o-color-primary1);
    --btn-bd-color-active: var(--o-color-primary1);
  }

  &.o-btn-disabled {
    --btn-bg-color-disabled: var(--o-color-fill2);
    --btn-bd-color-disabled: var(--o-color-control4);
    --btn-color-disabled: var(--o-color-info4);

    opacity: 1;
  }
}

@include respond('<=pad_v') {
  .ai-chip.o-btn {
    --btn-height: 28px;
    --btn-padding: 0 12px;
    @include tip1;
  }
}
</style>
