<script setup lang="ts">
import { ref, computed, watch } from 'vue';
import {
  OButton,
  ODropdown,
  ODropdownItem,
  OIcon,
  OPagination,
  OTable,
  OTag,
  useMessage,
} from '@opensig/opendesign';

import IconFilter from '~icons/app-new/icon-filter.svg';

import type { AiSceneDetailT } from '~@/@types/type-ai-zone-api';

import { useClipboard } from '~@/composables/useClipboard';
import { useLocale } from '~@/composables/useLocale';
import { useScreen } from '~@/composables/useScreen';
import { matchAiArch, splitAiArch } from '~@/utils/ai-zone';

const props = defineProps<{ scene: AiSceneDetailT }>();

const { t } = useLocale();
const { lePadV } = useScreen();
const message = useMessage();

const PAGE_SIZE = 10;

const os = ref('');
const arch = ref('');
const componentVersion = ref('');
const page = ref(1);

const archOptions = computed(() =>
  props.scene.archOptions.filter((item) => item.enabled).map((item) => item.id)
);

const filteredTags = computed(() =>
  props.scene.tags.filter((tag) => {
    if (os.value && tag.os !== os.value) return false;
    if (arch.value && !matchAiArch(tag.arch, arch.value)) return false;
    if (componentVersion.value && tag.componentVersion !== componentVersion.value) return false;
    return true;
  })
);

const pagedTags = computed(() =>
  filteredTags.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE)
);

/** 镜像获取表格列宽，集中维护设计稿比例。 */
const COLUMN_WIDTHS = {
  tag: '32.57%',
  os: '12.64%',
  version: '15.52%',
  arch: '12.64%',
  updatedOn: '11.69%',
  action: '14.94%',
} as const;

const columns = computed(() => [
  { label: t('compatibility.aiSceneImageTag'), key: 'tag', style: `width: ${COLUMN_WIDTHS.tag}` },
  { label: t('compatibility.aiSceneBaseOs'), key: 'os', style: `width: ${COLUMN_WIDTHS.os}` },
  {
    label: t('compatibility.aiSceneComponentVersion'),
    key: 'version',
    style: `width: ${COLUMN_WIDTHS.version}`,
  },
  { label: t('compatibility.aiSceneArch'), key: 'arch', style: `width: ${COLUMN_WIDTHS.arch}` },
  {
    label: t('compatibility.aiSceneUpdatedOn'),
    key: 'updatedOn',
    style: `width: ${COLUMN_WIDTHS.updatedOn}`,
  },
  {
    label: t('compatibility.aiSceneGetImageCol'),
    key: 'action',
    style: `width: ${COLUMN_WIDTHS.action}`,
  },
]);

watch([os, arch, componentVersion], () => {
  page.value = 1;
});

const formatDate = (value?: string | null) => (value ? value.replaceAll('-', '/') : '—');

const formatBaseOs = (value?: string | null) =>
  value ? value.replace(/^openEuler\s+/, '') : '—';

const copyCommand = (event: MouseEvent, command: string) => {
  useClipboard({
    text: command,
    target: event,
    success: () => message.success({ content: t('compatibility.aiCardCopied') }),
  });
};
</script>

