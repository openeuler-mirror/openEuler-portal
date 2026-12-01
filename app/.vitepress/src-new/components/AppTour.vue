<script lang="ts" setup>
import { ref, computed, watch, onUnmounted } from 'vue';
import { useResizeObserver, useDebounceFn } from '@vueuse/core';
import { OButton, OFigure, OIcon, OCheckbox } from '@opensig/opendesign';
import { useRoute, useData } from 'vitepress';

import IconClose from '~icons/app-new/icon-close.svg';

import { storeToRefs } from 'pinia';
import { useCommon } from '@/stores/common';
import { useScreen } from '~@/composables/useScreen';
import commonContent from '#content/common';

const {
  first_tour_steps: FIRST_TOUR_STEPS,
  new_change_tour_steps: NEW_CHANGE_TOUR_STEPS,
  new_change_data: NEW_CHANGE_DATA,
  new_guide_tour_steps: NEW_GUIDE_TOUR_STEPS,
} = commonContent.tour;

const route = useRoute();
const { lang } = useData();
const { theme } = storeToRefs(useCommon());
const { size } = useScreen();

const open = ref(false);
const currentStep = ref(0);
const total = ref(0);

total.value =
  FIRST_TOUR_STEPS.length +
  NEW_CHANGE_TOUR_STEPS.length +
  NEW_GUIDE_TOUR_STEPS.length;

const homeVisible = ref(false);
const newChangeVisible = ref(false);
const newGuideVisible = ref(false);

const steps = [
  ...FIRST_TOUR_STEPS,
  ...NEW_CHANGE_TOUR_STEPS,
  ...NEW_GUIDE_TOUR_STEPS,
];

const arrowColor = computed(() => {
  return steps[currentStep.value]?.color;
});

const handleStopWheel = (e: Event) => {
  e.preventDefault();
};

const promptVisible = ref<number[]>([]);

// -------------------- 首页 中文页面  pc端 --------------------
const isHome = computed(() => {
  return route.path === '/zh/' && lang.value === 'zh' && size.width > 1200;
});

watch(
  () => isHome.value,
  (val) => {
    open.value = false;
    if (val) {
      if (
        !localStorage.getItem('tour_guide') ||
        localStorage.getItem('tour_guide') !== '20241112'
      ) {
        window.addEventListener('wheel', handleStopWheel, {
          passive: false,
        });
        open.value = true;
      }
    }
  },
  { immediate: true }
);

// 跳过
const skip = () => {
  const length = promptVisible.value.length;
  if (newChangeVisible.value && !length) {
    currentStep.value = FIRST_TOUR_STEPS.length + NEW_CHANGE_TOUR_STEPS.length;
  } else {
    open.value = false;
  }
};

// 上一步
const prevStep = () => {
  if (currentStep.value > 0) {
    currentStep.value -= 1;
  }
};

// 下一步
const nextStep = (current: number, total: number) => {
  if (current === total - 1) {
    open.value = false;
  } else {
    currentStep.value += 1;
  }
};

// 切换tab
const changeStep = (val: number) => {
  currentStep.value = FIRST_TOUR_STEPS.length + val;
};

watch(
  () => currentStep.value,
  (val) => {
    homeVisible.value = false;
    newGuideVisible.value = false;
    newChangeVisible.value = false;
    if (val < FIRST_TOUR_STEPS.length) {
      homeVisible.value = true;
    } else if (
      val >
      FIRST_TOUR_STEPS.length + NEW_CHANGE_TOUR_STEPS.length - 1
    ) {
      newGuideVisible.value = true;
    } else {
      newChangeVisible.value = true;
    }
  },
  { immediate: true }
);

// 解决窗口尺寸改变导致遮罩不全屏的问题
const updateMask = () => {
  if (!open.value) {
    return;
  }

  const path = window.document.querySelector('.el-tour__hollow');
  if (!path) {
    return;
  }

  const d = path.getAttribute('d');
  if (!d) {
    return;
  }

  const width = window.innerWidth;
  const height = window.innerHeight;
  const newD = `M${width},0 L0,0 L0,${height} L${width},${height} L${width},0 Z`;
  path.setAttribute(
    'd',
    d.replace(/M(\d+),0 L0,0 L0,(\d+) L(\d+),(\d+) L(\d+),0 Z/, newD)
  );
};

useResizeObserver(window.document.body, useDebounceFn(updateMask, 100));

watch(
  () => open.value,
  (val) => {
    const length = promptVisible.value.length;
    if (length) {
      if (!val && lang.value === 'zh' && size.width > 1200) {
        localStorage.setItem('tour_guide', '20241112');
      }
    }
    if (!val) {
      window.removeEventListener('wheel', handleStopWheel);
    }
  }
);

