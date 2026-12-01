import { computed } from 'vue';
import { markRaw } from 'vue';
import type { Component } from 'vue';
import { useData } from 'vitepress';
import type { NavItemT } from '@opendesign-plus/components';

import navContent from '#content/nav';
import IconOutLink from '~icons/app/icon-out-link.svg';
import IconChevronRight from '~icons/app-new/icon-chevron-right.svg';

// yaml 中 __ENV:VITE_XXX__ 占位符对应的环境变量（值由 Vite 构建时注入，dev/prod 域名不同）
const ENV_MAP: Record<string, string> = {
  VITE_MAIN_DOMAIN_URL: import.meta.env.VITE_MAIN_DOMAIN_URL,
  VITE_SERVICE_DOCS_URL: import.meta.env.VITE_SERVICE_DOCS_URL,
  VITE_SERVICE_SOFTWARE_URL: import.meta.env.VITE_SERVICE_SOFTWARE_URL,
  VITE_SERVICE_SOFTWARE_PKG_URL: import.meta.env.VITE_SERVICE_SOFTWARE_PKG_URL,
  VITE_SERVICE_SKILLHUB_URL: import.meta.env.VITE_SERVICE_SKILLHUB_URL,
  VITE_SERVICE_COMPLIANCE_URL: import.meta.env.VITE_SERVICE_COMPLIANCE_URL,
  VITE_SERVICE_PKGMANAGE_URL: import.meta.env.VITE_SERVICE_PKGMANAGE_URL,
  VITE_SERVICE_CERTIFICATION_URL: import.meta.env.VITE_SERVICE_CERTIFICATION_URL,
  VITE_SERVICE_DATASTAT_URL: import.meta.env.VITE_SERVICE_DATASTAT_URL,
  VITE_SERVICE_FORUM_URL: import.meta.env.VITE_SERVICE_FORUM_URL,
  VITE_SERVICE_QUICKISSUE_URL: import.meta.env.VITE_SERVICE_QUICKISSUE_URL,
};

// yaml 中 __ICON:name__ 标识对应的图标组件（与 .content/nav/README.md 标记表对齐）
const ICON_MAP: Record<string, Component> = {
  outlink: markRaw(IconOutLink),
  'chevron-right': markRaw(IconChevronRight),
};

const resolveIcon = (value: string): Component | string => {
  const iconMatch =
    value.match(/^__ICON:([\w-]+)__$/) || value.match(/^__ICON__([\w-]+)__$/);
  return iconMatch ? (ICON_MAP[iconMatch[1]] ?? value) : value;
};

// 递归解析 nav 数据标记：icon 字符串映射组件、href 中 __ENV:VAR__ 替换为环境变量值
function resolveNode(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(resolveNode);
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] =
        k === 'icon' && typeof v === 'string' ? resolveIcon(v) : resolveNode(v);
    }
    return out;
  }
  if (typeof value === 'string') {
    return value.replace(/__ENV:([A-Z0-9_]+)__/g, (orig, key: string) => {
      if (ENV_MAP[key] == null) {
        console.warn(`[useNavContent] unresolved ${orig} — kept as-is`);
        return orig;
      }
      return ENV_MAP[key];
    });
  }
  return value;
}

// 顶部导航数据（.content/nav/{zh,en}.yaml），AppHeader 消费；
// JSON 产物见 scripts/gen-nav.cjs → public/nav/{zh,en}.json（供文档中心拉取，本项目不走 JSON）
export const useNavContent = () => {
  const { lang } = useData();
  const navData = computed<NavItemT[]>(() =>
    resolveNode(navContent[lang.value as 'zh' | 'en'] ?? navContent.zh) as NavItemT[]
  );
  return { navData };
};
