import { expect, describe, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

import { slugifyEvent } from '../app/.vitepress/src-new/shared/event-slug';

const PROJECT_ROOT = process.cwd();
const ACTIVITY_DIR = path.join(PROJECT_ROOT, '.content/activity');
const IMAGES_DIR = path.join(ACTIVITY_DIR, 'images');

interface EventItem {
  title_zh: string;
  title_en: string;
  start_date: string;
  end_date: string;
  address_zh?: string;
  address_en?: string;
  city_zh?: string;
  city_en?: string;
  synopsis_zh?: string;
  synopsis_en?: string;
  status: 'ended' | 'ongoing';
  format: 'offline' | 'online' | 'hybrid';
  series: string;
  group_name?: string;
  poster_image?: string;
  poster_image_mb?: string;
  agenda_image?: string;
  signup_url?: string;
  signup_url_mb?: string;
  review_url?: string;
}

interface SummitItem {
  id: string;
  title_zh: string;
  title_en: string;
  start_date?: string;
  end_date?: string;
  address_zh?: string;
  address_en?: string;
  format?: string;
}

interface PlanEvent {
  name_zh: string;
  name_en: string;
  location_zh?: string;
  location_en?: string;
  month?: number;
  start_month?: number;
  duration?: number;
  link?: string;
  deadline?: string;
}

interface PlanCategory {
  id: string;
  title_zh: string;
  title_en: string;
  icon: string;
  desc_zh?: string;
  desc_en?: string;
  email?: string;
  events: PlanEvent[];
}

function loadYaml(filename: string): any {
  const fp = path.join(ACTIVITY_DIR, filename);
  return yaml.load(fs.readFileSync(fp, 'utf8'));
}

const eventsData = loadYaml('events.yaml') as EventItem[];
const summitData = loadYaml('summit.yaml') as SummitItem[];
const planData = loadYaml('plan.yaml') as PlanCategory[];

describe('events.yaml — slug 唯一性', () => {
  it('所有 event slug 互不重复（slug = title_en slugify）', () => {
    const slugs = eventsData.map((e) => slugifyEvent(e));
    const dups = slugs.filter((s, i) => slugs.indexOf(s) !== i);
    expect(dups, `重复 event slug: ${dups.join(', ')}（title_en 冲突，将导致详情页 404）`).toEqual([]);
  });

  it('slug 仅含字母数字与连字符', () => {
    for (const ev of eventsData) {
      const slug = slugifyEvent(ev);
      expect(slug, `title="${ev.title_zh}" slug="${slug}" 含非法字符`).toMatch(/^[a-zA-Z0-9]+(-[a-zA-Z0-9]+)*$/);
    }
  });
});

describe('events.yaml — 必填字段校验', () => {
  const requiredFields: (keyof EventItem)[] = [
    'title_zh', 'title_en', 'start_date', 'end_date', 'status', 'format', 'series',
  ];

  it('每条 event 必填字段齐全', () => {
    for (const ev of eventsData) {
      for (const field of requiredFields) {
        expect(ev[field], `title="${ev.title_zh}" 缺少必填字段 ${field}`).toBeDefined();
      }
    }
  });

  it('status 值仅为 ended 或 ongoing', () => {
    for (const ev of eventsData) {
      expect(['ended', 'ongoing'], `title="${ev.title_zh}" status="${ev.status}" 不合法`).toContain(ev.status);
    }
  });

  it('format 值仅为 offline / online / hybrid', () => {
    for (const ev of eventsData) {
      expect(['offline', 'online', 'hybrid'], `title="${ev.title_zh}" format="${ev.format}" 不合法`).toContain(ev.format);
    }
  });

  it('start_date 和 end_date 格式为 YYYY-MM-DD HH:mm', () => {
    for (const ev of eventsData) {
      expect(ev.start_date, `title="${ev.title_zh}" start_date 格式错误`).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
      expect(ev.end_date, `title="${ev.title_zh}" end_date 格式错误`).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
    }
  });
});

describe('events.yaml — 含图片的条目资源存在性', () => {
  it('agenda_image 对应的图片文件存在', () => {
    const missing: string[] = [];
    for (const ev of eventsData) {
      if (!ev.agenda_image) continue;
      const imgPath = ev.agenda_image.replace(/^\.\//, '');
      const fp = path.join(ACTIVITY_DIR, imgPath);
      if (!fs.existsSync(fp)) {
        missing.push(`title="${ev.title_zh}" -> ${ev.agenda_image}`);
      }
    }
    expect(missing, `缺失议程图:\n${missing.join('\n')}`).toEqual([]);
  });
});

describe('events.yaml — 条目内容校验', () => {
  it('成都站 — title_zh 含成都, city_zh 为成都市', () => {
    const ev = eventsData.find((e) => e.title_zh.includes('成都') && e.city_zh === '成都市')!;
    expect(ev).toBeDefined();
    expect(ev.title_zh).toContain('成都');
    expect(ev.city_zh).toBe('成都市');
  });

  it('北京站 — title_zh 含北京, city_zh 为北京市', () => {
    const ev = eventsData.find((e) => e.title_zh.includes('北京') && e.city_zh === '北京市')!;
    expect(ev).toBeDefined();
    expect(ev.title_zh).toContain('北京');
    expect(ev.city_zh).toBe('北京市');
  });

  it('含 group_name 的条目 group_name 非空', () => {
    for (const ev of eventsData) {
      if (ev.group_name !== undefined) {
        expect(ev.group_name, `title="${ev.title_zh}" group_name 不应为空`).toBeTruthy();
      }
    }
  });
});

describe('summit.yaml — 基础校验', () => {
  it('所有 summit id 互不重复', () => {
    const ids = summitData.map((s) => s.id);
    const dups = ids.filter((id, i) => ids.indexOf(id) !== i);
    expect(dups, `重复 summit id: ${dups.join(', ')}`).toEqual([]);
  });

  it('每条 summit 必填字段齐全(id/title_zh/title_en)', () => {
    for (const s of summitData) {
      expect(s.id).toBeDefined();
      expect(s.title_zh).toBeDefined();
      expect(s.title_en).toBeDefined();
    }
  });

  it('含日期的 summit start_date 格式正确', () => {
    for (const s of summitData) {
      if (s.start_date) {
        expect(s.start_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
    }
  });
});

describe('plan.yaml — 结构校验', () => {
  it('包含 5 个类别', () => {
    expect(planData.length).toBe(5);
  });

  it('类别 id 包含 opensource/ecology/developer/college/release', () => {
    const ids = planData.map((c) => c.id);
    expect(ids).toContain('opensource');
    expect(ids).toContain('ecology');
    expect(ids).toContain('developer');
    expect(ids).toContain('college');
    expect(ids).toContain('release');
  });

  it('每个类别有 title_zh 和 title_en', () => {
    for (const cat of planData) {
      expect(cat.title_zh, `类别 ${cat.id} 缺少 title_zh`).toBeDefined();
      expect(cat.title_en, `类别 ${cat.id} 缺少 title_en`).toBeDefined();
    }
  });

  it('每个类别的 events 数组非空', () => {
    for (const cat of planData) {
      expect(cat.events.length, `类别 ${cat.id} events 为空`).toBeGreaterThan(0);
    }
  });

  it('非 college 类别的 event 有 month 字段', () => {
    for (const cat of planData) {
      if (cat.id === 'college') continue;
      for (const ev of cat.events) {
        expect(ev.month, `类别 ${cat.id} event "${ev.name_zh}" 缺少 month`).toBeDefined();
      }
    }
  });

  it('college 类别的 event 有 start_month 和 duration', () => {
    const college = planData.find((c) => c.id === 'college')!;
    for (const ev of college.events) {
      expect(ev.start_month, `college event "${ev.name_zh}" 缺少 start_month`).toBeDefined();
      expect(ev.duration, `college event "${ev.name_zh}" 缺少 duration`).toBeDefined();
    }
  });

  it('每个 event 有 name_zh 和 name_en', () => {
    for (const cat of planData) {
      for (const ev of cat.events) {
        expect(ev.name_zh, `类别 ${cat.id} event 缺少 name_zh`).toBeDefined();
        expect(ev.name_en, `类别 ${cat.id} event 缺少 name_en`).toBeDefined();
      }
    }
  });

  it('opensource 类别 June(month=6) 有开放原子开源生态大会', () => {
    const os = planData.find((c) => c.id === 'opensource')!;
    const junEvents = os.events.filter((e) => e.month === 6);
    const openAtom = junEvents.find((e) => e.name_zh.includes('开放原子'));
    expect(openAtom).toBeDefined();
    expect(openAtom!.location_zh).toBe('中国 北京');
  });

  it('opensource 类别 November(month=11) 操作系统大会 location_zh/en 不为 TBD', () => {
    const os = planData.find((c) => c.id === 'opensource')!;
    const novEvents = os.events.filter((e) => e.month === 11);
    const osConf = novEvents.find((e) => e.name_zh.includes('操作系统大会'));
    expect(osConf).toBeDefined();
    expect(osConf!.location_zh).toBe('中国 北京');
    expect(osConf!.location_en).toBe('Beijing, China');
  });

  it('opensource 类别 November(month=11) 开放原子开源开发者大会 location_zh/en 不为 TBD', () => {
    const os = planData.find((c) => c.id === 'opensource')!;
    const novEvents = os.events.filter((e) => e.month === 11);
    const devConf = novEvents.find((e) => e.name_zh.includes('开放原子开源开发者大会'));
    expect(devConf).toBeDefined();
    expect(devConf!.location_zh).toBe('中国 郑州');
    expect(devConf!.location_en).toBe('Zhengzhou, China');
  });
});

describe('plan.yaml — 2026 活动刷新（issue #714）', () => {
  it('opensource 类别 October(month=10) 新增第六届 RISC-V 中国峰会', () => {
    const os = planData.find((c) => c.id === 'opensource')!;
    const octEvents = os.events.filter((e) => e.month === 10);
    const riscv = octEvents.find((e) => e.name_zh.includes('RISC-V'));
    expect(riscv).toBeDefined();
    expect(riscv!.name_zh).toBe('第六届 RISC-V 中国峰会');
    expect(riscv!.name_en).toBe('6th RISC-V China Summit');
    expect(riscv!.location_zh).toBe('中国 深圳');
    expect(riscv!.location_en).toBe('Shenzhen, China');
  });

  it('opensource 类别 December(month=12) 已删除 GITEX Global', () => {
    const os = planData.find((c) => c.id === 'opensource')!;
    const gitex = os.events.find((e) => e.name_zh.includes('GITEX') || e.name_en.includes('GITEX'));
    expect(gitex).toBeUndefined();
  });

  it('ecology 类别 November(month=11) 新增 鲲鹏昇腾开源技术高校行华北站', () => {
    const eco = planData.find((c) => c.id === 'ecology')!;
    const novEvents = eco.events.filter((e) => e.month === 11);
    const kp = novEvents.find((e) => e.name_zh.includes('鲲鹏昇腾'));
    expect(kp).toBeDefined();
    expect(kp!.name_en).toBe('Kunpeng & Ascend Open Source Tech Campus Tour North China');
    expect(kp!.location_zh).toBe('中国 北京');
    expect(kp!.location_en).toBe('Beijing, China');
  });

  it('ecology 类别 November(month=11) 新增 SIGOPS ATC 2026', () => {
    const eco = planData.find((c) => c.id === 'ecology')!;
    const novEvents = eco.events.filter((e) => e.month === 11);
    const sigops = novEvents.find((e) => e.name_zh.includes('SIGOPS'));
    expect(sigops).toBeDefined();
    expect(sigops!.name_en).toBe('SIGOPS ATC 2026');
    expect(sigops!.location_zh).toBe('中国 香港');
    expect(sigops!.location_en).toBe('Hong Kong, China');
  });

  it('ecology 类别已删除 CLK 2026', () => {
    const eco = planData.find((c) => c.id === 'ecology')!;
    const clk = eco.events.find((e) => e.name_zh.includes('CLK') || e.name_en.includes('CLK'));
    expect(clk).toBeUndefined();
  });

  it('developer 类别 October(month=10) 新增 openEuler AI Agent 可靠性 & 软件工程 Meetup 西安站', () => {
    const dev = planData.find((c) => c.id === 'developer')!;
    const octEvents = dev.events.filter((e) => e.month === 10);
    const xa = octEvents.find((e) => e.name_zh.includes('AI Agent') && e.name_zh.includes('西安'));
    expect(xa).toBeDefined();
    expect(xa!.name_en).toBe("openEuler AI Agent Reliability & Software Engineering Meetup Xi'an");
    expect(xa!.location_zh).toBe('中国 西安');
    expect(xa!.location_en).toBe("Xi'an, China");
  });

  it('developer 类别 November(month=11) 新增 openEuler 用户组 Meetup 香港站', () => {
    const dev = planData.find((c) => c.id === 'developer')!;
    const novEvents = dev.events.filter((e) => e.month === 11);
    const hk = novEvents.find((e) => e.name_zh.includes('用户组') && e.name_zh.includes('香港'));
    expect(hk).toBeDefined();
    expect(hk!.name_en).toBe('openEuler User Group Meetup Hong Kong');
    expect(hk!.location_zh).toBe('中国 香港');
    expect(hk!.location_en).toBe('Hong Kong, China');
  });

  it('developer 类别 November(month=11) 新增 openEuler 云原生开源中间件 Meetup 天津站', () => {
    const dev = planData.find((c) => c.id === 'developer')!;
    const novEvents = dev.events.filter((e) => e.month === 11);
    const tj = novEvents.find((e) => e.name_zh.includes('天津'));
    expect(tj).toBeDefined();
    expect(tj!.name_en).toBe('openEuler Cloud Native Middleware Meetup Tianjin');
    expect(tj!.location_zh).toBe('中国 天津');
    expect(tj!.location_en).toBe('Tianjin, China');
  });
});

describe('events.yaml — 新增西安站 / 香港站条目（issue #714）', () => {
  it('存在 openEuler AI Agent 可靠性 & 软件工程 Meetup 西安站 条目', () => {
    const ev = eventsData.find((e) => e.title_zh.includes('AI Agent') && e.title_zh.includes('西安'));
    expect(ev).toBeDefined();
    expect(ev!.title_en).toBe("openEuler AI Agent Reliability & Software Engineering Meetup Xi'an");
    expect(ev!.start_date).toBe('2026-10-31 13:30');
    expect(ev!.end_date).toBe('2026-10-31 17:35');
    expect(ev!.city_zh).toBe('西安市');
    expect(ev!.city_en).toBe("Xi'an");
    expect(ev!.status).toBe('ended');
    expect(ev!.format).toBe('offline');
    expect(ev!.series).toBe('meetup');
    expect(ev!.agenda_image).toBe('./images/detail-261031.png');
  });

  it('存在 openEuler 用户组 Meetup 香港站 条目', () => {
    const ev = eventsData.find((e) => e.title_zh.includes('用户组') && e.title_zh.includes('香港'));
    expect(ev).toBeDefined();
    expect(ev!.title_en).toBe('openEuler User Group Meetup Hong Kong');
    expect(ev!.start_date).toBe('2026-11-17 14:00');
    expect(ev!.end_date).toBe('2026-11-17 18:00');
    expect(ev!.city_zh).toBe('香港');
    expect(ev!.city_en).toBe('Hong Kong');
    expect(ev!.status).toBe('ended');
    expect(ev!.format).toBe('offline');
    expect(ev!.series).toBe('meetup');
    expect(ev!.agenda_image).toBe('./images/detail-261117.png');
  });

  it('新增条目的 poster_image 资产文件存在', () => {
    const ASSETS_DIR = path.join(PROJECT_ROOT, 'app/.vitepress/src-new/assets');
    const refs = [
      '~@/assets/category/user-group/city/xian.jpg',
      '~@/assets/category/user-group/city/xianggang.jpg',
    ];
    for (const ref of refs) {
      const rel = ref.replace(/^~@\/assets\//, '');
      expect(fs.existsSync(path.join(ASSETS_DIR, rel)), `缺失 poster_image 资产: ${ref}`).toBe(true);
    }
  });
});

describe('海报图资产 — default-one 兜底资产存在性', () => {
  const ASSETS_DIR = path.join(PROJECT_ROOT, 'app/.vitepress/src-new/assets');

  it('default-one.jpg(PC 端兜底海报)存在于 assets/category/event/city/', () => {
    expect(fs.existsSync(path.join(ASSETS_DIR, 'category/event/city/default-one.jpg'))).toBe(true);
  });

  it('default-one-mb.jpg(移动端兜底海报)存在于 assets/category/event/city/', () => {
    expect(fs.existsSync(path.join(ASSETS_DIR, 'category/event/city/default-one-mb.jpg'))).toBe(true);
  });
});

describe('集成: vite-plugin-content-yaml 加载 activity YAML', () => {
  it('activityContent 目录 import 包含 events/summit/plan 3 个 key', async () => {
    const activityContent = await import('#content/activity') as any;
    const keys = Object.keys(activityContent.default);
    expect(keys).toContain('events');
    expect(keys).toContain('summit');
    expect(keys).toContain('plan');
  });

  it('events 数组长度与原始 YAML 一致', async () => {
    const activityContent = await import('#content/activity') as any;
    expect(activityContent.default.events.length).toBe(eventsData.length);
  });

  it('summit 数组长度与原始 YAML 一致', async () => {
    const activityContent = await import('#content/activity') as any;
    expect(activityContent.default.summit.length).toBe(summitData.length);
  });
});
