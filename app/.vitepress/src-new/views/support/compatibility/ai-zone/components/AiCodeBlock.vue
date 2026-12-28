<script setup lang="ts">
import { computed } from 'vue';
import { OButton, OIcon, useMessage } from '@opensig/opendesign';

import IconCopy from '~icons/app-new/icon-copy.svg';

import { useClipboard } from '~@/composables/useClipboard';
import { useLocale } from '~@/composables/useLocale';

const props = defineProps<{ code?: string | null }>();

const { t } = useLocale();
const message = useMessage();

const isComment = (line: string) => /^\s*#/.test(line);

const tokenizedLines = computed(() =>
  (props.code ?? '').split('\n').map((line) => {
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
  if (!props.code) return;
  useClipboard({
    text: props.code,
    target: event,
    success: () => message.success({ content: t('compatibility.aiCardCopied') }),
  });
};
</script>

<template>
  <div v-if="code" class="code-block">
    <OButton
      class="code-copy"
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
</template>

<style scoped lang="scss">
.code-block {
  position: relative;
  margin-top: 16px;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill3);
}

.code-copy.o-btn {
  --btn-height: 24px;
  --btn-padding: 0 4px;
  --btn-color: var(--o-color-info2);
  --btn-color-hover: var(--o-color-primary1);

  position: absolute;
  top: 12px;
  right: 11px;
  z-index: 1;
  font-size: 24px;
}

pre {
  max-width: 100%;
  overflow-x: auto;
  margin: 0;
  padding: 12px;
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

@include respond('<=pad_v') {
  pre {
    padding: 16px;
  }
}
</style>