<template>
  <div class="pull-tab">
    <p class="table-meta">
      {{ t('compatibility.aiSceneTagCount', { count: filteredTags.length }) }}
    </p>

    <div class="table-wrap">
      <OTable :columns="columns" :data="pagedTags" class="ai-table">
        <template #th_os>
          <ODropdown trigger="click">
            <OButton class="th-filter" :class="{ 'is-active': os }" variant="text" size="small">
              {{ t('compatibility.aiSceneBaseOs') }}
              <OIcon class="th-filter__icon"><IconFilter /></OIcon>
            </OButton>
            <template #dropdown>
              <ODropdownItem @click="os = ''">{{ t('compatibility.all') }}</ODropdownItem>
              <ODropdownItem v-for="item in scene.osOptions" :key="item" @click="os = item">
                {{ item }}
              </ODropdownItem>
            </template>
          </ODropdown>
        </template>
        <template #th_version>
          <ODropdown trigger="click">
            <OButton
              class="th-filter"
              :class="{ 'is-active': componentVersion }"
              variant="text"
              size="small"
            >
              {{ t('compatibility.aiSceneComponentVersion') }}
              <OIcon class="th-filter__icon"><IconFilter /></OIcon>
            </OButton>
            <template #dropdown>
              <ODropdownItem @click="componentVersion = ''">
                {{ t('compatibility.all') }}
              </ODropdownItem>
              <ODropdownItem
                v-for="item in scene.tagFilters.componentVersions"
                :key="item"
                @click="componentVersion = item"
              >
                {{ item }}
              </ODropdownItem>
            </template>
          </ODropdown>
        </template>
        <template #th_arch>
          <ODropdown trigger="click">
            <OButton
              class="th-filter"
              :class="{ 'is-active': arch }"
              variant="text"
              size="small"
            >
              {{ t('compatibility.aiSceneArch') }}
              <OIcon class="th-filter__icon"><IconFilter /></OIcon>
            </OButton>
            <template #dropdown>
              <ODropdownItem @click="arch = ''">{{ t('compatibility.all') }}</ODropdownItem>
              <ODropdownItem v-for="item in archOptions" :key="item" @click="arch = item">
                {{ item }}
              </ODropdownItem>
            </template>
          </ODropdown>
        </template>
        <template #td_tag="{ row }">
          <div class="tag-cell">
            <div class="tag-line">
              <span class="tag-name">{{ row.tag }}</span>
              <OTag v-if="row.preview" class="tag tag--success">
                {{ t('compatibility.aiScenePreview') }}
              </OTag>
              <OTag v-if="row.latest" class="tag tag--neutral">
                {{ t('compatibility.aiSceneLatest') }}
              </OTag>
              <OTag v-if="row.recommended" class="tag tag--success">
                {{ t('compatibility.aiCardRecommended') }}
              </OTag>
            </div>
            <span v-if="row.size" class="tag-size">{{ row.size }}</span>
          </div>
        </template>
        <template #td_os="{ row }">
          <OTag class="tag tag--neutral">{{ formatBaseOs(row.os) }}</OTag>
        </template>
        <template #td_version="{ row }">{{ row.componentVersion || '—' }}</template>
        <template #td_arch="{ row }">
          <div class="arch-cell">
            <OTag v-for="item in splitAiArch(row.arch)" :key="item" class="tag tag--neutral">
              {{ item }}
            </OTag>
            <span v-if="!splitAiArch(row.arch).length">—</span>
          </div>
        </template>
        <template #td_updatedOn="{ row }">{{ formatDate(row.updatedOn) }}</template>
        <template #td_action="{ row }">
          <OButton
            class="action"
            variant="text"
            size="small"
            @click="copyCommand($event, row.pullCommand)"
          >
            {{ t('compatibility.aiSceneGetImage') }}
          </OButton>
        </template>
      </OTable>
    </div>

    <div v-if="filteredTags.length > PAGE_SIZE" class="pagination">
      <OPagination
        :total="filteredTags.length"
        :page="page"
        :page-size="PAGE_SIZE"
        :page-sizes="[PAGE_SIZE]"
        :layout="['total', 'pager']"
        :simple="lePadV"
        @change="(value) => (page = value.page)"
      />
    </div>
    <p v-else-if="!filteredTags.length" class="empty">{{ t('compatibility.aiSceneNoTags') }}</p>
  </div>
</template>

<style scoped lang="scss">
.table-meta {
  margin: 16px 0 0;
  color: var(--o-color-info2);
  @include text1;
}

.table-wrap {
  margin: 12px 0 0;
  overflow-x: auto;
}

.th-filter.o-btn {
  --btn-height: 24px;
  --btn-padding: 0;
  --btn-color: var(--o-color-info1);
  --btn-color-hover: var(--o-color-primary1);

  gap: 4px;
  font-weight: 600;
  @include text1;

  &:hover .th-filter__icon,
  &.is-active .th-filter__icon {
    opacity: 1;
  }
}

.th-filter.is-active.o-btn {
  --btn-color: var(--o-color-primary1);
}

.th-filter__icon {
  color: var(--o-color-info2);
  font-size: 24px;
}

.ai-table {
  --table-head-cell-height: 44px;
  --table-cell-height: 76px;
  --table-head-bg: var(--o-color-fill2);
  --table-head-color: var(--o-color-info1);
  --table-head-cell-padding: 12px 0;
  --table-cell-padding: 6px 0;
  --table-edge-padding: 32px;
  --table-border-width: 0px;
  --h-border-width: 0px;

  :deep(table) {
    table-layout: fixed;
  }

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

  :deep(td) {
    @include text1;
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

.tag-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.tag-line {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.tag-name {
  overflow: hidden;
  min-width: 0;
  color: var(--o-color-info1);
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
  @include text1;
}

.tag-size {
  color: var(--o-color-info3);
  @include tip2;
}

.arch-cell {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
}

.tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;
  @include tip2;

  &.tag--neutral {
    --tag-bg-color: var(--o-color-control2-light);
    --tag-color: var(--o-color-info1);
  }

  &.tag--success {
    --tag-bg-color: var(--o-color-success4-light);
    --tag-color: var(--o-color-success3);
  }
}

.action.o-btn {
  --btn-padding: 0;
  --btn-height: 24px;
  --btn-color: var(--o-color-primary1);
  --btn-color-hover: var(--o-color-primary2);
  @include text1;
}

.empty {
  padding: 32px 0;
  color: var(--o-color-info3);
  text-align: center;
  @include text1;
}

.pagination {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

@include respond('<=pad_v') {
  .ai-table {
    min-width: 840px;
  }
}
</style>
