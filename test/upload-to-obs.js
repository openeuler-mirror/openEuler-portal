const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const ObsClient = require('esdk-obs-nodejs');

const CONFIG = {
  accessKeyId: 'HPUAJAYYG859N4OYXBM9',
  secretAccessKey: 'btH16lR9QPyNtHvxqI4RLHapIpZ5ePAojZNk0HoO',
  server: 'https://obs.cn-south-1.myhuaweicloud.com',
  bucket: 'openeuler-efc3',
  prefix: '',
  uploadDir: path.resolve(__dirname, '../.vitepress/dist-summit2026'),
  pageSources: [
    'zh/interaction/summit-list/summit2026/index.md',
    'en/interaction/summit-list/summit2026/index.md',
  ],
  staticCopyFiles: [
    { src: 'zh/other/privacy/index.md', dest: 'file/zh/privacy' },
    { src: 'en/other/privacy/index.md', dest: 'file/en/privacy' },
    { src: 'zh/other/legal/index.md', dest: 'file/zh/legal' },
    { src: 'en/other/legal/index.md', dest: 'file/en/legal' },
  ],
  multipartThreshold: 10 * 1024 * 1024,
  taskNum: 10,
  cleanBatchSize: 1000,
};

const SKIP_NAMES = new Set([
  'node_modules',
  'upload-to-obs.js',
  'package.json',
  'package-lock.json',
]);

