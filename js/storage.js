// Thin wrapper over chrome.storage.local, with a localStorage fallback so the
// page can also be previewed in a normal browser tab during development.

const hasChrome = typeof chrome !== 'undefined' && !!chrome.storage?.local;

export const isExtension = hasChrome;

function chromeStore() {
  return {
    get: (keys) => chrome.storage.local.get(keys),
    set: (obj) => chrome.storage.local.set(obj),
    onChange(cb) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area === 'local') cb(changes);
      });
    },
  };
}

function localStore() {
  const PREFIX = 'grove:';
  const listeners = new Set();
  const read = (k) => {
    try { const v = localStorage.getItem(PREFIX + k); return v === null ? undefined : JSON.parse(v); }
    catch { return undefined; }
  };
  window.addEventListener('storage', (e) => {
    if (!e.key?.startsWith(PREFIX)) return;
    const key = e.key.slice(PREFIX.length);
    const changes = { [key]: { newValue: e.newValue ? JSON.parse(e.newValue) : undefined } };
    listeners.forEach((cb) => cb(changes));
  });
  return {
    async get(keys) {
      const out = {};
      for (const k of [].concat(keys)) { const v = read(k); if (v !== undefined) out[k] = v; }
      return out;
    },
    async set(obj) {
      const changes = {};
      for (const [k, v] of Object.entries(obj)) {
        localStorage.setItem(PREFIX + k, JSON.stringify(v));
        changes[k] = { newValue: v };
      }
      listeners.forEach((cb) => cb(changes));
    },
    onChange(cb) { listeners.add(cb); },
  };
}

export const store = hasChrome ? chromeStore() : localStore();
