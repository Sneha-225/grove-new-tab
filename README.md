# Grove — a calm new tab 🌿

Grove replaces Chrome's new tab page with a calm workspace where your whole day is in one place:

- **Nature wallpapers**: six scenes (Alpine Dawn, Misty Pines, Still Lake, Northern Lights, Desert Hush, Rolling Meadow), drawn in code in two styles:
  - **Painted**: soft, colorful landscapes
  - **Sketched**: pencil on paper with a light watercolor wash
  - **My photo**: use your own picture
  The scene changes every day, or you can pick a favorite. Press `W` to shuffle.
- **A personal greeting**: "Good morning, Sneha", plus the time and date.
- **Today's list**: add, check off and delete tasks. Anything you don't finish carries over to the next day.
- **Pomodoro timer**: focus, short break and long break. It keeps running when the tab is closed and sends a notification when a session ends.
- **Your rhythm** (the slide-out panel): your productivity pattern shown as gradient squares.
  - A 26-week activity heatmap
  - Which hours of the day you focus best
  - Which day of the week you get the most done
  - Your streak, today, this week and all-time totals
- **Search**: uses your default search engine.

Everything is stored locally on your device. Nothing is sent anywhere.

## Install (developer mode)

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose this folder.
5. Open a new tab.

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `/` or `N` | Add a task |
| `Space` | Start or pause the timer |
| `W` | New wallpaper |
| `R` | Open or close Your rhythm |
| `Esc` | Close panels |

## Project structure

```
manifest.json      Chrome extension config (Manifest V3)
newtab.html        The new tab page
css/styles.css     All styling (light and dark themes)
js/app.js          UI: greeting, tasks, timer, rhythm panel, settings
js/scenes.js       Procedural nature wallpapers (painted and sketched)
js/core.js         Shared logic: timer completion and activity log
js/storage.js      chrome.storage wrapper (falls back to localStorage for previews)
background.js      Service worker: timer alarms and notifications
icons/             Extension icons
```

## Previewing without installing

Because the page uses ES modules, serve it over HTTP instead of opening the file directly:

```sh
python3 -m http.server 8000
# then open http://localhost:8000/newtab.html
```

In preview mode, data is saved to `localStorage`.

## Permissions

| Permission | Why |
| --- | --- |
| `storage` | Save your tasks, settings and activity on your device |
| `alarms` | End Pomodoro sessions on time even when the tab is closed |
| `notifications` | Tell you when a session ends |
| `search` | Run searches with your default search engine |

## License

MIT. The bundled Caveat handwriting font is © The Caveat Project Authors, used under the SIL Open Font License (see `fonts/OFL-Caveat.txt`).
