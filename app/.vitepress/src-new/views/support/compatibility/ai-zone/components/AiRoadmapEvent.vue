<script setup lang="ts">
import { nextTick, ref } from 'vue';
import { OCard, OPopover } from '@opensig/opendesign';

import type { AiRoadmapStatusT, AiRoadmapZoneT } from '~@/@types/type-ai-zone-api';

interface RoadmapEventT {
  id: string;
  title: string;
  link?: string | null;
  shownStatus: AiRoadmapStatusT;
}

const props = defineProps<{
  item: RoadmapEventT;
  laneId: AiRoadmapZoneT;
  statusLabel: string;
}>();

const title = ref<HTMLElement | null>(null);
const visible = ref(false);

const checkTruncated = async () => {
  await nextTick();
  const element = title.value;
  visible.value = !!element && element.scrollHeight > element.clientHeight + 1;
};

const hideTooltip = () => {
  visible.value = false;
};
</script>

<template>
  <OPopover trigger="none" position="top" :visible="visible">
    <template #target>
      <OCard
      v-if="item.link"
      class="event"
      :class="[`is-${laneId}`, `is-${item.shownStatus}`]"
      :href="item.link"
      target="_blank"
      rel="noopener noreferrer"
      @mouseenter="checkTruncated"
      @mouseleave="hideTooltip"
    >
      <template #card>
        <span class="event__status">{{ statusLabel }}</span>
        <span ref="title" class="event__title">{{ item.title }}</span>
      </template>
    </OCard>
    <div
      v-else
      class="event"
      :class="[`is-${laneId}`, `is-${item.shownStatus}`]"
      @mouseenter="checkTruncated"
      @mouseleave="hideTooltip"
    >
      <span class="event__status">{{ statusLabel }}</span>
      <span ref="title" class="event__title">{{ item.title }}</span>
      </div>
    </template>
    <div class="event-tooltip">{{ item.title }}</div>
  </OPopover>
</template>

<style scoped lang="scss">
.event-tooltip {
  max-width: 320px;
  padding: 8px 12px;
  color: var(--o-color-info1);
  line-height: 22px;
  overflow-wrap: anywhere;
  @include tip2;
}

.event {
  display: flex;
  width: 100%;
  height: auto;
  min-height: 0;
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
  padding: 8px;
  overflow: hidden;
  border-radius: var(--o-radius-xs);
  background-color: rgba(var(--event-rgb), 0.1);
  color: var(--event-color);
  text-align: left;
  text-decoration: none;
  transition: background-color 0.2s;

  &.is-south {
    --event-rgb: 52, 34, 255;
    --event-color: #3422ff;
  }

  &.is-model {
    --event-rgb: 255, 161, 34;
    --event-color: #ffa122;
  }

  &.is-north {
    --event-rgb: 0, 167, 179;
    --event-color: #00a7b3;
  }

  &.is-eco {
    --event-rgb: 0, 47, 167;
    --event-color: #002fa7;
  }

  &.is-plan {
    --event-rgb: 0, 0, 0;
    --event-color: var(--o-color-info3);

    .event__status {
      color: var(--o-color-info4);
      opacity: 1;
    }
  }

  &:hover {
    background-color: rgba(var(--event-rgb), 0.2);
    text-decoration: none;
  }
}

html[data-o-theme='e.dark'] .event,
html.dark .event {
  &.is-south {
    --event-rgb: 127, 109, 255;
    --event-color: #7f6dff;
  }

  &.is-model {
    --event-rgb: 255, 180, 84;
    --event-color: #ffb454;
  }

  &.is-north {
    --event-rgb: 47, 208, 218;
    --event-color: #2fd0da;
  }

  &.is-eco {
    --event-rgb: 111, 150, 239;
    --event-color: #6f96ef;
  }

  &.is-plan {
    --event-rgb: 255, 255, 255;
  }
}

.event.o-card {
  height: auto;
  box-shadow: none;
  color: var(--event-color);
}

.event.o-card:hover {
  box-shadow: none;
}

.event__status {
  color: inherit;
  font-weight: 700;
  opacity: 0.7;
  @include tip2;
  font-size: 10px;
  line-height: 16px;
}

.event__title {
  display: block;
  color: inherit;
  font-weight: 700;
  overflow-wrap: anywhere;
  @include tip2;
}
</style>
