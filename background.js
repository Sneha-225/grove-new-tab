// Service worker: keeps the Pomodoro timer honest even when no new tab is open.
// The page writes the timer to storage; we mirror it with a chrome.alarm and
// finish the session (log + notification) when the alarm fires.

import { completeSession, MODE_LABELS } from './js/core.js';

const ALARM = 'grove-timer';
const store = {
  get: (k) => chrome.storage.local.get(k),
  set: (o) => chrome.storage.local.set(o),
};

// Serialize completions so the alarm and an open tab can't both finish one session.
let chain = Promise.resolve();
function finish() {
  chain = chain
    .then(async () => {
      const result = await completeSession(store);
      if (result) notify(result);
      return result;
    })
    .catch((err) => console.error('Grove: could not finish session', err));
  return chain;
}

function notify({ finished, next, autoStart }) {
  const nextLabel = MODE_LABELS[next].toLowerCase();
  const title = finished === 'work' ? 'Focus session complete' : 'Break is over';
  const message = finished === 'work'
    ? (autoStart ? `Nice work. Your ${nextLabel} has started.` : `Nice work. Time for a ${nextLabel}.`)
    : 'Ready for the next focus session?';
  chrome.notifications.create(`grove-${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title,
    message,
    priority: 2,
  });
}

async function syncAlarm(timer) {
  await chrome.alarms.clear(ALARM);
  if (timer?.state === 'running' && timer.endAt) {
    chrome.alarms.create(ALARM, { when: Math.max(Date.now() + 500, timer.endAt) });
  }
}

async function catchUp() {
  const { timer } = await store.get('timer');
  if (timer?.state === 'running' && timer.endAt <= Date.now()) await finish();
  else await syncAlarm(timer);
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === ALARM) finish();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.timer) syncAlarm(changes.timer.newValue);
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'grove:complete') {
    finish().then((r) => sendResponse({ ok: true, result: r ?? null }));
    return true; // keep the channel open for the async response
  }
  return false;
});

chrome.notifications.onClicked.addListener((id) => {
  if (id.startsWith('grove-')) {
    chrome.tabs.create({});
    chrome.notifications.clear(id);
  }
});

chrome.runtime.onStartup.addListener(catchUp);
chrome.runtime.onInstalled.addListener(catchUp);