const TOUR_CLASSES = ['home-tour', 'change-tour', 'guide-tour'];
const syncTourClass = () => {
  if (typeof document === 'undefined') return;
  document.body.classList.remove(...TOUR_CLASSES);
  if (!open.value) return;

  const tourClass = homeVisible.value
    ? 'home-tour'
    : newChangeVisible.value
      ? 'change-tour'
      : newGuideVisible.value
        ? 'guide-tour'
        : '';
  if (tourClass) document.body.classList.add(tourClass);
};

watch([open, homeVisible, newChangeVisible, newGuideVisible], syncTourClass, {
  immediate: true,
  flush: 'post',
});

onUnmounted(() => {
  window.removeEventListener('wheel', handleStopWheel);
  document.body.classList.remove(...TOUR_CLASSES);
});
</script>
<template>
  <el-tour
    v-model="open"
    v-model:current="currentStep"
    :show-close="false"
    :close-on-press-escape="false"
    :mask="true"
    :content-style="{ '--el-tour-bg-color': arrowColor }"
  >
    <el-tour-step
      v-for="(item, index) in steps"
      :key="item.target || index"
      :target="item.target || undefined"
      :placement="item.placement || undefined"
    >
      <template #header>
        <div v-if="!newChangeVisible" class="header-img">
          <OFigure :src="item.bg" />
        </div>
        <div v-else class="header-change">
          <div class="title">
            <span>{{ NEW_CHANGE_DATA.title }}</span>
            <img :src="NEW_CHANGE_DATA.icon" alt="" />
          </div>
          <p class="desc">{{ NEW_CHANGE_DATA.desc }}</p>
          <ul class="tab">
            <li
              v-for="(item, i) in NEW_CHANGE_DATA.list"
              :key="i"
              class="item-tab"
              :class="{
                'item-tab-active': i === currentStep - FIRST_TOUR_STEPS.length,
              }"
              @click="changeStep(i)"
            >
              {{ item }}
            </li>
          </ul>
        </div>
      </template>
      <div class="tour-text" :class="{ 'tour-text-case': currentStep === 4 }">
        <div v-if="newChangeVisible" class="tour-img">
          <OFigure :src="item.bg[theme]" />
        </div>
        <div class="tour-title">{{ item.title }}</div>
        <div v-if="item.desc.length" class="tour-desc">
          <div v-for="(subItem, subIndex) in item.desc" :key="subIndex">
            {{ subItem }}
          </div>
        </div>
        <div v-if="item.extra.length" class="tour-extra">
          <div v-for="(subItem, subIndex) in item.extra" :key="subIndex">
            {{ subItem }}
          </div>
        </div>
      </div>
      <div class="tour-footer">
        <div class="footer-item left-item">
          <div class="check-btn">
            <OCheckbox v-model="promptVisible" :value="1">不再提示</OCheckbox>
          </div>
          <span v-if="newChangeVisible" class="indicator-text"
            >{{ currentStep + 1 - FIRST_TOUR_STEPS.length }}/{{
              NEW_CHANGE_TOUR_STEPS.length
            }}</span
          >
          <span v-if="newGuideVisible" class="indicator-text"
            >{{
              currentStep +
              1 -
              FIRST_TOUR_STEPS.length -
              NEW_CHANGE_TOUR_STEPS.length
            }}/{{ NEW_GUIDE_TOUR_STEPS.length }}</span
          >
        </div>
        <div class="footer-item">
          <OButton
            v-if="currentStep > 0"
            class="prev-step"
            variant="text"
            color="primary"
            size="small"
            @click="prevStep()"
            >上一步</OButton
          >
          <OButton
            class="next-step"
            variant="solid"
            color="primary"
            size="small"
            @click="nextStep(currentStep, total)"
            >{{ currentStep === total - 1 ? '知道了' : '下一步' }}</OButton
          >
        </div>
      </div>
      <OIcon class="tour-close" @click="skip">
        <IconClose />
      </OIcon>
    </el-tour-step>
  </el-tour>
</template>

