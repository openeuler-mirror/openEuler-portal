declare module '#content/nav' {
  import type { NavItemT } from '@opendesign-plus/components';

  // 结构对齐 OHeader props 的 navData（NavItemT[]）；
  // children[].icon 为 __ICON:name__ 标记字符串（outlink/chevron-right），useNavContent 运行时映射回组件；
  // href 支持 __ENV:VAR__ 占位符，useNavContent 运行时解析（dev/prod 域名不同）；
  // JSON 产物见 scripts/gen-nav.cjs → app/.vitepress/public/nav/{zh,en}.json（供文档中心拉取）
  const data: {
    zh: NavItemT[];
    en: NavItemT[];
  };

  export default data;
}
