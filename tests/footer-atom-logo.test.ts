import { expect, describe, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const PROJECT_ROOT = process.cwd();
const CONTENT_FOOTER_DIR = path.join(PROJECT_ROOT, '.content/footer');
const ATOM_LOGO_SVG = path.join(CONTENT_FOOTER_DIR, 'images/atom-logo.svg');
const ATOM_LOGO_PNG = path.join(CONTENT_FOOTER_DIR, 'images/atom-logo.png');
const SRC_NEW_FOOTER_ASSETS = path.join(
  PROJECT_ROOT,
  'app/.vitepress/src-new/assets/category/footer'
);
const APP_FOOTER_VUE = path.join(
  PROJECT_ROOT,
  'app/.vitepress/src-new/components/AppFooter.vue'
);

function readSvg(filePath: string): string {
  return fs.readFileSync(filePath, 'utf8');
}

describe('atom-logo.svg — 基金会 logo（SVG 版）资产有效性', () => {
  it('atom-logo.svg 文件存在且非空', () => {
    expect(
      fs.existsSync(ATOM_LOGO_SVG),
      '.content/footer/images/atom-logo.svg 应存在'
    ).toBe(true);
    const stat = fs.statSync(ATOM_LOGO_SVG);
    expect(stat.size, 'SVG 文件大小应大于 0').toBeGreaterThan(0);
  });

  it('atom-logo.svg 是合法 SVG（含 <svg> 根元素与 viewBox）', () => {
    const svg = readSvg(ATOM_LOGO_SVG);
    expect(svg.includes('<svg'), '应包含 <svg> 根元素').toBe(true);
    expect(
      /viewBox="[^"]+"/.test(svg),
      '应声明 viewBox（保证任意尺寸下矢量渲染）'
    ).toBe(true);
  });

  it('atom-logo.svg 为纯矢量（无 <text> 字体依赖、无内嵌位图）', () => {
    const svg = readSvg(ATOM_LOGO_SVG);
    expect(/<text[\s>]/.test(svg), '不应包含 <text>（渲染会依赖用户字体）').toBe(
      false
    );
    expect(
      /data:image\/(png|jpe?g|gif|webp)/i.test(svg),
      '不应内嵌位图（data URI）'
    ).toBe(false);
  });

  it('atom-logo.svg 无脚本与外部引用（安全）', () => {
    const svg = readSvg(ATOM_LOGO_SVG);
    expect(
      /<script|on[a-z]+\s*=/i.test(svg),
      '不应包含脚本或事件属性'
    ).toBe(false);
    expect(
      /(xlink:href|[^f]href)="(?!#)/i.test(svg),
      '不应引用外部资源'
    ).toBe(false);
  });

  it('atom-logo.svg 为反白版本（白色填充，适配页脚深色背景）', () => {
    const svg = readSvg(ATOM_LOGO_SVG);
    expect(
      /fill="(rgb\(255,\s*255,\s*255\)|#fff)"/i.test(svg),
      '主填充应为白色（反白版，接受 rgb()/#fff 两种记法）；若更换为正稿请确认页脚背景已改为浅色'
    ).toBe(true);
  });
});

describe('atom-logo 旧资产清理', () => {
  it('.content/footer/images/atom-logo.png 已删除', () => {
    expect(
      fs.existsSync(ATOM_LOGO_PNG),
      '旧版 atom-logo.png 应已删除'
    ).toBe(false);
  });

  it('src-new/assets/category/footer 下无 atom-logo 资产（统一收敛到 .content 数据管线）', () => {
    const files = fs.existsSync(SRC_NEW_FOOTER_ASSETS)
      ? fs.readdirSync(SRC_NEW_FOOTER_ASSETS)
      : [];
    const atomFiles = files.filter((f) => f.startsWith('atom-logo'));
    expect(
      atomFiles,
      'src-new 下不应再保留 atom-logo 资产（页脚 logo 由 .content/footer yaml 驱动）'
    ).toEqual([]);
  });
});

describe('footer yaml — 基金会 logo 引用一致性', () => {
  const yamlFiles = ['zh.yaml', 'en.yaml'];

  it('zh/en 两个语言的 info.logo 均指向 ./images/atom-logo.svg', () => {
    for (const file of yamlFiles) {
      const content = fs.readFileSync(
        path.join(CONTENT_FOOTER_DIR, file),
        'utf8'
      );
      expect(
        /^  logo: \.\/images\/atom-logo\.svg$/m.test(content),
        `${file} 中 info.logo 应为 ./images/atom-logo.svg`
      ).toBe(true);
      expect(
        content.includes('atom-logo.png'),
        `${file} 不应再引用 atom-logo.png`
      ).toBe(false);
    }
  });

  it('info.href 基金会链接保持 https://openatom.cn', () => {
    for (const file of yamlFiles) {
      const content = fs.readFileSync(
        path.join(CONTENT_FOOTER_DIR, file),
        'utf8'
      );
      expect(
        content.includes("'https://openatom.cn'"),
        `${file} 应保留基金会官网链接 openatom.cn`
      ).toBe(true);
    }
  });
});

describe('AppFooter.vue — logo 数据驱动渲染', () => {
  it('通过 #content/footer 导入数据（yaml 资源管线）', () => {
    const content = fs.readFileSync(APP_FOOTER_VUE, 'utf8');
    expect(
      content.includes("'#content/footer'"),
      '应从 #content/footer 导入页脚数据'
    ).toBe(true);
  });

  it('将 content.info（含 logo）透传给 OFooter', () => {
    const content = fs.readFileSync(APP_FOOTER_VUE, 'utf8');
    expect(
      content.includes(':info="content.info"'),
      '应通过 :info 透传（logo 由 yaml 数据决定）'
    ).toBe(true);
  });

  it('组件内无硬编码 atom-logo 引用', () => {
    const content = fs.readFileSync(APP_FOOTER_VUE, 'utf8');
    expect(
      content.includes('atom-logo'),
      'logo 路径不应硬编码在组件里（应全部走 yaml 数据）'
    ).toBe(false);
  });
});
