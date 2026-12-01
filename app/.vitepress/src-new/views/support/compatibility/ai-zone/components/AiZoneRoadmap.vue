<script setup lang="ts">
import { ref, computed, onBeforeUnmount, onMounted, watch } from 'vue';

import AiChip from '~@/views/support/compatibility/ai-zone/components/AiChip.vue';
import AiRoadmapYear from '~@/views/support/compatibility/ai-zone/components/AiRoadmapYear.vue';

import { getAiRoadmap } from '~@/api/api-ai-zone';
import type { AiRoadmapResT } from '~@/@types/type-ai-zone-api';
import type { AiRoadmapZoneT } from '~@/@types/type-ai-zone';

import { useLocale } from '~@/composables/useLocale';

const { locale, t } = useLocale();

const ROADMAP_ZONES: Array<{
  id: AiRoadmapZoneT;
  labelKey: string;
  color: string;
}> = [
  { id: 'south', labelKey: 'aiRoadmapZoneSouth', color: 'var(--roadmap-south)' },
  { id: 'model', labelKey: 'aiRoadmapZoneModel', color: 'var(--roadmap-model)' },
  { id: 'north', labelKey: 'aiRoadmapZoneNorth', color: 'var(--roadmap-north)' },
  { id: 'eco', labelKey: 'aiRoadmapZoneEco', color: 'var(--roadmap-eco)' },
];

const roadmap = ref<AiRoadmapResT>({
  summary: {
    cardCount: 0,
    vendorCount: 0,
    osCertCount: 0,
    verifiedFrameworkPairs: 0,
    frameworkPairs: 0,
    deploySupportCount: 0,
  },
  zones: [
    { id: 'south', label: '' },
    { id: 'model', label: '' },
    { id: 'north', label: '' },
    { id: 'eco', label: '' },
  ],
  calendar: { year: 0, month: 0 },
  years: [],
});
const roadmapZone = ref<'all' | AiRoadmapZoneT>('all');
const loading = ref(true);
const roadmapScroll = ref<HTMLElement | null>(null);
const canScrollLeft = ref(false);
const canScrollRight = ref(false);

const updateScrollState = () => {
  const element = roadmapScroll.value;
  if (!element) return;

  canScrollLeft.value = element.scrollLeft > 1;
  canScrollRight.value = element.scrollLeft < element.scrollWidth - element.clientWidth - 1;
};

const LANES = computed(() =>
  ROADMAP_ZONES.map((zone) => ({
    id: zone.id,
    label: t(`compatibility.${zone.labelKey}`),
    color: zone.color,
  })).filter((lane) => roadmapZone.value === 'all' || lane.id === roadmapZone.value)
);

const ZONES = computed(() => [
  { id: 'all' as const, label: t('compatibility.aiRoadmapZoneAll'), color: 'var(--o-color-info4)' },
  ...roadmap.value.zones.map((zone) => {
    const config = ROADMAP_ZONES.find((item) => item.id === zone.id);
    return {
      id: zone.id,
      label: config ? t(`compatibility.${config.labelKey}`) : zone.label,
      color: config?.color ?? 'var(--o-color-info4)',
    };
  }),
]);

const summary = computed(() => roadmap.value.summary);
const roadmapYears = computed(() =>
  [...roadmap.value.years].sort((a, b) => b.year - a.year)
);

const statItems = computed(() => [
  {
    value: `${summary.value.cardCount}`,
    label: t('compatibility.aiRoadmapCards', { count: summary.value.vendorCount }),
  },
  { value: `${summary.value.osCertCount}`, label: t('compatibility.aiRoadmapCerts') },
  {
    value: `${summary.value.verifiedFrameworkPairs}`,
    label: t('compatibility.aiZoneCombos'),
  },
  { value: `${summary.value.deploySupportCount}`, label: t('compatibility.aiZonePlans') },
]);

let requestSeq = 0;

const fetchRoadmap = async () => {
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const res = await getAiRoadmap(locale.value, roadmapZone.value);
    if (seq === requestSeq) roadmap.value = res;
  } catch {
    // 保留上一次结果；首次失败时显示空态
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch([roadmapZone, locale], fetchRoadmap);
watch(roadmapYears, updateScrollState, { flush: 'post' });

onMounted(() => {
  fetchRoadmap();
  window.addEventListener('resize', updateScrollState);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateScrollState);
});
</script>

