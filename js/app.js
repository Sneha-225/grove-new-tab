import { store, isExtension } from './storage.js';
import { DEFAULT_SETTINGS, DEFAULT_TIMER, MODE_LABELS, dayKey, bumpLog, completeSession, durationMs } from './core.js';
import { SCENES, sceneById, drawScene } from './scenes.js';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

const state = {
  settings: { ...DEFAULT_SETTINGS },
  tasks: [],
  log: {},
  timer: { ...DEFAULT_TIMER },
  wallpaper: null,   // { day, scene, seed } — today's shuffle override
  photo: null,       // data URL of the user's own photo
};

const RING_C = 2 * Math.PI * 88;

/* =========================================================
   Load + persist
   ========================================================= */

async function load() {
  const d = await store.get(['settings', 'tasks', 'log', 'timer', 'wallpaper', 'photo']);
  state.settings = { ...DEFAULT_SETTINGS, ...(d.settings || {}) };
  state.tasks = Array.isArray(d.tasks) ? d.tasks : [];
  state.log = d.log || {};
  state.timer = { ...DEFAULT_TIMER, ...(d.timer || {}) };
  state.wallpaper = d.wallpaper || null;
  state.photo = d.photo || null;
  pruneTasks();
}

function saveSettings(patch) {
  state.settings = { ...state.settings, ...patch };
  return store.set({ settings: state.settings });
}

// Drop tasks completed on earlier days; unfinished ones carry over.
function pruneTasks() {
  const today = dayKey();
  const kept = state.tasks.filter((t) => !t.done || t.doneDay === today);
  if (kept.length !== state.tasks.length) {
    state.tasks = kept;
    store.set({ tasks: kept });
  }
}

store.onChange((changes) => {
  if (changes.settings) {
    const prev = state.settings;
    state.settings = { ...DEFAULT_SETTINGS, ...(changes.settings.newValue || {}) };
    if (prev.style !== state.settings.style || prev.scene !== state.settings.scene) renderWallpaper();
    renderGreeting();
    renderSearch();
    renderTimer();
  }
  if (changes.tasks) { state.tasks = changes.tasks.newValue || []; renderTasks(); renderGreeting(); }
  if (changes.log) { state.log = changes.log.newValue || {}; if (drawerOpen()) renderRhythm(); }
  if (changes.timer) { state.timer = { ...DEFAULT_TIMER, ...(changes.timer.newValue || {}) }; renderTimer(); }
  if (changes.wallpaper) { state.wallpaper = changes.wallpaper.newValue || null; renderWallpaper(); }
  if (changes.photo) { state.photo = changes.photo.newValue || null; renderWallpaper(); }
});

/* =========================================================
   Wallpaper
   ========================================================= */

function dayNumber(d = new Date()) {
  return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5);
}

function currentWallpaper() {
  if (state.wallpaper?.day === dayKey()) return state.wallpaper;
  const n = dayNumber();
  const s = state.settings.scene;
  const scene = s === 'auto' || !SCENES.some((x) => x.id === s) ? SCENES[n % SCENES.length].id : s;
  return { scene, seed: n * 7919 + 17 };
}

function setTheme(theme) {
  document.body.classList.toggle('theme-dark', theme === 'dark');
  document.body.classList.toggle('theme-light', theme === 'light');
}

function renderWallpaper() {
  const canvas = $('#wallpaper');
  const photo = $('#photo');
  const { style } = state.settings;
  $('#btn-shuffle').hidden = style === 'photo';

  if (style === 'photo' && state.photo) {
    photo.style.backgroundImage = `url("${state.photo}")`;
    photo.hidden = false;
    canvas.hidden = true;
    requestAnimationFrame(() => photo.classList.add('ready'));
    setTheme('dark');
    return;
  }

  photo.hidden = true;
  canvas.hidden = false;
  const wp = currentWallpaper();
  const sc = sceneById(wp.scene);
  const sketch = style === 'sketch';
  const box = canvas.getBoundingClientRect();
  drawScene(canvas, {
    scene: sc.id, style: sketch ? 'sketch' : 'painted', seed: wp.seed,
    width: box.width || innerWidth, height: box.height || innerHeight,
  });
  canvas.classList.add('ready');
  setTheme(sketch ? 'light' : 'dark');
  $('#btn-shuffle').title = `${sc.name} (${sketch ? 'sketched' : 'painted'}). Press W for a new one`;
}

