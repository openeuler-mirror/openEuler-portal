<script setup lang="ts">
import { ref, computed, onMounted, watch } from 'vue';
import { OCard, OTag } from '@opensig/opendesign';

import { getAiCardScenes } from '~@/api/api-ai-zone';
import type { AiSceneListItemT } from '~@/@types/type-ai-zone-api';

import { useLocale } from '~@/composables/useLocale';
import { buildAiCardHref } from '~@/utils/ai-zone';

const props = defineProps<{ cardId: string }>();

const { locale, t } = useLocale();

// 设计稿固定分组顺序；后端 meta 顺序与设计稿不一致，未知分组排最后。
const SCENE_ORDER = [
  '工具与基础',
  '应用开发',
  '模型推理',
  '模型训练',
  'Tools & Basics',
  'Application Development',
  'Model Inference',
  'Model Training',
];

const groups = ref<Array<{ scene: string; items: AiSceneListItemT[] }>>([]);
const loading = ref(false);
const mounted = ref(false);

let requestSeq = 0;

const fetchScenes = async () => {
  const seq = ++requestSeq;
  loading.value = true;
  try {
    const res = await getAiCardScenes(props.cardId, locale.value);
    if (seq !== requestSeq) return;
    groups.value = res?.groups ?? [];
  } catch {
    if (seq === requestSeq) groups.value = [];
  } finally {
    if (seq === requestSeq) loading.value = false;
  }
};

watch([() => props.cardId, locale], fetchScenes, { immediate: true });

const rank = (scene: string) => {
  const index = SCENE_ORDER.indexOf(scene);
  return index === -1 ? SCENE_ORDER.length : index;
};

const sortedGroups = computed(() =>
  [...groups.value].sort((a, b) => rank(a.scene) - rank(b.scene))
);

const formatDate = (value?: string | null) => (value ? value.replaceAll('-', '/') : '—');

const sceneHref = (imageId: string) =>
  buildAiCardHref({
    locale: locale.value,
    id: props.cardId,
    path: 'scene',
    tab: 'scene',
    image: imageId,
  });

onMounted(() => {
  mounted.value = true;
});
</script>

<template>
  <div v-if="sortedGroups.length" class="scene-groups">
    <section v-for="group in sortedGroups" :key="group.scene" class="scene-group">
      <h2 class="scene-group__title">{{ group.scene }}</h2>
      <div class="scene-grid">
        <OCard
          v-for="image in group.items"
          :key="image.id"
          class="scene-card"
          :href="sceneHref(image.id)"
        >
          <template #card>
            <h3 class="scene-card__name">{{ image.name }}</h3>
            <p class="scene-card__desc">{{ image.description }}</p>
            <div class="scene-card__meta">
              <div v-if="image.architectures.length" class="scene-card__arch">
                <span class="meta-label">{{ t('compatibility.aiCardSupportArch') }}</span>
                <OTag
                  v-for="arch in image.architectures"
                  :key="arch"
                  class="tag tag--neutral"
                >
                  {{ arch }}
                </OTag>
              </div>
              <div class="scene-card__updated">
                <span class="meta-label">{{ t('compatibility.aiCardUpdated') }}</span>
                <span>{{ formatDate(image.updatedOn) }}</span>
              </div>
            </div>
          </template>
        </OCard>
      </div>
    </section>
  </div>

  <p v-else-if="mounted && !loading" class="empty-note">{{ t('compatibility.aiCardSceneNoImage') }}</p>
</template>

<style scoped lang="scss">
.scene-groups {
  display: flex;
  flex-direction: column;
  gap: 32px;
}

.scene-group__title {
  margin: 0 0 32px;
  color: var(--o-color-info1);
  font-weight: 600;
  @include h2;
}

.scene-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 32px;
}

.scene-card {
  display: flex;
  height: 176px;
  flex-direction: column;
  padding: 24px;
  border-radius: var(--o-radius-xs);
  color: inherit;
  text-decoration: none;
  background-color: var(--o-color-fill2);

  &:hover .scene-card__name {
    color: var(--o-color-primary1);
  }
}

.scene-card__name {
  margin: 0;
  overflow: hidden;
  color: var(--o-color-info1);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
  transition: color 0.2s;
  @include h2;
}

.scene-card__desc {
  display: -webkit-box;
  overflow: hidden;
  margin: 12px 0 0;
  color: var(--o-color-info3);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  @include text1;
}

.scene-card__meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 24px;
  margin-top: 12px;
}

.scene-card__arch,
.scene-card__updated {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.meta-label {
  flex: none;
  color: var(--o-color-info3);
  @include text1;
}

.scene-card__updated span:last-child {
  color: var(--o-color-info3);
  white-space: nowrap;
  @include text1;
}

.tag {
  --tag-height: 24px;
  --tag-padding: 0 12px;
  --tag-radius: var(--o-radius-xs);
  --tag-bd: none;

  &.tag--neutral {
    --tag-bg-color: var(--o-color-control2-light);
    --tag-color: var(--o-color-info1);
    @include tip2;
  }
}

.empty-note {
  padding: 48px 24px;
  color: var(--o-color-info3);
  text-align: center;
  border-radius: var(--o-radius-xs);
  background-color: var(--o-color-fill2);
  @include text1;
}

@include respond('<=laptop') {
  .scene-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
  }

  .scene-groups {
    gap: 24px;
  }

  .scene-group__title {
    margin-bottom: 24px;
  }
}

@include respond('<=pad_v') {
  .scene-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .scene-groups {
    gap: 16px;
  }

  .scene-group__title {
    margin-bottom: 16px;
  }

  .scene-card {
    height: auto;
    padding: 16px;
  }

  .scene-card__meta {
    flex-wrap: wrap;
    gap: 8px;
  }
}
</style>
