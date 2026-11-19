// 构建时脚本（shared-data-json）：从 .content/nav/{zh,en}.yaml
// 生成 app/.vitepress/public/nav/{zh,en}.json，供姊妹项目（文档中心等）跨项目拉取。
// 标记规范：
//   __ENV:VAR__      环境变量哨兵，从 app/.env.production（+ 本地 app/.env 覆盖）取值，可嵌在字符串中
//   __ICON:name__    图标标识，转为 icon: 'name' 字符串（兼容旧写法 __ICON__name），消费方映射回组件
//   ./images/x.jpg   图片路径，改写为 {官网域名}/nav/images/x.jpg 完整 URL（图片拷贝到 public/nav/images/）
// 标记解析不了时保留原样并打警告，绝不生成残缺 JSON。
const fs = require('fs');
const path = require('path');

const DATA_TYPE = 'nav';
const repoRoot = path.resolve(__dirname, '..');
const contentDir = path.join(repoRoot, '.content');
const publicDir = path.join(repoRoot, 'app/.vitepress/public');

// yaml 库解析：优先根 node_modules（pnpm 公共 hoist），fallback 到 .pnpm store
function resolveYaml() {
  try {
    // eslint-disable-next-line import/no-unresolved
    return require('yaml');
  } catch (e) {
    const storeDir = path.join(repoRoot, 'node_modules/.pnpm');
    const dir = fs.readdirSync(storeDir).find((d) => /^yaml@\d/.test(d));
    if (dir) return require(path.join(storeDir, dir, 'node_modules/yaml'));
    throw e;
  }
}
const yaml = resolveYaml();

// ---- 读 .env：.env 为本地基础（gitignore，可缺省），.env.production 为部署基线（进版本控制，后读覆盖）----
function loadEnv() {
  const env = {};
  const tryRead = (file) => {
    if (!fs.existsSync(file)) return;
    for (const line of fs.readFileSync(file, 'utf-8').split(/\r?\n/)) {
      const m = line.match(/^\s*([\w.-]+)\s*=\s*(.*)\s*$/);
      if (m && !m[1].startsWith('#')) {
        env[m[1]] = m[2].replace(/^['"]|['"]$/g, '').trim();
      }
    }
  };
  tryRead(path.join(repoRoot, 'app/.env'));
  tryRead(path.join(repoRoot, 'app/.env.production'));
  return env;
}
const env = loadEnv();
// 官网站点基址（.env.production 的 VITE_MAIN_DOMAIN_URL），用于把图片路径烙成完整 URL 供姊妹项目直接使用；
// 为空时退化为站内绝对路径 /nav/images/xxx（与旧行为一致）
const PORTAL_BASE = (env.VITE_MAIN_DOMAIN_URL || '').replace(/\/+$/, '');

// ---- 递归解析标记 ----
function resolveMarkers(obj, locale) {
  if (Array.isArray(obj)) return obj.map((v) => resolveMarkers(v, locale));
  if (obj && typeof obj === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      out[k] = resolveMarkers(v, locale);
    }
    return out;
  }
  if (typeof obj === 'string') {
    // __ICON:name__（兼容旧写法 __ICON__name）整值匹配 → 转为图标标识字符串，消费方映射组件
    const iconMatch = obj.match(/^__ICON:([\w-]+)__/) || obj.match(/^__ICON__([\w-]+)__/);
    if (iconMatch) return iconMatch[1];
    // __ENV:VAR__ 可嵌在字符串中（如 __ENV:VAR__/zh），解析不了保留原样 + 警告
    let s = obj.replace(/__ENV:([\w]+)__/g, (orig, k) => {
      if (env[k] == null) {
        console.warn(
          `⚠️  unresolved ${orig} in ${DATA_TYPE}/${locale}.yaml — kept as-is`
        );
        return orig;
      }
      return env[k];
    });
    // 残留旧写法 __XXX__（无冒号前缀）→ 警告保留（如 __VITE_XXX__，应迁移为 __ENV:VITE_XXX__）
    const legacy = s.match(/__[A-Z][A-Z0-9_]*__/g);
    if (legacy) {
      console.warn(
        `⚠️  legacy marker ${legacy.join(',')} in ${DATA_TYPE}/${locale}.yaml — kept as-is`
      );
    }
    // 图片 ./images/xxx → {官网域名}/nav/images/xxx（拷贝到 public/nav/images/）
    return s.replace(/\.\/images\//g, `${PORTAL_BASE}/${DATA_TYPE}/images/`);
  }
  return obj;
}

// ---- 拷贝图片到 public/nav/images/ ----
const imgSrc = path.join(contentDir, DATA_TYPE, 'images');
const imgDest = path.join(publicDir, DATA_TYPE, 'images');
if (fs.existsSync(imgSrc)) {
  fs.mkdirSync(imgDest, { recursive: true });
  for (const f of fs.readdirSync(imgSrc)) {
    fs.copyFileSync(path.join(imgSrc, f), path.join(imgDest, f));
  }
  console.log(
    `🖼  copied ${fs.readdirSync(imgDest).length} images to app/.vitepress/public/${DATA_TYPE}/images/`
  );
}

// ---- 遍历 locale 写出 JSON ----
for (const locale of ['zh', 'en']) {
  const data = yaml.parse(
    fs.readFileSync(path.join(contentDir, DATA_TYPE, `${locale}.yaml`), 'utf-8')
  );
  const resolved = resolveMarkers(data, locale);
  const outFile = path.join(publicDir, DATA_TYPE, `${locale}.json`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  fs.writeFileSync(outFile, JSON.stringify(resolved, null, 2));
  console.log(`✅ ${path.relative(repoRoot, outFile)}`);
}