function shuffleWallpaper() {
  const cur = currentWallpaper();
  const pool = SCENES.filter((s) => s.id !== cur.scene);
  const scene = pool[Math.floor(Math.random() * pool.length)].id;
  state.wallpaper = { day: dayKey(), scene, seed: Math.floor(Math.random() * 1e9) };
  store.set({ wallpaper: state.wallpaper });
  renderWallpaper();
}

let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(renderWallpaper, 150);
});

/* =========================================================
   Clock + greeting
   ========================================================= */

const clockFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
let lastMinute = -1;
let lastDay = dayKey();

function renderClock() {
  const now = new Date();
  if (now.getMinutes() === lastMinute) return;
  lastMinute = now.getMinutes();
  $('#clock').textContent = clockFmt.formatToParts(now)
    .filter((p) => p.type !== 'dayPeriod').map((p) => p.value).join('').trim();
  $('#date').textContent = dateFmt.format(now);

  // Midnight rollover: new wallpaper, fresh task view.
  const today = dayKey(now);
  if (today !== lastDay) {
    lastDay = today;
    pruneTasks();
    renderTasks();
    renderWallpaper();
  }
  renderGreeting();
}

function partOfDay(h) {
  if (h < 5) return 'Good night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 22) return 'Good evening';
  return 'Good night';
}

function renderGreeting() {
  const name = state.settings.name.trim();
  const hello = partOfDay(new Date().getHours());
  $('#greeting').textContent = name ? `${hello}, ${name}.` : `${hello}.`;

  const { open, total } = taskCounts();
  // A different, gentle line each day, but steady while the day lasts.
  const pick = (lines) => lines[dayNumber() % lines.length];
  let line;
  if (total === 0) {
    line = pick([
      "What's one thing that would make today feel good?",
      'A fresh page. What comes first?',
      'Start small. One thing is enough.',
      'No plans yet, and that’s okay.',
    ]);
  } else if (open === 0) {
    line = pick([
      'All done. Go get some fresh air.',
      'Everything’s ticked off. Well done, really.',
      'List cleared. The rest of the day is yours.',
    ]);
  } else if (open === 1) {
    line = 'Just one thing left. You’ve got this.';
  } else {
    line = `${open} things on your list today. One at a time.`;
  }
  $('#subline').textContent = line;
}

/* =========================================================
   Search (uses the user's default search engine via chrome.search)
   ========================================================= */

function renderSearch() {
  $('#search-form').hidden = !state.settings.showSearch;
}

$('#search-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('#search-input').value.trim();
  if (!text) return;
  if (isExtension && chrome.search?.query) {
    chrome.search.query({ text, disposition: 'CURRENT_TAB' });
  } else {
    location.href = `https://www.google.com/search?q=${encodeURIComponent(text)}`;
  }
});

/* =========================================================
   Tasks
   ========================================================= */

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

function visibleTasks() {
  const today = dayKey();
  return state.tasks.filter((t) => !t.done || t.doneDay === today);
}

function taskCounts() {
  const list = visibleTasks();
  const done = list.filter((t) => t.done).length;
  return { total: list.length, done, open: list.length - done };
}

function saveTasks() {
  return store.set({ tasks: state.tasks });
}

function addTask(text) {
  state.tasks.push({ id: uid(), text, done: false, created: dayKey() });
  saveTasks();
  renderTasks();
  renderGreeting();
}

