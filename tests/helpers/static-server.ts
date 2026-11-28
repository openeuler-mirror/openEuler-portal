import { createReadStream } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { isFile } from './fs-utils';
import { join, normalize, resolve as resolvePath } from 'node:path';

/**
 * 零依赖静态文件服务（contract 层专用）。
 *
 * 托管构建产物目录，供契约用例以 fetch 断言「产物里真实可达」。
 * 端口传 0 由系统自动分配，跑测试不与本地 dev / 其他服务抢端口；
 * 服务在测试结束后由返回的 close() 关闭。
 */

/** 常见产物扩展名 → Content-Type 映射（未列出的按二进制流处理） */
const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

/** 静态服务实例：根 URL 与关闭句柄 */
export interface StaticServerT {
  /** 服务根 URL（形如 http://127.0.0.1:端口，不带尾斜杠） */
  url: string;
  /** 关闭服务并释放端口 */
  close: () => Promise<void>;
}

/** 推断文件的 Content-Type（按扩展名，未知类型按通用二进制流） */
function contentTypeOf(file: string): string {
  const dot = file.lastIndexOf('.');
  const type = dot < 0 ? '' : CONTENT_TYPES[file.slice(dot).toLowerCase()];
  return type ?? 'application/octet-stream';
}

/**
 * 把请求路径映射到产物目录里的文件。
 *
 * 产物站点开了 cleanUrls：页面对外是无扩展名的目录形态（如 /zh/download/），
 * 磁盘上是目录下的 index.html，这里显式做这层映射——真实部署的静态托管
 * （nginx / CDN）同样处理这一步，映射缺失即部署面坏。
 */
function mapToFile(dir: string, pathname: string): string | null {
  // 产物里的 href 带有 URL 编码（如 %20、中文路径），先解码再走文件系统
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  // 归一化后必须仍落在产物目录内，防路径穿越
  const target = normalize(join(dir, decoded));
  if (target !== dir && !target.startsWith(dir + '/')) {
    return null;
  }

  if (isFile(target)) return target;

  // 目录或无扩展名路径（cleanUrls）→ 目录下的 index.html
  const withIndex = join(target, 'index.html');
  if (isFile(withIndex)) return withIndex;

  return null;
}

/**
 * 在本机起一个托管指定目录的静态服务。
 *
 * @param dir 被托管的产物目录（绝对路径）
 * @returns 服务实例：根 URL 与 close() 关闭句柄
 */
export async function startStaticServer({ dir }: { dir: string }): Promise<StaticServerT> {
  const root = resolvePath(dir);
  const server: Server = createServer((req, res) => {
    // 只认 GET / HEAD；query 与 hash 不参与文件定位（产物按路径命中）
    const { pathname = '/' } = new URL(req.url ?? '/', 'http://localhost');
    const file = mapToFile(root, pathname);

    if (!file) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    res.writeHead(200, { 'content-type': contentTypeOf(file) });
    createReadStream(file).pipe(res);
  });

  await new Promise<void>((onListen) => {
    // 监听 127.0.0.1：产物断言只在本机跑，不暴露网络面
    server.listen(0, '127.0.0.1', onListen);
  });

  const address = server.address();
  if (address == null || typeof address === 'string') {
    await new Promise<void>((onClose) => server.close(() => onClose()));
    throw new Error(`静态服务启动后取不到端口（address=${JSON.stringify(address)}）`);
  }

  return {
    url: `http://127.0.0.1:${address.port}`,
    close: () =>
      new Promise<void>((onClose) => {
        server.close(() => onClose());
      }),
  };
}
