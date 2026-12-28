import { request } from '~@/shared/axios';

import type {
  AiCardDeploymentsResT,
  AiCardDetailT,
  AiCardDriversResT,
  AiCardFrameworksResT,
  AiCardRecordsResT,
  AiCardScenesResT,
  AiRoadmapResT,
  AiSceneDetailT,
  AiZoneCardsQueryT,
  AiZoneCardsResT,
  AiZoneMetaT,
  AiZoneSummaryT,
} from '~@/@types/type-ai-zone-api';

const AI_API = '/api-cve/cve-security-notice-server/aizone';

const apiConfig = {
  global: true,
  showError: false,
  ignoreDuplicates: true,
} as const;

const get = <T>(url: string, lang: string, params?: Record<string, unknown>) =>
  request
    .get<{ code: number; msg: string; success: boolean; result: T }>(url, {
      ...apiConfig,
      params: { ...params, lang },
    })
    .then((res) => {
      if (!res.data?.success) {
        throw new Error(res.data?.msg || 'aizone request failed');
      }
      return res.data.result;
    });

/** 获取 AI 算力专区筛选项元数据。 */
export function getAiZoneMeta(lang: string) {
  return get<AiZoneMetaT>(`${AI_API}/meta`, lang);
}

/** 获取 AI 算力专区汇总统计。 */
export function getAiZoneSummary(lang: string) {
  return get<AiZoneSummaryT>(`${AI_API}/summary`, lang);
}

/** 分页获取算力卡列表。 */
export function getAiZoneCards(lang: string, params: AiZoneCardsQueryT = {}) {
  return get<AiZoneCardsResT>(`${AI_API}/cards`, lang, { ...params });
}

/** 获取算力卡详情与页签统计。 */
export function getAiCardDetail(cardId: string, lang: string) {
  return get<AiCardDetailT>(`${AI_API}/cards/${encodeURIComponent(cardId)}`, lang);
}

/** 获取算力卡的驱动认证记录。 */
export function getAiCardDrivers(cardId: string, lang: string, os?: string) {
  return get<AiCardDriversResT>(
    `${AI_API}/cards/${encodeURIComponent(cardId)}/drivers`,
    lang,
    os ? { os } : undefined
  );
}

/** 获取算力卡的框架验证记录。 */
export function getAiCardFrameworks(cardId: string, lang: string, os?: string) {
  return get<AiCardFrameworksResT>(
    `${AI_API}/cards/${encodeURIComponent(cardId)}/frameworks`,
    lang,
    os ? { os } : undefined
  );
}

/** 获取算力卡的模型部署系列列表。 */
export function getAiCardDeployments(
  cardId: string,
  lang: string,
  params: { q?: string; framework?: string; series?: string } = {}
) {
  return get<AiCardDeploymentsResT>(
    `${AI_API}/cards/${encodeURIComponent(cardId)}/deployments`,
    lang,
    { ...params }
  );
}

/** 获取算力卡的场景镜像列表。 */
export function getAiCardScenes(cardId: string, lang: string) {
  return get<AiCardScenesResT>(`${AI_API}/cards/${encodeURIComponent(cardId)}/scenes`, lang);
}

/** 获取指定场景镜像的详情。 */
export function getAiCardScene(cardId: string, imageId: string, lang: string) {
  return get<AiSceneDetailT>(
    `${AI_API}/cards/${encodeURIComponent(cardId)}/scenes/${encodeURIComponent(imageId)}`,
    lang
  );
}

/** 获取算力卡的兼容性记录。 */
export function getAiCardRecords(cardId: string, lang: string) {
  return get<AiCardRecordsResT>(`${AI_API}/cards/${encodeURIComponent(cardId)}/records`, lang);
}

/** 获取按年度分组的适配路线图。 */
export function getAiRoadmap(lang: string, zone?: string) {
  return get<AiRoadmapResT>(`${AI_API}/roadmap`, lang, { zone: zone || 'all' });
}
