<script setup lang="ts">
import AiRichText from '~@/views/support/compatibility/ai-zone/components/AiRichText.vue';

import emptyGuideImage from '~@/assets/images/ai-zone/empty-guide.png';

import { useLocale } from '~@/composables/useLocale';

defineProps<{ guide: string }>();
const { t } = useLocale();
</script>

<template>
  <div v-if="guide?.trim()" class="deploy-guide">
    <AiRichText :content="guide" />
  </div>
  <div v-else class="empty-guide">
    <img class="empty-guide__image" :src="emptyGuideImage" alt="" />
    <p class="empty-guide__text">{{ t('compatibility.aiCardNoGuide') }}</p>
  </div>
</template>

<style scoped lang="scss">
.deploy-guide {
  margin-top: 24px;

  :deep(.code-block) {
    margin: 16px 0;
  }
}

.empty-guide {
  margin-top: 16px;
  padding: 24px 0;
  text-align: center;
}

.empty-guide__image {
  display: block;
  width: 240px;
  max-width: 100%;
  height: auto;
  margin: 0 auto;
}

.empty-guide__text {
  margin: 8px 0 0;
  color: var(--o-color-info3);
  @include text1;
}
</style>
