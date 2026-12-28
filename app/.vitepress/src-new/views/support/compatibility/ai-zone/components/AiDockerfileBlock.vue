<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import { OButton, OIcon, useMessage } from '@opensig/opendesign';

import IconChevronDown from '~icons/app-new/icon-chevron-down.svg';
import IconCopy from '~icons/app-new/icon-copy.svg';

import type { AiSceneDockerfileT } from '~@/@types/type-ai-zone-api';

import { useClipboard } from '~@/composables/useClipboard';
import { useLocale } from '~@/composables/useLocale';

const props = defineProps<{ dockerfile: AiSceneDockerfileT }>();

const { t } = useLocale();
const message = useMessage();

const PREVIEW_LINES = 8;

const expanded = ref(false);
const allLines = computed(() => props.dockerfile.content.split('\n'));
const lines = computed(() => allLines.value.length);
const previewLines = computed(() =>
  expanded.value ? allLines.value : allLines.value.slice(0, PREVIEW_LINES)
);

watch(
  () => props.dockerfile,
  () => {
    expanded.value = false;
  }
);

const isComment = (line: string) => /^\s*#/.test(line);

const chip = computed(() => props.dockerfile.label.split('-')[1] ?? '');
const meta = computed(() =>
  [t('compatibility.aiSceneOfficial'), chip.value, props.dockerfile.osSeries]
    .filter(Boolean)
    .join(' · ')
);

const tokenizedLines = computed(() =>
  previewLines.value.map((line) => {
    if (isComment(line)) return [{ text: line, type: 'comment' }];
    const matched = line.match(
      /^(\s*(?:(?:ARG|ENV|export)\s+)?[A-Za-z_][A-Za-z0-9_]*=)(.*)$/
    );
    if (matched) {
      return [
        { text: matched[1], type: 'key' },
        { text: matched[2], type: 'value' },
      ];
    }
    return [{ text: line, type: 'plain' }];
  })
);

const copy = (event: MouseEvent) => {
  useClipboard({
    text: props.dockerfile.content,
    target: event,
    success: () => message.success({ content: t('compatibility.aiCardCopied') }),
  });
};
</script>

<template>
  <div class="dockerfile">
    <div class="dockerfile-head">
      <span class="dockerfile-title">Dockerfile</span>
      <span class="dockerfile-meta">{{ meta }}</span>
    </div>

    <div class="dockerfile-body" :class="{ 'is-expanded': expanded }">
      <OButton
        class="copy"
        variant="text"
        size="small"
        :aria-label="t('compatibility.aiCardCopy')"
        @click="copy"
      >
        <OIcon><IconCopy /></OIcon>
      </OButton>
      <pre><code><span v-for="(line, index) in tokenizedLines" :key="index"><span
        v-for="(token, tokenIndex) in line"
        :key="tokenIndex"
        :class="`is-${token.type}`"
      >{{ token.text }}</span>{{ index < tokenizedLines.length - 1 ? '\n' : '' }}</span></code></pre>
    </div>

    <div v-if="lines > PREVIEW_LINES" class="dockerfile-foot">
      <span v-if="lines > PREVIEW_LINES && !expanded">
        {{ t('compatibility.aiScenePartial', { count: lines }) }}
      </span>
      <OButton class="toggle" variant="text" size="small" @click="expanded = !expanded">
        {{ expanded ? t('compatibility.aiSceneCollapseAll') : t('compatibility.aiSceneExpandAll') }}
        <OIcon class="toggle-icon" :class="{ 'is-up': expanded }">
          <IconChevronDown />
        </OIcon>
      </OButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
.dockerfile {
  margin-top: 32px;
}

.dockerfile-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px;
}

.dockerfile-title {
  color: var(--o-color-info1);
  font-weight: 600;
  @include text2;
}

.dockerfile-meta {
  color: var(--o-color-info3);
  @include text1;
}

.dockerfile-body {
  position: relative;
  max-height: 200px;
  margin-top: 12px;
  overflow: hidden;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill3);

  &.is-expanded {
    max-height: none;
  }
}

.copy.o-btn {
  --btn-height: 24px;
  --btn-padding: 0;
  --btn-color: var(--o-color-info2);
  --btn-color-hover: var(--o-color-primary1);

  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
  border: 0;
  font-size: 24px;
}

pre {
  max-width: 100%;
  overflow-x: auto;
  margin: 0;
  padding: 12px 36px 12px 12px;
}

code {
  color: var(--o-color-info1);
  font-family: var(--o-font_family-code);
  white-space: pre;
  @include tip1;
}

.is-comment {
  color: var(--o-color-success3);
}

.is-key {
  color: var(--o-color-primary1);
}

.is-value {
  color: var(--o-color-danger3);
}

.dockerfile-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-top: 12px;
  padding: 8px 0;
  color: var(--o-color-info3);
  @include text1;
}

.toggle.o-btn {
  --btn-padding: 0;
  --btn-height: 24px;
  --btn-color: var(--o-color-info2);
  --btn-color-hover: var(--o-color-primary1);

  margin-left: auto;
  border: 0;
  @include text1;
}

.toggle-icon {
  margin-left: 4px;
  font-size: 24px;
  transition: transform var(--o-duration-s) var(--o-easing-standard);

  &.is-up {
    transform: rotate(180deg);
  }
}

@include respond('<=pad_v') {
  pre {
    padding: 12px 16px;
  }
}
</style>
