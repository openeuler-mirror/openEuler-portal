<script setup lang="ts">
import AiRoadmapEvent from '~@/views/support/compatibility/ai-zone/components/AiRoadmapEvent.vue';

import type {
  AiRoadmapResT,
  AiRoadmapStatusT,
  AiRoadmapZoneT,
} from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';

type RoadmapYearT = AiRoadmapResT['years'][number];
type LaneT = { id: AiRoadmapZoneT; label: string; color: string };

const props = defineProps<{ year: RoadmapYearT; lanes: LaneT[] }>();

const { locale, t } = useLocale();

const QUARTERS = [1, 2, 3, 4];
const QUARTER_NUMERALS = ['一', '二', '三', '四'];

const STATUS_LABEL_KEYS: Record<AiRoadmapStatusT, string> = {
  done: 'aiRoadmapStatusDone',
  doing: 'aiRoadmapStatusDoing',
  plan: 'aiRoadmapStatusPlan',
};

const cellItems = (year: RoadmapYearT, zone: AiRoadmapZoneT, quarter: number) =>
  year.months
    .filter((month) => Math.ceil(month.month / 3) === quarter)
    .flatMap((month) => month.items ?? [])
    .filter((item) => item.zone === zone);

const statusLabel = (status: AiRoadmapStatusT) => t(`compatibility.${STATUS_LABEL_KEYS[status]}`);
const quarterLabel = (quarter: number) =>
  t('compatibility.aiRoadmapQuarter', {
    quarter: locale.value === 'zh' ? QUARTER_NUMERALS[quarter - 1] : quarter,
  });
</script>

<template>
  <section class="year">
    <div class="year__head">
      <span class="year__label">{{ props.year.year }}</span>
      <span class="year__count">
        {{ t('compatibility.aiRoadmapItems', { count: props.year.itemCount }) }}
      </span>
    </div>

    <div class="matrix">
      <div class="matrix-head">
        <span class="matrix-head__corner"></span>
        <span v-for="quarter in QUARTERS" :key="quarter" class="matrix-head__quarter">
          {{ quarterLabel(quarter) }}
        </span>
      </div>

      <div
        v-for="lane in props.lanes"
        :key="lane.id"
        class="matrix-row"
        :class="`is-${lane.id}`"
      >
        <div class="matrix-lane">
          <span class="matrix-lane__dot" :style="{ backgroundColor: lane.color }" />
          {{ lane.label }}
        </div>
        <div v-for="quarter in QUARTERS" :key="`${lane.id}-${quarter}`" class="matrix-cell">
          <AiRoadmapEvent
            v-for="item in cellItems(props.year, lane.id, quarter)"
            :key="item.id"
            :item="item"
            :lane-id="lane.id"
            :status-label="statusLabel(item.shownStatus)"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.year__head {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 24px;
}

.year__label {
  color: var(--o-color-info1);
  font-size: 24px;
  font-weight: 500;
  line-height: 32px;
}

.year__count {
  color: var(--o-color-info3);
  font-size: 14px;
  line-height: 22px;
}

.matrix {
  --matrix-line: color-mix(in srgb, var(--o-color-info1) 15%, transparent);
  --matrix-frame: var(--matrix-line);
  --matrix-head-start: color-mix(in srgb, var(--o-color-primary4) 30%, transparent);
  --matrix-head-mid: color-mix(in srgb, var(--o-color-primary2) 30%, transparent);
  --matrix-head-end: color-mix(in srgb, var(--o-color-primary4) 30%, transparent);
  --matrix-corner-bg: var(--o-color-control3-light);

  position: relative;
  overflow: hidden;
  overflow: clip;
  border-radius: var(--o-radius-xs);

  &::after {
    position: absolute;
    z-index: 4;
    inset: 0;
    border: 1px solid var(--matrix-frame);
    border-radius: inherit;
    content: '';
    pointer-events: none;
  }
}

.matrix-head {
  display: grid;
  grid-template-columns: 120px repeat(4, minmax(0, 1fr));
  height: 32px;
  background: linear-gradient(
    90deg,
    var(--matrix-head-start) 0%,
    var(--matrix-head-mid) 48.64%,
    var(--matrix-head-end) 100%
  );
}

.matrix-head__corner {
  position: sticky;
  z-index: 3;
  left: 0;
  border-right: 1px solid var(--matrix-line);
  background-color: var(--matrix-corner-bg);
}

.matrix-head__quarter {
  display: flex;
  align-items: center;
  justify-content: center;
  border-right: 1px solid var(--matrix-line);
  color: var(--o-color-info1);
  font-weight: 700;
  @include tip2;

  &:last-child {
    border-right: 0;
  }
}

.matrix-row {
  display: grid;
  grid-template-columns: 120px repeat(4, minmax(0, 1fr));
  min-height: 80px;
  border-top: 1px solid var(--matrix-line);
}

.matrix-lane {
  position: sticky;
  z-index: 2;
  left: 0;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 0 12px;
  border-right: 1px solid var(--matrix-line);
  color: var(--o-color-info1);
  font-size: 14px;
  font-weight: 700;
  line-height: 22px;
  white-space: nowrap;
  background-color: var(--o-color-fill2);
}

.matrix-lane__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.matrix-cell {
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: stretch;
  justify-content: flex-start;
  gap: 8px;
  padding: 8px;
  border-right: 1px solid var(--matrix-line);

  &:last-child {
    border-right: 0;
  }
}

@include respond('<=pad_v') {
  .year__head {
    margin-bottom: 16px;
  }
}
</style>