function listFiles(dir, base = dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_NAMES.has(entry.name) || entry.name.startsWith('.')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(fullPath, base));
    } else if (entry.isFile()) {
      files.push({
        fullPath,
        key: path.relative(base, fullPath).split(path.sep).join('/'),
        size: fs.statSync(fullPath).size,
      });
    }
  }
  return files;
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes)) return '?';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function createProgressPrinter(label) {
  let lastPrint = 0;
  return (transferred, total, costSec) => {
    const now = Date.now();
    const done = transferred >= total;
    if (!done && now - lastPrint < 100) return;
    lastPrint = now;
    const percent = total > 0 ? Math.min(100, (transferred / total) * 100) : 100;
    const width = 20;
    const filled = Math.round((percent / 100) * width);
    const bar = `[${'='.repeat(filled)}${' '.repeat(width - filled)}]`;
    const speed = costSec > 0 ? ` ${formatBytes(transferred / costSec)}/s` : '';
    process.stdout.write(
      `\r${bar} ${percent.toFixed(1).padStart(5)}% ${formatBytes(transferred)}/${formatBytes(total)}${speed} ${label}`
    );
    if (done) process.stdout.write('\n');
  };
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds)) return '?';
  if (seconds < 60) return `${seconds.toFixed(1)}s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.round(seconds % 60);
  if (h > 0) return `${h}h ${m}m ${s}s`;
  return `${m}m ${s}s`;
}

const call = (client, method, param) =>
  new Promise((resolve, reject) => {
    client[method](param, (err, result) => (err ? reject(err) : resolve(result)));
  });

async function listAllObjects(obsClient) {
  const objects = [];
  let marker;
  for (;;) {
    const r = await call(obsClient, 'listObjects', {
      Bucket: CONFIG.bucket,
      MaxKeys: 1000,
      ...(marker ? { Marker: marker } : {}),
    });
    if (r.CommonMsg.Status >= 300) {
      throw new Error(
        `清理失败 listObjects HTTP ${r.CommonMsg.Status}: ${r.CommonMsg.Code} ${r.CommonMsg.Message}`
      );
    }
    const ir = r.InterfaceResult || {};
    for (const o of ir.Contents || []) {
      objects.push({ key: o.Key, size: Number(o.Size) });
    }
    if (!ir.IsTruncated || !ir.NextMarker) break;
    marker = ir.NextMarker;
  }
  return objects;
}

async function deleteObjectsBatch(obsClient, keys) {
  const r = await call(obsClient, 'deleteObjects', {
    Bucket: CONFIG.bucket,
    Quiet: true,
    Objects: keys.map((key) => ({ Key: key })),
  });
  if (r.CommonMsg.Status >= 300) {
    throw new Error(
      `清理失败 deleteObjects HTTP ${r.CommonMsg.Status}: ${r.CommonMsg.Code} ${r.CommonMsg.Message}`
    );
  }
  return (r.InterfaceResult && r.InterfaceResult.Errors) || [];
}

async function clearBucket(obsClient) {
  const startTime = Date.now();
  const objects = await listAllObjects(obsClient);
  const totalBytes = objects.reduce((sum, o) => sum + o.size, 0);
  console.log(`[清理] 目标桶: ${CONFIG.bucket}`);
  console.log(`[清理] 待删除: ${objects.length} 个对象, 共 ${formatBytes(totalBytes)}`);

  if (objects.length === 0) {
    console.log('[清理] 桶已经是空的，无需清理');
    return;
  }

  const batchSize = CONFIG.cleanBatchSize;
  let deleted = 0;
  const failures = [];
  for (let i = 0; i < objects.length; i += batchSize) {
    const batch = objects.slice(i, i + batchSize).map((o) => o.key);
    const errors = await deleteObjectsBatch(obsClient, batch);
    deleted += batch.length - errors.length;
    for (const e of errors) failures.push(`${e.Key}: ${e.Code} ${e.Message}`);
    console.log(`[清理] 进度: ${Math.min(i + batchSize, objects.length)}/${objects.length}`);
  }

  const remaining = await listAllObjects(obsClient);
  const elapsed = (Date.now() - startTime) / 1000;
  console.log(
    `[清理] 删除完成：成功 ${deleted} 个，失败 ${failures.length} 个，剩余 ${remaining.length} 个，耗时 ${elapsed.toFixed(1)}s`
  );
  if (failures.length) {
    console.log('[清理] 失败列表（前 20 个）:');
    failures.slice(0, 20).forEach((f) => console.log('  ', f));
  }
  if (failures.length || remaining.length) {
    throw new Error(`清理未完成（失败 ${failures.length} 个，剩余 ${remaining.length} 个）`);
  }
}

function putObject(obsClient, bucket, key, sourceFile, onProgress) {
  return new Promise((resolve, reject) => {
    obsClient.putObject(
      {
        Bucket: bucket,
        Key: key,
        SourceFile: sourceFile,
        ACL: 'public-read',
        ...(onProgress ? { ProgressCallback: onProgress } : {}),
      },
      (err, result) => {
        if (err) {
          reject(err instanceof Error ? err : new Error(String(err)));
          return;
        }
        if (result.CommonMsg.Status >= 300) {
          reject(
            new Error(
              `HTTP ${result.CommonMsg.Status}, Code: ${result.CommonMsg.Code}, Message: ${result.CommonMsg.Message}`
            )
          );
          return;
        }
        resolve(result);
      }
    );
  });
}

function uploadFileMultipart(obsClient, bucket, key, sourceFile, onProgress) {
  return new Promise((resolve, reject) => {
    obsClient.uploadFile(
      {
        Bucket: bucket,
        Key: key,
        UploadFile: sourceFile,
        ACL: 'public-read',
        EnableCheckpoint: true,
        TaskNum: CONFIG.taskNum,
        ...(onProgress ? { ProgressCallback: onProgress } : {}),
      },
      (err, result) => {
        if (err) {
          reject(err instanceof Error ? err : new Error(String(err)));
          return;
        }
        if (result && result.CommonMsg && result.CommonMsg.Status >= 300) {
          reject(
            new Error(
              `HTTP ${result.CommonMsg.Status}, Code: ${result.CommonMsg.Code}, Message: ${result.CommonMsg.Message}`
            )
          );
          return;
        }
        resolve(result);
      }
    );
  });
}

function uploadOne(obsClient, bucket, key, file, onProgress) {
  if (file.size >= CONFIG.multipartThreshold) {
    return uploadFileMultipart(obsClient, bucket, key, file.fullPath, onProgress);
  }
  return putObject(obsClient, bucket, key, file.fullPath, onProgress);
}

function countFiles(dir) {
  let n = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) n += countFiles(full);
    else if (entry.isFile()) n++;
  }
  return n;
}

function runBuild(command, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, { cwd, stdio: 'inherit', shell: true });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`vitepress build 失败，退出码 ${code === null ? 'null(被信号终止)' : code}`));
      }
    });
  });
}

async function buildSummitDist() {
  const repoRoot = path.resolve(__dirname, '..');
  const appDir = path.join(repoRoot, 'app');
  const vpDir = path.join(appDir, '.vitepress');
  const tempRoot = path.join(vpDir, '.summit-build-tmp');
  const tempVp = path.join(tempRoot, '.vitepress');

  fs.rmSync(tempRoot, { recursive: true, force: true });
  try {
    fs.mkdirSync(tempVp, { recursive: true });
    const skipEntries = new Set(['dist', 'cache', '.temp', 'dist.tgz', 'config.ts']);
    for (const entry of fs.readdirSync(vpDir)) {
      if (skipEntries.has(entry)) continue;
      fs.symlinkSync(path.join(vpDir, entry), path.join(tempVp, entry));
    }
    fs.symlinkSync(path.join(vpDir, 'config.ts'), path.join(tempVp, 'summit-base-config.ts'));
    const srcExclude = CONFIG.staticCopyFiles.map((t) => `'${t.src}'`).join(', ');
    fs.writeFileSync(
      path.join(tempVp, 'config.ts'),
      `import base from './summit-base-config';\nexport default {\n  ...base,\n  srcExclude: [...(base.srcExclude || []), ${srcExclude}],\n};\n`
    );
    fs.symlinkSync(path.join(appDir, 'vite.config.js'), path.join(tempRoot, 'vite.config.js'));
    for (const rel of [...CONFIG.pageSources, ...CONFIG.staticCopyFiles.map((t) => t.src)]) {
      const dest = path.join(tempRoot, rel);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(path.join(appDir, rel), dest);
    }

    console.log(`构建页面: ${CONFIG.pageSources.join(', ')}`);
    console.log(`执行构建: pnpm exec vitepress build ${tempRoot}`);
    await runBuild(`pnpm exec vitepress build ${tempRoot}`, repoRoot);

    const builtDir = path.join(tempVp, 'dist');
    for (const rel of CONFIG.pageSources) {
      const html = path.join(builtDir, path.dirname(rel), 'index.html');
      if (!fs.existsSync(html)) {
        throw new Error(`构建产物缺少页面: ${html}`);
      }
    }

    fs.rmSync(CONFIG.uploadDir, { recursive: true, force: true });
    fs.renameSync(builtDir, CONFIG.uploadDir);
    console.log(`打包完成: ${CONFIG.uploadDir} (${countFiles(CONFIG.uploadDir)} 个文件)`);
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}

async function main() {
  const { accessKeyId, secretAccessKey, server, bucket, prefix } = CONFIG;
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const buildOnly = args.includes('--build-only');
  const noBuild = args.includes('--no-build');
  const noClean = args.includes('--no-clean');
  const dirArg = args.find((a) => !a.startsWith('--'));
  const uploadDir = dirArg ? path.resolve(dirArg) : CONFIG.uploadDir;

  if (
    !accessKeyId ||
    !secretAccessKey ||
    !bucket ||
    accessKeyId === 'YOUR_ACCESS_KEY_ID' ||
    secretAccessKey === 'YOUR_SECRET_ACCESS_KEY' ||
    bucket === 'YOUR_BUCKET_NAME'
  ) {
    console.error('请先在脚本顶部 CONFIG 中填写 accessKeyId / secretAccessKey / bucket');
    process.exit(1);
  }

  const shouldBuild = buildOnly || (!dirArg && !noBuild && !dryRun);
  const shouldClean = !buildOnly && !dryRun && !noClean;
  const needClient = !buildOnly && !dryRun;

  let files = null;
  if (!shouldBuild) {
    if (!fs.existsSync(uploadDir) || !fs.statSync(uploadDir).isDirectory()) {
      console.error(`上传目录不存在: ${uploadDir}（可先执行 node upload-to-obs.js --build-only 打包）`);
      process.exit(1);
    }
    files = listFiles(uploadDir);
    if (files.length === 0) {
      console.log(`目录 ${uploadDir} 下没有可上传的文件`);
      process.exit(0);
    }
  }

  const obsClient = needClient
    ? new ObsClient({
        access_key_id: accessKeyId,
        secret_access_key: secretAccessKey,
        server,
        max_retry_count: 3,
        timeout: 60,
      })
    : null;

  try {
    if (shouldBuild && shouldClean) {
      console.log('[并行] 打包与清理 OBS 同时开始，全部完成后才开始上传\n');
    }

    const buildTask = shouldBuild ? buildSummitDist() : Promise.resolve();
    const cleanTask = shouldClean ? clearBucket(obsClient) : Promise.resolve();
    const [buildResult, cleanResult] = await Promise.allSettled([buildTask, cleanTask]);

    const failures = [buildResult, cleanResult].filter((r) => r.status === 'rejected');
    if (failures.length) {
      for (const f of failures) {
        console.error(`\n[失败] ${f.reason instanceof Error ? f.reason.message : String(f.reason)}`);
      }
      console.error('\n打包/清理未全部成功，已中止上传');
      process.exitCode = 1;
      return;
    }

    if (buildOnly) {
      console.log(`\n[build-only] 未上传`);
      return;
    }

    if (files === null) {
      if (!fs.existsSync(uploadDir) || !fs.statSync(uploadDir).isDirectory()) {
        console.error(`上传目录不存在: ${uploadDir}`);
        process.exitCode = 1;
        return;
      }
      files = listFiles(uploadDir);
      if (files.length === 0) {
        console.log(`目录 ${uploadDir} 下没有可上传的文件`);
        return;
      }
    }

    const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
    const multipartCount = files.filter((f) => f.size >= CONFIG.multipartThreshold).length;

    console.log(`上传目录: ${uploadDir}`);
    console.log(`服务端点: ${server}`);
    console.log(`目标桶:   ${bucket}`);
    console.log(`待上传:   ${files.length} 个文件, 共 ${formatBytes(totalBytes)}（${multipartCount} 个走分段并发上传）`);
    console.log(
      `用法提示: node upload-to-obs.js [目录] [--no-build] [--build-only] [--no-clean] [--dry-run]\n`
    );

    if (dryRun) {
      for (const file of files) {
        console.log(`${formatBytes(file.size).padStart(10)}  ${prefix}${file.key}`);
      }
      console.log(`\n[dry-run] 共 ${files.length} 个文件, ${formatBytes(totalBytes)}, 未实际上传`);
      return;
    }

    let ok = 0;
    let fail = 0;
    let uploadedBytes = 0;
    const startTime = Date.now();
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const key = prefix + file.key;
      const label = `[${i + 1}/${files.length}] ${file.key}`;
      try {
        await uploadOne(obsClient, bucket, key, file, createProgressPrinter(label));
        console.log(`[成功] ${label} -> obs://${bucket}/${key}`);
        ok++;
        uploadedBytes += file.size;
      } catch (err) {
        console.error(`\n[失败] ${label}: ${err.message}`);
        fail++;
      }
    }

    const elapsed = (Date.now() - startTime) / 1000;
    const avgSpeed = elapsed > 0 ? uploadedBytes / elapsed : 0;
    console.log(
      `\n上传完成：成功 ${ok} 个，失败 ${fail} 个，共 ${formatBytes(uploadedBytes)}，总耗时 ${formatDuration(elapsed)}，平均速度 ${formatBytes(avgSpeed)}/s`
    );
    if (fail > 0) process.exitCode = 1;
  } finally {
    if (obsClient) obsClient.close();
  }
}

const scriptStartTime = Date.now();

process.on('exit', () => {
  console.log(`\n[总计] 脚本总耗时: ${formatDuration((Date.now() - scriptStartTime) / 1000)}`);
});

main();
