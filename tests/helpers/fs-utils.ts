import { statSync } from 'node:fs';

/** 路径存在且是普通文件（目录 / 断链返回 false） */
export function isFile(path: string): boolean {
  try {
    return statSync(path).isFile();
  } catch {
    return false;
  }
}
