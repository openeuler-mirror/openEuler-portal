import { ref, onMounted, onBeforeUnmount, type Ref } from 'vue';

const values = new Map<string, Ref<string>>();
const subscribers = new Map<string, number>();
let timer: ReturnType<typeof setTimeout> | undefined;
let installed = false;

const syncAll = () => {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  values.forEach((value, key) => {
    value.value = params.get(key) || '';
  });
};

const scheduleSync = () => {
  clearTimeout(timer);
  timer = setTimeout(syncAll, 0);
};

const install = () => {
  if (installed || typeof window === 'undefined') return;
  document.addEventListener('click', scheduleSync);
  window.addEventListener('popstate', syncAll);
  installed = true;
};

const uninstall = () => {
  if (!installed) return;
  document.removeEventListener('click', scheduleSync);
  window.removeEventListener('popstate', syncAll);
  clearTimeout(timer);
  installed = false;
};

/**
 * 读取 URL 查询参数，并响应仅查询参数变化的站点内跳转。
 * 所有调用共享同一组全局监听，避免每个参数都注册 click/popstate。
 */
export const useQueryParam = (key: string) => {
  let value = values.get(key);
  if (!value) {
    value = ref('');
    values.set(key, value);
  }

  onMounted(() => {
    subscribers.set(key, (subscribers.get(key) ?? 0) + 1);
    install();
    syncAll();
  });

  onBeforeUnmount(() => {
    const count = Math.max((subscribers.get(key) ?? 1) - 1, 0);
    if (count) subscribers.set(key, count);
    else subscribers.delete(key);
    if (!subscribers.size) uninstall();
  });

  return { value, sync: syncAll };
};