<template>
  <div class="roadmap">
    <div class="stats-panel">
      <div v-for="item in statItems" :key="item.label" class="stat">
        <span class="stat__value">{{ item.value }}</span>
        <span class="stat__label">{{ item.label }}</span>
      </div>
    </div>

    <div class="roadmap-panel">
      <h2 class="roadmap-title">{{ t('compatibility.aiZoneTabRoadmap') }}</h2>

      <div class="zone-chips">
        <AiChip
          v-for="zone in ZONES"
          :key="zone.id"
          class="zone-chip"
          :class="{ 'is-on': roadmapZone === zone.id }"
          :active="roadmapZone === zone.id"
          @click="roadmapZone = zone.id"
        >
          <span class="zone-chip__dot" :style="{ backgroundColor: zone.color }" />
          <span class="zone-chip__label">{{ zone.label }}</span>
        </AiChip>
      </div>

      <p
        v-if="roadmapYears.length && (canScrollLeft || canScrollRight)"
        class="scroll-hint"
      >
        {{ t('compatibility.aiRoadmapScrollHint') }}
      </p>
      <div
        v-if="roadmapYears.length"
        class="roadmap-scroll-wrap"
        :class="{ 'can-scroll-left': canScrollLeft, 'can-scroll-right': canScrollRight }"
      >
        <div ref="roadmapScroll" class="roadmap-scroll" @scroll.passive="updateScrollState">
          <div class="years">
            <AiRoadmapYear
              v-for="year in roadmapYears"
              :key="year.year"
              :year="year"
              :lanes="LANES"
            />
          </div>
        </div>
      </div>

      <p v-else-if="!loading" class="empty-note">{{ t('compatibility.aiRoadmapEmpty') }}</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.roadmap {
  /* 路线图分类为数据语义色，无对应 ODesign token；深色值在下方覆盖。 */
  --roadmap-south: #3422ff;
  --roadmap-model: #ffa122;
  --roadmap-north: #00a7b3;
  --roadmap-eco: #002fa7;

  display: flex;
  flex-direction: column;
  gap: 32px;
}

[data-o-theme='e.dark'] .roadmap {
  --roadmap-south: #7f6dff;
  --roadmap-model: #ffb454;
  --roadmap-north: #2fd0da;
  --roadmap-eco: #6f96ef;
}

.stats-panel {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  padding: 24px;
  border-radius: 4px;
  background-color: var(--o-color-fill2);
}

.stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 0 24px;
  text-align: center;

  & + & {
    border-left: 1px solid var(--o-color-control4);
  }
}

.stat__value {
  color: var(--o-color-info2);
  font-size: 32px;
  font-weight: 600;
  line-height: 44px;
}

.stat__label {
  margin-top: 8px;
  color: var(--o-color-info2);
  font-size: 16px;
  line-height: 24px;
}

.roadmap-panel {
  padding: 24px;
  background-color: var(--o-color-fill2);
}

.roadmap-title {
  color: var(--o-color-info1);
  font-size: 24px;
  font-weight: 500;
  line-height: 32px;
}

.zone-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: 32px;
}

.zone-chip.o-btn,
.zone-chip.o-btn.is-on {
  --btn-padding: 0 16px;
  --btn-color: var(--o-color-info1);
  --btn-color-hover: var(--o-color-info1);
  --btn-color-active: var(--o-color-info1);
  --btn-bg-color: var(--o-color-fill1);
  --btn-bg-color-hover: var(--o-color-fill3);
  --btn-bg-color-active: var(--o-color-fill1);
  --btn-bd-color: transparent;
  --btn-bd-color-hover: transparent;
  --btn-bd-color-active: transparent;

  gap: 4px;
  font-size: 16px;
  font-weight: 400;
  line-height: 24px;
}

[data-o-theme='e.dark'] .zone-chip.o-btn,
[data-o-theme='e.dark'] .zone-chip.o-btn.is-on {
  --btn-bg-color: var(--o-color-control4);
  --btn-bg-color-hover: var(--o-color-control3-light);
  --btn-bg-color-active: var(--o-color-control4);
}

.zone-chip__label {
  display: inline-flex;
  align-items: center;
}

.zone-chip__dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.scroll-hint {
  margin-top: 16px;
  color: var(--o-color-info3);
  @include tip1;
}

.roadmap-scroll-wrap {
  position: relative;
  margin-top: 32px;

  &::before,
  &::after {
    position: absolute;
    z-index: 2;
    top: 0;
    bottom: 0;
    width: 24px;
    content: '';
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s;
  }

  &::before {
    left: 0;
    background: linear-gradient(90deg, var(--o-color-fill2), transparent);
  }

  &::after {
    right: 0;
    background: linear-gradient(270deg, var(--o-color-fill2), transparent);
  }

  &.can-scroll-left::before,
  &.can-scroll-right::after {
    opacity: 1;
  }
}

.scroll-hint + .roadmap-scroll-wrap {
  margin-top: 8px;
}

.roadmap-scroll {
  overflow-x: auto;
}

.years {
  display: flex;
  flex-direction: column;
  gap: 32px;
  min-width: 1300px;
}

.empty-note {
  margin-top: 32px;
  padding: 48px 24px;
  color: var(--o-color-info3);
  text-align: center;
  @include text1;
}

@include respond('<=laptop') {
  .roadmap-panel {
    padding: 24px 16px;
  }

  .stat {
    padding: 0 16px;
  }

  .roadmap-scroll-wrap {
    margin-top: 24px;
  }

  .scroll-hint + .roadmap-scroll-wrap {
    margin-top: 8px;
  }
}

@include respond('<=pad_v') {
  .stats-panel {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px 0;
    padding: 16px;
  }

  .stat {
    &:nth-child(3) {
      border-left: 0;
    }
  }

  .stat__label {
    margin-top: 4px;
  }

  .roadmap-panel {
    padding: 16px;
  }

  .zone-chips {
    gap: 8px;
    margin-top: 16px;
  }
}
</style>
