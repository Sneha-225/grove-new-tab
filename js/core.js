// Shared logic used by both the new-tab page and the background service worker.

export const DEFAULT_SETTINGS = {
  name: '',
  style: 'painted',        // 'painted' | 'sketch' | 'photo'
  scene: 'auto',           // 'auto' or a scene id from scenes.js
  work: 25,
  short: 5,
  long: 15,
  longEvery: 4,
  autoStartBreaks: false,
  sound: true,
  showSearch: true,
};

export const DEFAULT_TIMER = {
  mode: 'work',            // 'work' | 'short' | 'long'
  state: 'idle',           // 'idle' | 'running' | 'paused'
  endAt: 0,
  remaining: null,
  cycle: 0,                // completed focus sessions in the current set
};

export const MODE_LABELS = { work: 'Focus', short: 'Short break', long: 'Long break' };

export function dayKey(d = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function durationMs(settings, mode) {
  const mins = Number(settings?.[mode]) || DEFAULT_SETTINGS[mode];
  return mins * 60_000;
}

export function emptyDay() {
  return { tasks: 0, pomos: 0, minutes: 0, hours: {} };
}

// Mutates and returns `log`. Records activity on the given date.
export function bumpLog(log, { tasks = 0, pomos = 0, minutes = 0, hour = null }, date = new Date()) {
  const key = dayKey(date);
  const entry = { ...emptyDay(), ...(log[key] || {}) };
  entry.hours = { ...(entry.hours || {}) };
  entry.tasks = Math.max(0, entry.tasks + tasks);
  entry.pomos += pomos;
  entry.minutes += minutes;
  if (hour !== null && pomos) entry.hours[hour] = (entry.hours[hour] || 0) + pomos;
  log[key] = entry;
  return log;
}

// Finishes the running session if its time is up. Safe to call more than once:
// it does nothing unless a session is running and has actually ended.
export async function completeSession(store, now = Date.now()) {
  const data = await store.get(['timer', 'settings', 'log']);
  const timer = { ...DEFAULT_TIMER, ...(data.timer || {}) };
  const settings = { ...DEFAULT_SETTINGS, ...(data.settings || {}) };
  const log = data.log || {};

  if (timer.state !== 'running' || timer.endAt > now + 1000) return null;

  const finished = timer.mode;
  let cycle = timer.cycle || 0;
  const patch = {};

  if (finished === 'work') {
    cycle += 1;
    const ended = new Date(timer.endAt);
    bumpLog(log, { pomos: 1, minutes: settings.work, hour: ended.getHours() }, ended);
    patch.log = log;
  }

  const every = Math.max(2, Number(settings.longEvery) || 4);
  const next = finished === 'work' ? (cycle % every === 0 ? 'long' : 'short') : 'work';
  if (finished === 'long') cycle = 0;

  const autoStart = finished === 'work' && settings.autoStartBreaks;
  patch.timer = autoStart
    ? { mode: next, state: 'running', endAt: now + durationMs(settings, next), remaining: null, cycle }
    : { mode: next, state: 'idle', endAt: 0, remaining: null, cycle };

  await store.set(patch);
  return { finished, next, autoStart, timer: patch.timer };
}
