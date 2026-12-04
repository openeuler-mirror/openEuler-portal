// 活动详情路由 slug 派生
//
// 路由形如 /${locale}/interaction/event-list/${slug}，slug 由活动名（title_en）派生：
//   - openEuler Embedded Meetup Shanghai → openEuler-embedded-meetup-shanghai
//   - openEuler Cloud Native Middleware Meetup - Xi'an → openEuler-cloud-native-middleware-meetup-xian
//   - openEuler Meetup X openGauss Meetup Xi'an → openEuler-meetup-x-opengauss-meetup-xian
//
// slugify 规则：小写 + 移除撇号/&,/括号 + 空格转连字符 + 仅保留 [a-z0-9-] + 合并多余连字符
//   末步将 openeuler 还原为品牌大小写 openEuler（故先清洗非 [a-z0-9-] 再注入大写 E，避免被剥离）
//
// 同一函数在构建时（[event].paths.ts）与运行时（EventDetail.vue）共享，
// 确保 paths() 生成的 slug 与详情页查找逻辑一致。

// 活动详情页路由判定（语言切换过滤用）：
//   详情页为动态路由 /{zh|en}/interaction/event-list/<slug>，仅 zh 提供页面（en 无 [event].md），
//   语言切换器需按此判定隐藏切换项，避免切到不存在的 en 页面 404。
//   静态子页（latest/collect/detail/review/meetup-form）与列表页不属于详情页。
const EVENT_STATIC_SEGMENTS = ['latest', 'collect', 'detail', 'review', 'meetup-form'];

export function isEventDetailPath(path: string): boolean {
  const m = path.match(/^\/(?:zh|en)\/interaction\/event-list\/([^/]+)\/?$/);
  if (!m) return false;
  return !EVENT_STATIC_SEGMENTS.includes(m[1]);
}

export interface EventSlugInput {
  title_en?: string;
  title_zh?: string;
}

export function slugifyEvent(ev: EventSlugInput): string {
  const title = ev.title_en || ev.title_zh || '';
  return slugifyTitle(title);
}

export function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[&,]/g, '')
    .replace(/[()]/g, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .replace(/openeuler/g, 'openEuler');
}