function toggleTask(id) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  const today = dayKey();
  if (!t.done) {
    t.done = true;
    t.doneDay = today;
    bumpLog(state.log, { tasks: 1 });
  } else {
    if (t.doneDay === today) bumpLog(state.log, { tasks: -1 });
    t.done = false;
    delete t.doneDay;
  }
  store.set({ tasks: state.tasks, log: state.log });
  renderTasks();
  renderGreeting();
}

function deleteTask(id) {
  state.tasks = state.tasks.filter((x) => x.id !== id);
  saveTasks();
  renderTasks();
  renderGreeting();
}

const ICON_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

function renderTasks() {
  const list = $('#task-list');
  const today = dayKey();
  const items = visibleTasks().sort((a, b) => Number(a.done) - Number(b.done));
  list.replaceChildren(...items.map((t) => {
    const li = document.createElement('li');
    li.className = `task${t.done ? ' done' : ''}`;
    li.dataset.id = t.id;

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'check';
    cb.checked = t.done;
    cb.setAttribute('aria-label', `Mark "${t.text}" as ${t.done ? 'not done' : 'done'}`);

    const span = document.createElement('span');
    span.className = 'text';
    span.textContent = t.text;

    li.append(cb, span);
    if (!t.done && t.created && t.created < today) {
      const tag = document.createElement('span');
      tag.className = 'tag';
      tag.textContent = 'carried over';
      li.append(tag);
    }

    const del = document.createElement('button');
    del.className = 'del';
    del.innerHTML = ICON_X;
    del.setAttribute('aria-label', `Delete "${t.text}"`);
    li.append(del);
    return li;
  }));

  const { total, done } = taskCounts();
  $('#task-empty').hidden = total > 0;
  $('#task-count').textContent = total ? `${done} of ${total} done` : '';
  $('#task-progress').style.width = total ? `${(done / total) * 100}%` : '0';
}

$('#task-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const input = $('#task-input');
  const text = input.value.trim();
  if (!text) return;
  addTask(text);
  input.value = '';
});

$('#task-list').addEventListener('click', (e) => {
  const li = e.target.closest('.task');
  if (!li) return;
  if (e.target.closest('.del')) deleteTask(li.dataset.id);
  else if (e.target.closest('.check')) toggleTask(li.dataset.id);
});

/* =========================================================
   Pomodoro
   ========================================================= */

let completing = false;
let chimedFor = 0;

function timerRemaining() {
  const t = state.timer;
  if (t.state === 'running') return Math.max(0, t.endAt - Date.now());
  if (t.state === 'paused') return t.remaining ?? durationMs(state.settings, t.mode);
  return durationMs(state.settings, t.mode);
}

function fmt(ms) {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function setTimer(t) {
  state.timer = t;
  store.set({ timer: t });
  renderTimer();
}

function renderTimer() {
  const t = state.timer;
  const total = durationMs(state.settings, t.mode);
  const rem = timerRemaining();
  const every = Math.max(2, Number(state.settings.longEvery) || 4);

  $('#timer-card').dataset.mode = t.mode;
  $$('.modes button').forEach((b) => {
    const on = b.dataset.mode === t.mode;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', String(on));
  });
  $('#timer-time').textContent = fmt(rem);
  $('#ring-fg').style.strokeDashoffset = String(RING_C * (1 - rem / total));
  $('#timer-main').textContent = t.state === 'running' ? 'Pause' : t.state === 'paused' ? 'Resume' : 'Start';
  $('#timer-cycle').textContent = t.mode === 'work'
    ? `round ${((t.cycle || 0) % every) + 1} of ${every}`
    : 'stand up, stretch, sip some water';

  document.title = t.state === 'running' ? `${fmt(rem)} · ${MODE_LABELS[t.mode]}` : 'New Tab';

  if (t.state === 'running' && rem <= 0 && !completing) finishSession();
}

async function finishSession() {
  completing = true;
  const endAt = state.timer.endAt;
  if (state.settings.sound && chimedFor !== endAt && document.visibilityState === 'visible') {
    chimedFor = endAt;
    chime();
  }
  try {
    if (isExtension) await chrome.runtime.sendMessage({ type: 'grove:complete' });
    else await completeSession(store);
  } catch (err) {
    console.warn('Grove: could not complete session', err);
  } finally {
    setTimeout(() => { completing = false; }, 1500);
  }
}

function chime() {
  try {
    const ac = new AudioContext();
    [523.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      const t0 = ac.currentTime + i * 0.18;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(0.18, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + 1.5);
    });
    setTimeout(() => ac.close(), 2500);
  } catch { /* audio not available */ }
}