<style lang="scss">
.el-tour {
  .el-tour__content {
    width: 720px;
    padding: 0;
    border-radius: var(--o-radius-xs);
    background: var(--o-color-fill2);
  }

  .el-tour__header {
    padding: 0;
  }

  .header-img {
    width: 100%;

    .o-figure {
      width: 100%;
      height: 192px;
      border-radius: var(--o-radius-xs) var(--o-radius-xs) 0 0;
    }
  }

  .tour-text {
    padding: 24px 24px 32px;
  }
  .tour-title {
    font-weight: 500;
    @include tip1;
  }
  .tour-desc {
    margin-top: 16px;
    color: var(--o-color-info2);
    @include tip2;
  }
  .tour-extra {
    font-weight: 500;
    margin-top: 16px;
    @include tip2;
  }
  .indicator-text {
    color: var(--o-color-info4);
    @include tip2;
  }

  .tour-footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0 24px 36px;
  }
  .footer-item {
    display: flex;
    align-items: center;
  }
  .left-item {
    width: 50%;
    justify-content: space-between;
  }
  .check-btn {
    height: 24px;
    .o-checkbox {
      color: var(--o-color-info3);
      @include tip2;
    }
    .o-checkbox-label {
      color: var(--o-color-info3);
    }
  }
  .prev-step {
    margin-right: 14px;
    cursor: pointer;
    @include tip2;

  }
  .next-step {
    padding: 13px 11px;
    border-radius: var(--o-radius-l);
    @include tip2;
  }

  .el-tour__footer {
    display: none;
  }
}

.home-tour {
  .skip {
    margin-left: 0px;
  }

  .tour-close {
    width: 32px;
    height: 32px;
    background-color: rgba(var(--o-grey-14), 0.25);
    border-radius: 50%;
    font-size: 24px;
    color: var(--o-color-fill2);
    position: absolute;
    top: 8px;
    right: 8px;
    cursor: pointer;
    @include x-svg-hover;

    @include hover {
      color: var(--o-color-primary2);
    }

    &.active {
      color: var(--o-color-primary3);
    }
  }
}

.change-tour {
  .el-tour__content {
    display: flex;
    background: #f3f3f5;
  }

  .header-change {
    width: 240px;
    height: 100%;
    background: var(--o-color-fill2);
    padding: 26px 24px 24px;
    border-radius: var(--o-radius-xs) 0 0 var(--o-radius-xs);
    box-shadow: var(--o-shadow-2);
  }
  .title {
    display: flex;
    align-items: center;
    color: var(--o-color-info1);
    font-weight: 500;
    @include tip1;
    img {
      width: 118px;
      margin-left: 8px;
    }
  }
  .desc {
    color: var(--o-color-info2);
    margin-top: 20px;
    @include tip2;
  }
  .tab {
    margin-top: 20px;
  }
  .item-tab {
    width: 100%;
    color: var(--o-color-info1);
    border-radius: var(--o-radius-xs);
    margin-top: 4px;
    text-align: center;
    padding: 8px 24px;
    cursor: pointer;
    transition: all var(--o-duration-s) var(--o-easing-standard);
    @include text1;
    &.item-tab-active {
      color: var(--o-color-info1-inverse);
      background-color: var(--o-color-link1);
    }

    @include hover {
      color: var(--o-color-info1-inverse);
      background-color: var(--o-color-link2);

      &.item-tab-active {
        background-color: var(--o-color-link1);
      }
    }
  }

  .el-tour__body {
    width: 100%;
    background-image: url('~@/assets/category/tour/step-bg.png');
    background-size: 420px auto;
    background-repeat: no-repeat;
    background-position: left -80px top 0;
  }
  .tour-text {
    min-height: 351px;
    padding: 40px 24px 24px;
  }
  .tour-img {
    width: 100%;
    margin-bottom: 8px;

    .o-figure {
      width: 100%;
      border-radius: var(--o-radius-s);
    }
  }

  .tour-text-case {
    padding: 40px 24px 12px;
    .tour-desc {
      margin-top: 10px;
    }
  }

  .tour-close {
    font-size: 24px;
    color: var(--o-color-info1);
    position: absolute;
    top: 8px;
    right: 8px;
    cursor: pointer;
    @include x-svg-hover;

    @include hover {
      color: var(--o-color-primary2);
    }

    &.active {
      color: var(--o-color-primary3);
    }
  }
}

.guide-tour {
  .el-tour__content {
    width: 416px;
  }

  .header-img {
    .o-figure {
      height: 100px;
    }
  }

  .tour-close {
    width: 32px;
    height: 32px;
    background-color: rgba(var(--o-grey-14), 0.25);
    border-radius: 50%;
    font-size: 24px;
    color: var(--o-color-fill2);
    position: absolute;
    top: 8px;
    right: 8px;
    cursor: pointer;
    @include x-svg-hover;

    @include hover {
      color: var(--o-color-primary2);
    }

    &.active {
      color: var(--o-color-primary3);
    }
  }

  .tour-text {
    min-height: 122px;
    padding: 24px 24px 12px;
  }
  .tour-desc {
    margin-top: 8px;
  }

  .tour-footer {
    padding: 0 24px 24px;
  }
}

[data-o-theme='e.dark'] {
  .change-tour {
    .el-tour__content {
      background: #1a1a1c;
    }
    .item-tab {
      &.item-tab-active {
        color: var(--o-color-info1);
      }

      @include hover {
        color: var(--o-color-info1);
      }
    }
  }
}
</style>
