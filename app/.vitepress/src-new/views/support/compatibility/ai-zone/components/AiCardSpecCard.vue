<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vitepress';
import { OButton, OTag } from '@opensig/opendesign';

import IconChevronRightThin from '~icons/app-new/icon-chevron-right-thin.svg';

import type { AiCardDetailT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { formatAiDate } from '~@/utils/ai-zone';

const props = defineProps<{ detail: AiCardDetailT; recordHref: string }>();

const { t } = useLocale();
const router = useRouter();

const driverDisplay = computed(
  () => props.detail.driverDisplay || props.detail.driverName || ''
);
const certText = computed(() =>
  props.detail.recordedOn
    ? `${props.detail.certificationLabel} · ${formatAiDate(props.detail.recordedOn)}`
    : props.detail.certificationLabel
);
</script>

<template>
  <section class="spec-card">
    <div class="spec-grid">
      <div class="spec">
        <span class="spec__label">{{ t('compatibility.aiCardVendor') }}</span>
        <span class="spec__value">{{ detail.vendor }}</span>
      </div>
      <div class="spec">
        <span class="spec__label">{{ t('compatibility.aiCardChip') }}</span>
        <span class="spec__value">{{ detail.chip }}</span>
      </div>
      <div class="spec">
        <span class="spec__label">{{ t('compatibility.aiCardDriver') }}</span>
        <span class="spec__value">{{ driverDisplay }}</span>
      </div>
      <div class="spec">
        <span class="spec__label">{{ t('compatibility.aiCardCertStatus') }}</span>
        <span class="spec__value spec__value--status">
          <OTag color="success">{{ certText }}</OTag>
          <OButton class="record-link" variant="text" size="small" @click="router.go(recordHref)">
            {{ t('compatibility.aiCardViewRecord') }}<IconChevronRightThin class="record-icon" />
          </OButton>
        </span>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.spec-card {
  position: relative;
  overflow: hidden;
  margin-top: 32px;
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

.spec-grid {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 32px;
  padding: 32px;
}

.spec {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
}

.spec__label {
  color: var(--o-color-info3);
  @include text2;
}

.spec__value {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
  min-height: 24px;
  color: var(--o-color-info1);
  font-weight: 600;
  overflow-wrap: anywhere;
  @include text1;
}

.link-icon {
  width: 16px;
  height: 16px;
}

.record-link.o-btn {
  --btn-padding: 0;
  --btn-height: 24px;
  --btn-color: var(--o-color-primary1);
  --btn-color-hover: var(--o-color-primary2);

  font-weight: 400;
  @include text1;
}

.record-icon {
  width: 16px;
  height: 16px;
  margin-left: 4px;
  vertical-align: -2px;
}

html.dark .spec-card {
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

@include respond('<=laptop') {
  .spec-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 32px;
  }
}

@include respond('<=pad_v') {
  .spec-card {
    margin-top: 16px;
  }

  .spec-grid {
    grid-template-columns: 1fr;
    gap: 16px;
    padding: 16px;
  }
}
</style>