function toggleTimer() {
  const t = state.timer;
  const now = Date.now();
  if (t.state === 'running') setTimer({ ...t, state: 'paused', remaining: Math.max(0, t.endAt - now) });
  else if (t.state === 'paused') setTimer({ ...t, state: 'running', endAt: now + (t.remaining ?? 0), remaining: null });
  else setTimer({ ...t, state: 'running', endAt: now + durationMs(state.settings, t.mode), remaining: null });
}

$('#timer-main').addEventListener('click', toggleTimer);
$('#timer-reset').addEventListener('click', () => setTimer({ ...state.timer, state: 'idle', endAt: 0, remaining: null }));
$('#timer-skip').addEventListener('click', () => {
  const t = state.timer;
  setTimer({ ...t, mode: t.mode === 'work' ? 'short' : 'work', state: 'idle', endAt: 0, remaining: null });
});
$$('.modes button').forEach((b) => b.addEventListener('click', () => {
  setTimer({ ...state.timer, mode: b.dataset.mode, state: 'idle', endAt: 0, remaining: null });
}));

/* =========================================================
   Rhythm drawer (productivity pattern)
   ========================================================= */

const score = (e) => (e ? (e.tasks || 0) + (e.pomos || 0) : 0);
const level = (s) => (s <= 0 ? 0 : s <= 2 ? 1 : s <= 4 ? 2 : s <= 7 ? 3 : 4);
const relLevel = (v, max) => (v <= 0 || max <= 0 ? 0 : Math.max(1, Math.ceil((v / max) * 4)));
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const shortDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const monthFmt = new Intl.DateTimeFormat(undefined, { month: 'short' });

function drawerOpen() { return $('#drawer').classList.contains('open'); }

function openDrawer() {
  renderRhythm();
  $('#drawer').classList.add('open');
  $('#drawer').setAttribute('aria-hidden', 'false');
  $('#backdrop').classList.add('show');
  $('#drawer-close').focus();
}

function closeDrawer() {
  $('#drawer').classList.remove('open');
  $('#drawer').setAttribute('aria-hidden', 'true');
  $('#backdrop').classList.remove('show');
  hideTip();
}

function streaks(log) {
  const d = new Date();
  if (!score(log[dayKey(d)])) d.setDate(d.getDate() - 1);
  let current = 0;
  while (score(log[dayKey(d)]) > 0) { current++; d.setDate(d.getDate() - 1); }

  const keys = Object.keys(log).filter((k) => score(log[k]) > 0).sort();
  let best = 0, run = 0, prev = null;
  for (const k of keys) {
    const t = new Date(`${k}T12:00:00`).getTime();
    run = prev !== null && Math.round((t - prev) / 864e5) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = t;
  }
  return { current, best: Math.max(best, current) };
}

function fmtHour(h) {
  const d = new Date(2000, 0, 1, h);
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).format(d);
}

