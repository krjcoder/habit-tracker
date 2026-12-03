# Habit Journal

A habit, mood and time tracker built with vanilla HTML, CSS and JavaScript. Data lives in your browser's LocalStorage; nothing is sent anywhere.

**Live site:** https://krjcoder.github.io/habit-tracker/

## Features
- **Dashboard:** greeting, date, daily quote, today's progress, streak and monthly progress.
- **Habit Tracker:** add, edit and delete habits (category, icon and colour). Reorder them with the arrow buttons or by dragging the grip handle on desktop. The monthly grid handles 28 to 31 day months, with daily and monthly percentages.
- **Mood Tracker:** six moods with a note and a date picker, plus edit, delete and history.
- **Timer:** a stopwatch or countdown linked to a habit. Saved sessions appear in a 24-hour doughnut chart, with the rest of the day shown as Untracked. Saving a session can also tick the habit as done for today.
- **Analytics:** daily, weekly, 6-month, mood and per-habit charts, plus the most and least consistent habits, total completed tasks, streak and best week.
- **Settings:** dark/light mode, CSV export and reset (with confirmation).
- **Installable:** works as an app on phone and desktop, and opens offline after the first visit.

## Install as an app
- **Android or desktop (Chrome/Edge):** open the live site and choose **Install app** from the menu or the address bar.
- **iPhone (Safari):** tap Share, then **Add to Home Screen**.

## Run locally
Open `index.html` in Chrome, Edge or Firefox. Chart.js loads from a CDN, so you need internet access the first time.
- If you see "Forbidden. File does not reside within a trusted folder", move the folder to Documents, Desktop or Downloads and open it from there.
- Or run `python3 -m http.server` in this folder and visit http://localhost:8000. Installing as an app only works from a server or the live site.

## Deploy on GitHub Pages
1. Create a public repository and upload all the files, with `index.html` at the top level.
2. Go to **Settings → Pages**, choose branch `main` and `/ (root)`, then save.
3. Your site appears at `https://YOUR-USERNAME.github.io/<repo-name>/` after a minute or two.

## Project structure
```
habit-tracker/
├── index.html      page structure and views
├── style.css       light/dark themes, responsive layout
├── script.js       state, storage, rendering, charts, timer, CSV export
├── manifest.json   app name, colours and icons
├── sw.js           offline cache (service worker)
├── assets/icons/   app icons
└── README.md
```

## Notes
- Streak: consecutive days (ending today, or yesterday) with at least one habit completed.
- Percentages count only days up to today and your current habits.
- Mood scores for charts: Sad 1, Stressed 2, Tired 3, Normal 4, Happy 5, Excited 6.
- Data is stored per browser and device, so a phone and a laptop won't share habits.
- Timer sessions are stored per day and are not included in the CSV export yet.
- After updating the code, change `CACHE = 'habit-journal-v1'` in `sw.js` to `v2` so installed copies refresh.
