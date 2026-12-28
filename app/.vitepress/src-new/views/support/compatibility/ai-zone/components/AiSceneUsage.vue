<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vitepress';
import { OButton, OTable, OTag } from '@opensig/opendesign';

import AiCodeBlock from '~@/views/support/compatibility/ai-zone/components/AiCodeBlock.vue';
import AiRichText from '~@/views/support/compatibility/ai-zone/components/AiRichText.vue';

import type { AiSceneDetailT, AiSceneStepT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';

defineProps<{
  requirements: AiSceneDetailT['requirements'];
  runCommand: string;
  verifySteps: AiSceneStepT[];
  recordHref: string;
}>();

const { t } = useLocale();
const router = useRouter();

/** 使用要求表格列宽，集中维护设计稿比例。 */
const COLUMN_WIDTHS = {
  item: '27%',
  value: '61%',
  remark: '12%',
} as const;

const columns = computed(() => [
  { label: t('compatibility.aiSceneReqItem'), key: 'item', style: `width: ${COLUMN_WIDTHS.item}` },
  {
    label: t('compatibility.aiSceneReqValue'),
    key: 'value',
    style: `width: ${COLUMN_WIDTHS.value}`,
  },
  {
    label: t('compatibility.aiSceneReqRemark'),
    key: 'remark',
    style: `width: ${COLUMN_WIDTHS.remark}`,
  },
]);
</script>

<template>
  <section class="usage-panel">
    <h2 class="panel-title">{{ t('compatibility.aiSceneUsageGuide') }}</h2>

    <OTable :columns="columns" :data="requirements" class="req-table">
      <template #td_item="{ row }">{{ row.item }}</template>
      <template #td_value="{ row }">{{ row.value || '—' }}</template>
      <template #td_remark="{ row }">
        <OTag v-if="row.remark" class="tag">{{ row.remark }}</OTag>
        <span v-else>—</span>
      </template>
    </OTable>

    <p class="req-note">
      {{ t('compatibility.aiSceneReqNote') }}
      <OButton class="req-link" variant="text" size="small" @click="router.go(recordHref)">
        {{ t('compatibility.aiSceneViewCertRecord') }}
      </OButton>
    </p>

    <h3 class="sub-title">{{ t('compatibility.aiSceneStartContainer') }}</h3>
    <AiCodeBlock :code="runCommand" />

    <h3 class="sub-title">{{ t('compatibility.aiSceneServiceVerify') }}</h3>
    <div v-if="verifySteps.length" class="verify-list">
      <div v-for="(step, index) in verifySteps" :key="step.sortOrder" class="verify-item">
        <div class="verify-head">
          <span class="verify-index">{{ index + 1 }}</span>
          <span class="verify-title">{{ step.title }}</span>
        </div>
        <AiRichText :content="step.body" />
      </div>
    </div>
    <p v-else class="empty">{{ t('compatibility.aiSceneNoVerify') }}</p>
  </section>
</template>

<style scoped lang="scss">
.usage-panel {
  padding: 24px;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);

  @include respond('>laptop') {
    padding: 40px 32px;
  }
}

.panel-title {
  margin: 0;
  color: var(--o-color-info1);
  font-weight: 600;
  @include h2;
}

.req-note {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  column-gap: 4px;
  margin: 8px 0 0;
  color: var(--o-color-info2);
  @include text1;
}

.req-link.o-btn {
  --btn-padding: 0;
  --btn-height: 24px;
  --btn-color: var(--o-color-primary1);
  --btn-color-hover: var(--o-color-primary2);

  font-size: var(--o-font_size-text1);
  line-height: var(--o-line_height-text1);
}

.sub-title {
  margin: 32px 0 0;
  color: var(--o-color-info1);
  font-weight: 600;
  @include text2;
}

.req-table {
  --table-head-cell-height: 44px;
  --table-cell-height: 48px;
  --table-head-bg: var(--o-color-fill2);
  --table-head-color: var(--o-color-info1);
  --table-head-cell-padding: 12px 0;
  --table-cell-padding: 12px 0;
  --table-edge-padding: 32px;
  --table-border-width: 0px;
  --h-border-width: 0px;

  margin-top: 32px;

  :deep(th),
  :deep(td) {
    padding-right: 32px;
    padding-left: 0;
    border-bottom: 0;
    @include text1;
  }

  :deep(th) {
    font-weight: 600;
  }

  :deep(thead th) {
    border-bottom: 0;
    box-shadow: inset 0 -1px 0 var(--o-color-primary1);
  }

  :deep(tbody td) {
    box-shadow: inset 0 -1px 0 var(--o-color-control4);
  }

  :deep(tbody tr:last-child td) {
    box-shadow: none;
  }
}

.tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  --tag-bg-color: var(--o-color-success4-light);
  --tag-color: var(--o-color-success3);
  vertical-align: top;
  @include tip2;
}

.verify-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
  margin-top: 16px;

  :deep(th),
  :deep(td) {
    @include tip1;
  }
}

.verify-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.verify-index {
  display: inline-flex;
  width: 24px;
  height: 24px;
  flex: none;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: var(--o-color-white);
  background-color: var(--o-color-primary1);
  font-weight: 500;
  @include text1;
}

.verify-title {
  color: var(--o-color-info1);
  font-weight: 600;
  @include text1;
}

.empty {
  margin-top: 16px;
  padding: 16px 0;
  color: var(--o-color-info3);
  @include text1;
}

.usage-panel {
  :deep(.code-copy.o-btn) {
    --btn-padding: 0;

    top: 12px;
    right: 12px;
    border: 0;
    font-size: 24px;
  }

  :deep(.code-block) {
    pre {
      padding: 12px 36px 12px 12px;
    }

    code {
      font-family: var(--o-font_family-code);
    }

    .is-comment {
      color: var(--o-color-success3);
    }
  }
}

.verify-item :deep(.code-block) {
  margin: 8px 0 0 32px;

  pre {
    padding: 8px 16px;
  }
}

@include respond('<=laptop') {
  .usage-panel {
    padding: 24px;
  }
}

@include respond('<=pad_v') {
  .usage-panel {
    padding: 16px;
  }
}
</style>
