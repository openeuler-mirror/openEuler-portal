import type { AiSceneVariantT } from '~@/@types/type-ai-zone-api';

/** 拆分接口返回的架构串；双架构固定为 `x86_64 / aarch64`。 */
export const splitAiArch = (arch?: string | null): string[] =>
  (arch ?? '')
    .split('/')
    .map((item) => item.trim())
    .filter(Boolean);

/** 从模型名/系列名提取参数量，例如 Qwen3.6-27B → 27B。 */
export const extractAiParam = (value?: string | null): string => {
  const matched = /(?:^|[-_])(\d+(?:\.\d+)?)\s*([bm])(?=$|[-_])/i.exec(value ?? '');
  return matched ? `${matched[1]}${matched[2].toUpperCase()}` : '';
};

/** AI 专区日期统一展示为 YYYY/MM/DD；空值显示 —。 */
export const formatAiDate = (value?: string | null) => (value ? value.replaceAll('-', '/') : '—');

/** 把接口返回的 OS 版本统一映射为 openEuler LTS 枚举；无法识别时保留原文。 */
export const normalizeAiOsVersion = (value?: string | null): string => {
  const text = (value ?? '').trim().replace(/^openEuler\s+/i, '');
  const matched = /^(\d{2}\.\d{2})(?:\s+LTS)?(?:\s+SP(\d+))?/i.exec(text);
  if (!matched) return text;
  const major = matched[1];
  if (!matched[2]) return `${major} LTS`;
  return `${major} LTS SP${Number(matched[2])}`;
};

/** 归一化并去重一组 OS 版本标签。 */
export const normalizeAiOsVersions = (values: string[]): string[] => [
  ...new Set(values.map((item) => normalizeAiOsVersion(item)).filter(Boolean)),
];

/** 单架构筛选命中双架构串时也算命中。 */
export const matchAiArch = (candidate: string | null | undefined, selected: string) =>
  !selected || splitAiArch(candidate).includes(selected);

/**
 * 按 OS × 架构取 variant：
 * 1. 精确命中单架构；
 * 2. 回退到双架构；
 * 3. 无匹配时返回 null，由页面按空态处理。
 */
export const findAiSceneVariant = (
  variants: AiSceneVariantT[],
  os?: string | null,
  arch?: string | null
): AiSceneVariantT | null => {
  const candidates = os ? variants.filter((item) => item.os === os) : variants;
  if (!candidates.length) return null;
  if (!arch) return candidates[0] ?? null;

  const exact = candidates.find((item) => item.arch === arch);
  if (exact) return exact;

  return (
    candidates.find(
      (item) => splitAiArch(item.arch).length > 1 && matchAiArch(item.arch, arch)
    ) ?? null
  );
};

interface AiCardHrefOptions {
  locale: string;
  id?: string | null;
  path?: '' | 'records' | 'report' | 'scene';
  tab?: string;
  image?: string;
  series?: string;
}

/** 构造 AI 算力卡相关页面链接，并对查询参数统一编码。 */
export const buildAiCardHref = ({
  locale,
  id,
  path = '',
  tab,
  image,
  series,
}: AiCardHrefOptions): string => {
  const params = new URLSearchParams();
  if (id) params.set('id', id);
  if (tab) params.set('tab', tab);
  if (image) params.set('image', image);
  if (series) params.set('series', series);
  const suffix = path ? `${path}/` : '';
  const query = params.toString();
  return `/${locale}/compatibility/ai-card/${suffix}${query ? `?${query}` : ''}`;
};