function renderRhythm() {
  const log = state.log;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayKey = dayKey(today);
  const WEEKS = 26;
  const dow = (today.getDay() + 6) % 7; // Monday = 0
  const start = new Date(today);
  start.setDate(today.getDate() - dow - (WEEKS - 1) * 7);

  // Heatmap + month labels
  const cells = [];
  const months = [];
  const hours = new Array(24).fill(0);
  const wdSum = new Array(7).fill(0);
  const wdCount = new Array(7).fill(0);
  let prevMonth = -1;

  for (let w = 0; w < WEEKS; w++) {
    const colStart = new Date(start); colStart.setDate(start.getDate() + w * 7);
    const m = colStart.getMonth();
    const label = document.createElement('span');
    if (m !== prevMonth && (w < WEEKS - 2)) label.textContent = monthFmt.format(colStart);
    prevMonth = m;
    months.push(label);

    for (let d = 0; d < 7; d++) {
      const day = new Date(start); day.setDate(start.getDate() + w * 7 + d);
      const k = dayKey(day);
      const e = log[k];
      const s = score(e);
      const cell = document.createElement('i');
      cell.className = `cell l${level(s)}`;
      if (day > today) cell.classList.add('future');
      else {
        wdSum[d] += s; wdCount[d]++;
        if (e?.hours) for (const [h, n] of Object.entries(e.hours)) hours[+h] += n;
        cell.dataset.tip = `${shortDate.format(day)} — ${s ? `${plural(e.tasks || 0, 'task')} · ${plural(e.pomos || 0, 'focus session')}` : 'No activity'}`;
      }
      if (k === todayKey) cell.classList.add('today');
      cells.push(cell);
    }
  }
  $('#heatmap').replaceChildren(...cells);
  $('#months').replaceChildren(...months);

  // Stats
  const t = log[todayKey] || {};
  const { current, best } = streaks(log);
  let weekMin = 0, weekTasks = 0;
  for (let i = 0; i <= dow; i++) {
    const d = new Date(today); d.setDate(today.getDate() - i);
    const e = log[dayKey(d)];
    if (e) { weekMin += e.minutes || 0; weekTasks += e.tasks || 0; }
  }
  let allPomos = 0, allTasks = 0;
  for (const e of Object.values(log)) { allPomos += e.pomos || 0; allTasks += e.tasks || 0; }
  const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)}<small>h</small> ${min % 60}<small>m</small>` : `${min}<small>m</small>`);

  $('#stats').innerHTML = `
    <div class="stat"><div class="k">Today</div><div class="v">${hm(t.minutes || 0)}</div><div class="s">${plural(t.tasks || 0, 'task')} done</div></div>
    <div class="stat"><div class="k">Streak</div><div class="v">${current}<small>${current === 1 ? 'day' : 'days'}</small></div><div class="s">Best: ${plural(best, 'day')}</div></div>
    <div class="stat"><div class="k">This week</div><div class="v">${hm(weekMin)}</div><div class="s">${plural(weekTasks, 'task')} done</div></div>
    <div class="stat"><div class="k">All time</div><div class="v">${allPomos}<small>sessions</small></div><div class="s">${plural(allTasks, 'task')} done</div></div>`;

  // Hour-of-day pattern
  const maxH = Math.max(...hours);
  $('#hours').replaceChildren(...hours.map((n, h) => {
    const c = document.createElement('i');
    c.className = `cell l${relLevel(n, maxH)}`;
    c.dataset.tip = `${fmtHour(h)} — ${plural(n, 'focus session')}`;
    return c;
  }));
  if (maxH > 0) {
    const peak = hours.indexOf(maxH);
    $('#insight-hour').textContent = `You focus best around ${fmtHour(peak)}–${fmtHour((peak + 1) % 24)}. Protect that time for your hardest work.`;
  } else {
    $('#insight-hour').textContent = 'Finish a focus session and we’ll show when you’re sharpest.';
  }

  // Day-of-week pattern
  const avgs = wdSum.map((s, i) => (wdCount[i] ? s / wdCount[i] : 0));
  const maxA = Math.max(...avgs);
  const minA = Math.min(...avgs);
  // Spread the week across the full gradient so differences between days are visible.
  const weekLevel = (a) => (a <= 0 ? 0 : maxA === minA ? 3 : 1 + Math.round(((a - minA) / (maxA - minA)) * 3));
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  $('#weekdays').replaceChildren(...avgs.map((a, i) => {
    const wrap = document.createElement('div');
    wrap.className = 'weekday';
    const c = document.createElement('i');
    c.className = `cell l${weekLevel(a)}`;
    c.dataset.tip = `${names[i]}s — ${a.toFixed(1)} avg per day`;
    wrap.append(c, names[i].slice(0, 3));
    return wrap;
  }));
  $('#insight-day').textContent = maxA > 0
    ? `${names[avgs.indexOf(maxA)]}s are your most productive day.`
    : 'Your weekly pattern will appear as you check things off.';
}

// Tooltip for any [data-tip] square
const tip = $('#tooltip');
function hideTip() { tip.hidden = true; }
document.addEventListener('mouseover', (e) => {
  const el = e.target.closest('[data-tip]');
  if (!el) return hideTip();
  tip.textContent = el.dataset.tip;
  tip.hidden = false;
  const r = el.getBoundingClientRect();
  const tw = tip.offsetWidth;
  tip.style.left = `${Math.min(innerWidth - tw - 8, Math.max(8, r.left + r.width / 2 - tw / 2))}px`;
  tip.style.top = `${r.top - tip.offsetHeight - 8}px`;
});

$('#btn-rhythm').addEventListener('click', openDrawer);
$('#rhythm-tab').addEventListener('click', openDrawer);
$('#drawer-close').addEventListener('click', closeDrawer);
$('#backdrop').addEventListener('click', closeDrawer);

/* =========================================================
   Settings
   ========================================================= */

function openSettings() {
  const s = state.settings;
  $('#set-name').value = s.name;
  $('#set-work').value = s.work;
  $('#set-short').value = s.short;
  $('#set-long').value = s.long;
  $('#set-every').value = s.longEvery;
  $('#set-autostart').checked = s.autoStartBreaks;
  $('#set-sound').checked = s.sound;
  $('#set-search').checked = s.showSearch;
  renderSettingsStyle();
  renderSceneGrid();
  $('#settings-modal').hidden = false;
  $('#set-name').focus();
}

function closeSettings() { $('#settings-modal').hidden = true; }

function renderSettingsStyle() {
  const style = state.settings.style;
  $$('#set-style button').forEach((b) => b.classList.toggle('active', b.dataset.value === style));
  $('#scene-field').hidden = style === 'photo';
  $('#photo-field').hidden = style !== 'photo';
}

function renderSceneGrid() {
  const grid = $('#scene-grid');
  const style = state.settings.style === 'sketch' ? 'sketch' : 'painted';
  const tiles = [];

  const auto = document.createElement('button');
  auto.className = 'scene-tile';
  auto.dataset.scene = 'auto';
  auto.innerHTML = '<div class="auto-thumb">↻</div><span>Auto · changes daily</span>';
  tiles.push(auto);

  for (const sc of SCENES) {
    const b = document.createElement('button');
    b.className = 'scene-tile';
    b.dataset.scene = sc.id;
    const c = document.createElement('canvas');
    const label = document.createElement('span');
    label.textContent = sc.name;
    b.append(c, label);
    tiles.push(b);
    requestAnimationFrame(() => drawScene(c, { scene: sc.id, style, seed: 42, width: 224, height: 140 }));
  }
  grid.replaceChildren(...tiles);
  tiles.forEach((t) => t.classList.toggle('active', t.dataset.scene === state.settings.scene));
}

$('#btn-settings').addEventListener('click', openSettings);
$('#settings-modal').addEventListener('click', (e) => {
  if (e.target.id === 'settings-modal' || e.target.closest('[data-close]')) closeSettings();
});

$('#set-name').addEventListener('input', (e) => saveSettings({ name: e.target.value.trim() }));

$('#set-style').addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  const style = b.dataset.value;
  saveSettings({ style });
  renderSettingsStyle();
  if (style === 'photo' && !state.photo) $('#set-photo').click();
  else renderSceneGrid();
  renderWallpaper();
});

$('#scene-grid').addEventListener('click', (e) => {
  const b = e.target.closest('.scene-tile');
  if (!b) return;
  // Picking a scene clears today's shuffle so the choice shows immediately.
  state.wallpaper = null;
  store.set({ wallpaper: null });
  saveSettings({ scene: b.dataset.scene });
  $$('.scene-tile').forEach((t) => t.classList.toggle('active', t === b));
  renderWallpaper();
});

$('#set-photo').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    state.photo = await shrinkImage(file, 2560);
    await store.set({ photo: state.photo });
    await saveSettings({ style: 'photo' });
    renderSettingsStyle();
    renderWallpaper();
  } catch (err) {
    alert('Sorry, that image could not be loaded. Try a JPG or PNG.');
    console.warn(err);
  }
  e.target.value = '';
});

// Downscale big photos so they fit comfortably in extension storage.
function shrinkImage(file, maxW) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, maxW / img.width);
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('bad image')); };
    img.src = url;
  });
}

const clampNum = (v, lo, hi, fallback) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= lo ? Math.min(hi, n) : fallback;
};
[['#set-work', 'work', 1, 180], ['#set-short', 'short', 1, 60], ['#set-long', 'long', 1, 90], ['#set-every', 'longEvery', 2, 12]]
  .forEach(([sel, key, lo, hi]) => $(sel).addEventListener('change', (e) => {
    const v = clampNum(e.target.value, lo, hi, state.settings[key]);
    e.target.value = v;
    saveSettings({ [key]: v });
    renderTimer();
  }));
$('#set-autostart').addEventListener('change', (e) => saveSettings({ autoStartBreaks: e.target.checked }));
$('#set-sound').addEventListener('change', (e) => saveSettings({ sound: e.target.checked }));
$('#set-search').addEventListener('change', (e) => { saveSettings({ showSearch: e.target.checked }); renderSearch(); });

$('#btn-shuffle').addEventListener('click', shuffleWallpaper);

/* =========================================================
   Welcome (first run)
   ========================================================= */

function openWelcome() {
  const modal = $('#welcome-modal');
  const wp = currentWallpaper();
  let chosen = state.settings.style === 'sketch' ? 'sketch' : 'painted';
  $$('#welcome-style button').forEach((b) => {
    drawScene($('canvas', b), { scene: wp.scene, style: b.dataset.value, seed: wp.seed, width: 200, height: 125 });
    b.classList.toggle('active', b.dataset.value === chosen);
    b.addEventListener('click', () => {
      chosen = b.dataset.value;
      $$('#welcome-style button').forEach((x) => x.classList.toggle('active', x === b));
      saveSettings({ style: chosen });
      renderWallpaper();
    });
  });
  $('#welcome-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = $('#welcome-name').value.trim();
    if (!name) return;
    saveSettings({ name, style: chosen });
    modal.hidden = true;
    renderGreeting();
    $('#task-input').focus();
  });
  modal.hidden = false;
  $('#welcome-name').focus();
}

/* =========================================================
   Keyboard shortcuts
   ========================================================= */

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (!$('#settings-modal').hidden) closeSettings();
    else if (drawerOpen()) closeDrawer();
    return;
  }
  const typing = e.target.closest?.('input, textarea, select, button, [contenteditable]');
  const modalOpen = !$('#settings-modal').hidden || !$('#welcome-modal').hidden;
  if (typing || modalOpen || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === '/' || e.key === 'n') { e.preventDefault(); $('#task-input').focus(); }
  else if (e.key === ' ') { e.preventDefault(); toggleTimer(); }
  else if (e.key === 'w' && state.settings.style !== 'photo') shuffleWallpaper();
  else if (e.key === 'r') (drawerOpen() ? closeDrawer : openDrawer)();
});

/* =========================================================
   Boot
   ========================================================= */

async function init() {
  $('#ring-fg').style.strokeDasharray = String(RING_C);
  await load();
  renderWallpaper();
  renderClock();
  renderGreeting();
  renderSearch();
  renderTasks();
  renderTimer();
  if (!state.settings.name) openWelcome();
  else if (location.hash === '#rhythm') openDrawer();

  setInterval(() => {
    renderClock();
    if (state.timer.state === 'running') renderTimer();
  }, 250);
}

init();
