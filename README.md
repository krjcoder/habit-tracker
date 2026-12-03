# Habit Journal
Vanilla HTML/CSS/JS habit and mood tracker. Data lives in your browser's LocalStorage.

## Run
Open `index.html` in a browser (internet needed once per load for the Chart.js CDN). Optional: `python3 -m http.server` in this folder, then visit http://localhost:8000.

## Files
- `index.html` – page structure and the 5 views
- `style.css` – light/dark themes, responsive layout
- `script.js` – state, storage, rendering, charts, CSV export

## Notes
- Streak = consecutive days (ending today, or yesterday) with at least one habit completed.
- Percentages count only days up to today and your current habits.
- Mood scores for charts: Sad 1, Stressed 2, Tired 3, Normal 4, Happy 5, Excited 6.
