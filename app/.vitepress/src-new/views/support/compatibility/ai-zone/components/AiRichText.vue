<script lang="ts">
import { computed, defineComponent, h, Fragment, type VNode } from 'vue';
import Markdown from 'markdown-it';
import { OLink } from '@opensig/opendesign';

import IconExternalLink from '~icons/app-new/icon-external-link.svg';

import AiCodeBlock from '~@/views/support/compatibility/ai-zone/components/AiCodeBlock.vue';

const md = new Markdown({ html: false, linkify: true });

type MdToken = ReturnType<typeof md.parse>[number];
type InlineChild = string | VNode;

const findClosing = (
  tokens: MdToken[],
  start: number,
  openType: string,
  closeType: string
) => {
  let depth = 0;
  for (let index = start + 1; index < tokens.length; index += 1) {
    if (tokens[index].type === openType) depth += 1;
    if (tokens[index].type === closeType) {
      if (depth === 0) return index;
      depth -= 1;
    }
  }
  return tokens.length;
};

const renderInline = (children: MdToken[] | null): InlineChild[] => {
  if (!children?.length) return [];
  const nodes: InlineChild[] = [];
  let index = 0;
  while (index < children.length) {
    const token = children[index];
    switch (token.type) {
      case 'text':
        nodes.push(token.content);
        break;
      case 'code_inline':
        nodes.push(h('code', token.content));
        break;
      case 'softbreak':
        nodes.push(' ');
        break;
      case 'hardbreak':
        nodes.push(h('br'));
        break;
      case 'strong_open': {
        const close = findClosing(children, index, 'strong_open', 'strong_close');
        nodes.push(h('strong', renderInline(children.slice(index + 1, close))));
        index = close;
        break;
      }
      case 'em_open': {
        const close = findClosing(children, index, 'em_open', 'em_close');
        nodes.push(h('em', renderInline(children.slice(index + 1, close))));
        index = close;
        break;
      }
      case 'link_open': {
        const close = findClosing(children, index, 'link_open', 'link_close');
        const href = token.attrGet('href') ?? '';
        const external = /^https?:\/\//i.test(href);
        const label = renderInline(children.slice(index + 1, close));
        if (external) {
          label.push(h(IconExternalLink, { class: 'ai-rich__external-icon' }));
        }
        nodes.push(
          h(
            OLink,
            {
              href,
              color: 'primary',
              hoverUnderline: true,
              class: 'ai-rich__link',
              ...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {}),
            },
            label
          )
        );
        index = close;
        break;
      }
      case 'image':
        nodes.push(
          h('img', {
            src: token.attrGet('src') ?? '',
            alt: token.content,
          })
        );
        break;
      default:
        break;
    }
    index += 1;
  }
  return nodes;
};

const renderBlocks = (tokens: MdToken[], start = 0, end = tokens.length): VNode[] => {
  const nodes: VNode[] = [];
  let index = start;
  while (index < end) {
    const token = tokens[index];
    if (token.type === 'inline') {
      nodes.push(h(Fragment, renderInline(token.children)));
    } else if (token.type === 'fence' || token.type === 'code_block') {
      nodes.push(h(AiCodeBlock, { code: token.content.trim() }));
    } else if (token.type === 'hr') {
      nodes.push(h('hr'));
    } else if (token.type.endsWith('_open')) {
      const closeType = token.type.replace(/_open$/, '_close');
      const close = findClosing(tokens, index, token.type, closeType);
      const children = renderBlocks(tokens, index + 1, close);
      if (!(token.type === 'paragraph_open' && token.hidden)) {
        nodes.push(h(token.tag || 'div', children));
      } else {
        nodes.push(...children);
      }
      index = close;
    }
    index += 1;
  }
  return nodes;
};

export default defineComponent({
  props: {
    content: { type: String, default: '' },
    command: { type: Boolean, default: false },
  },
  setup(props) {
    const codeOnly = computed(() => !!props.command && !props.content.includes('```'));
    const tokens = computed(() => {
      if (!props.content || codeOnly.value) return [];
      return md.parse(props.content, {});
    });

    return () =>
      h(
        'div',
        { class: 'ai-rich' },
        codeOnly.value
          ? h(AiCodeBlock, { code: props.content.trim() })
          : renderBlocks(tokens.value)
      );
  },
});
</script>

<style scoped lang="scss">
.ai-rich {
  color: var(--o-color-info1);
  overflow-wrap: anywhere;
  @include text1;
}

.ai-rich > :first-child {
  margin-top: 0;
}

.ai-rich h2,
.ai-rich h3 {
  margin: 24px 0 16px;
  color: var(--o-color-info1);
  font-weight: 600;
  @include text2;
}

.ai-rich p {
  margin: 0 0 16px;
}

.ai-rich ul,
.ai-rich ol {
  margin: 0 0 16px;
  padding-left: 24px;
}

.ai-rich li {
  margin: 0 0 4px;
}

.ai-rich code {
  padding: 0 4px;
  border-radius: var(--o-radius-xs);
  font-family: var(--o-font_family-code);
  background-color: var(--o-color-fill3);
  @include tip1;
}

.ai-rich table {
  width: 100%;
  margin: 16px 0;
  border-collapse: collapse;

  th,
  td {
    padding: 8px 12px;
    border: 1px solid var(--o-color-control4);
    text-align: left;
  }
}

.ai-rich hr {
  margin: 16px 0;
  border: 0;
  border-top: 1px solid var(--o-color-control4);
}

.ai-rich :deep(.ai-rich__link .o-link-main),
.ai-rich :deep(.ai-rich__link .o-link-label) {
  display: inline-flex;
  align-items: center;
}

.ai-rich__external-icon {
  flex: none;
  width: 1.25em;
  height: 1.25em;
  margin-left: 4px;
}
</style>
