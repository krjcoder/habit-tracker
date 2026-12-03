/* Habit Journal – all data is stored in localStorage under KEY */
const KEY = 'habitJournalV1';
const $ = s => document.querySelector(s);
const MOODS = { Happy: { v: 5, e: '😊' }, Normal: { v: 4, e: '😐' }, Sad: { v: 1, e: '😢' }, Stressed: { v: 2, e: '😣' }, Tired: { v: 3, e: '😴' }, Excited: { v: 6, e: '🤩' } };
const MOOD_LABELS = { 1: 'Sad', 2: 'Stressed', 3: 'Tired', 4: 'Normal', 5: 'Happy', 6: 'Excited' };
const DEFAULT_HABITS = [
  ['Wake up before 6 AM', 'Health', '⏰'], ['Exercise / Meditation', 'Health', '🧘'], ['Study for 5 hours', 'Study', '📚'],
  ['Avoid junk food', 'Health', '🥗'], ['Learn a new skill', 'Skills', '🎯'], ['Read books', 'Mindset', '📖'],
  ['Drink 2–3 litres of water', 'Health', '💧'], ['Practice coding', 'Skills', '💻'], ['Read current affairs', 'Study', '📰'], ['Sleep before 11 PM', 'Health', '🌙']];
const COLORS = ['#9bd3a6', '#9cc5ea', '#f3d96b', '#f0a9a9', '#c5b3e6'];
const QUOTES = ['Small steps every day add up.', 'Discipline is choosing what you want most over what you want now.', 'You don\'t have to be perfect, just consistent.', 'Reality is negotiable. Your effort is not.', 'Become the person your future self thanks.'];

let state = loadState();
let current = 'dashboard';
let cursor = new Date(); cursor.setDate(1);          // month shown in the grid
let editingId = null, selectedMood = null;
let charts = {};

/* ---------- storage ---------- */
function freshState() {
  return {
    theme: 'light',
    log: {},
    moods: {},
    sessions: {},
    habits: DEFAULT_HABITS.map((h, i) => ({ id: 'h' + Date.now() + i, name: h[0], cat: h[1], icon: h[2], color: COLORS[i % 5] }))
  };
}
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.habits) && s.log && s.moods) { s.sessions = s.sessions || {}; return s; }
  } catch (e) { }
  return freshState();                                // missing/invalid data -> safe defaults
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { alert('Could not save data.'); } }

/* ---------- helpers ---------- */
const pad = n => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
const todayISO = () => { const t = new Date(); return iso(t.getFullYear(), t.getMonth(), t.getDate()); };
const daysIn = (y, m) => new Date(y, m + 1, 0).getDate();    // handles 28/29/30/31
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
const isDone = (date, id) => (state.log[date] || []).includes(id);

function toggle(date, id) {
  const list = state.log[date] || [];
  state.log[date] = list.includes(id) ? list.filter(x => x !== id) : [...list, id];
  if (!state.log[date].length) delete state.log[date];
  save(); refresh();
}
function doneOn(date) { return state.habits.filter(h => isDone(date, h.id)).length; }

/* Stats for one month, counting only days up to today */
function monthStats(y, m) {
  const t = todayISO(), n = daysIn(y, m), perDay = [], perHabit = {};
  state.habits.forEach(h => perHabit[h.id] = 0);
  let done = 0, counted = 0;
  for (let d = 1; d <= n; d++) {
    const date = iso(y, m, d);
    if (date > t) { perDay.push(null); continue; }
    counted++;
    const c = doneOn(date); done += c;
    state.habits.forEach(h => { if (isDone(date, h.id)) perHabit[h.id]++; });
    perDay.push(pct(c, state.habits.length));
  }
  return { perDay, perHabit, done, counted, possible: counted * state.habits.length, days: n };
}
function currentStreak() {
  const d = new Date();
  if (!doneOn(todayISO())) d.setDate(d.getDate() - 1);  // today not done yet: streak may still be alive
  let streak = 0;
  while (doneOn(iso(d.getFullYear(), d.getMonth(), d.getDate()))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}
const statCard = (v, l) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`;

/* ---------- navigation ---------- */
function show(name) {
  current = name;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === name));
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  refresh();
}
function refresh() {
  ({
    dashboard: renderDashboard, habits: renderHabits, mood: renderMood, timer: renderTimer
  })[current]();
}

/* ---------- timer + 24-hour split ---------- */
// Time is measured with Date.now(), so it stays accurate even if the tab is throttled.
let tickId = null, startedAt = 0, elapsed = 0, running = false;
const timerMs = () => elapsed + (running ? Date.now() - startedAt : 0);
const fmtClock = ms => { const s = Math.floor(ms / 1000); return [Math.floor(s / 3600), Math.floor(s % 3600 / 60), s % 60].map(pad).join(':'); };
const fmtMins = m => `${Math.floor(m / 60)}h ${m % 60}m`;
function shownMs() {                       // countdown shows time left, stopwatch shows time passed
  const ms = timerMs();
  return $('#t-mode').value === 'down' ? Math.max(0, $('#t-mins').value * 60000 - ms) : ms;
}
function tick() {
  $('#t-display').textContent = fmtClock(shownMs());
  if (running && $('#t-mode').value === 'down' && shownMs() === 0) { pauseTimer(); saveSession(); alert('Time is up! Session saved.'); }
}
function pauseTimer() {
  if (running) { elapsed += Date.now() - startedAt; running = false; clearInterval(tickId); }
  $('#t-start').textContent = 'Start';
}
function resetTimer() { pauseTimer(); elapsed = 0; tick(); }
function saveSession() {
  let ms = timerMs();
  if ($('#t-mode').value === 'down') ms = Math.min(ms, $('#t-mins').value * 60000);
  const mins = Math.round(ms / 60000);
  if (mins < 1) return alert('Run the timer for at least 30 seconds first.');
  const date = todayISO(), habit = $('#t-habit').value;
  (state.sessions[date] = state.sessions[date] || []).push({ habit, mins });
  if ($('#t-mark').checked && habit && !isDone(date, habit)) state.log[date] = [...(state.log[date] || []), habit];
  save(); resetTimer(); renderTimer();
}
$('#t-start').onclick = () => {
  if (running) return pauseTimer();
  running = true; startedAt = Date.now(); tickId = setInterval(tick, 250); $('#t-start').textContent = 'Pause';
};
$('#t-reset').onclick = resetTimer;
$('#t-save').onclick = saveSession;
$('#t-mode').onchange = resetTimer;
$('#t-mins').oninput = tick;
$('#t-list').onclick = e => {
  if (e.target.dataset.sdel === undefined) return;
  state.sessions[todayISO()].splice(Number(e.target.dataset.sdel), 1); save(); renderTimer();
};

function renderTimer() {
  const sel = $('#t-habit'), keep = sel.value;
  sel.innerHTML = state.habits.map(h => `<option value="${h.id}">${esc(h.icon)} ${esc(h.name)}</option>`).join('') + '<option value="">Other</option>';
  if (keep) sel.value = keep;
  tick();
  const sessions = state.sessions[todayISO()] || [];
  const byHabit = {};
  sessions.forEach(s => byHabit[s.habit] = (byHabit[s.habit] || 0) + s.mins);
  const names = [], mins = [], colors = [];
  Object.entries(byHabit).forEach(([id, m]) => {
    const h = state.habits.find(x => x.id === id);
    names.push(h ? h.name : 'Other'); mins.push(m); colors.push(h ? h.color : '#c9c9c9');
  });
  const used = mins.reduce((a, b) => a + b, 0);
  names.push('Untracked'); mins.push(Math.max(0, 1440 - used)); colors.push(state.theme === 'dark' ? '#37423d' : '#ece7d6');
  if (typeof Chart !== 'undefined') {
    Chart.defaults.color = state.theme === 'dark' ? '#cdd8d0' : '#2b3a33';
    drawChart('c-day', { type: 'doughnut', data: { labels: names.map((n, i) => `${n} (${fmtMins(mins[i])})`), datasets: [{ data: mins, backgroundColor: colors }] } });
  }
  $('#t-list').innerHTML = sessions.map((s, i) => {
    const h = state.habits.find(x => x.id === s.habit);
    return `<li><span class="name">${h ? esc(h.icon) + ' ' + esc(h.name) : 'Other'} – ${fmtMins(s.mins)}</span><button data-sdel="${i}">Delete</button></li>`;
  }).join('') || '<li class="muted">No sessions yet today. Start the timer.</li>';
}

/* ---------- dashboard ---------- */
function renderDashboard() {
  const now = new Date(), t = todayISO(), n = state.habits.length, c = doneOn(t);
  const hr = now.getHours();
  $('#welcome').textContent = `${hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening'}!`;
  $('#today-line').textContent = now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  $('#quote').textContent = QUOTES[now.getDate() % QUOTES.length];
  const ms = monthStats(now.getFullYear(), now.getMonth());
  $('#dash-stats').innerHTML = statCard(n, 'Total habits') + statCard(`${c}/${n}`, 'Done today') + statCard(pct(c, n) + '%', 'Today\'s completion') + statCard(currentStreak() + ' days', 'Current streak');
  $('#month-bar').style.width = pct(ms.done, ms.possible) + '%';
  $('#month-text').textContent = `${pct(ms.done, ms.possible)}% complete · ${ms.done} of ${ms.possible} check-ins so far`;
  $('#today-list').innerHTML = n ? state.habits.map(h => `<label class="today-item"><input type="checkbox" data-id="${h.id}" ${isDone(t, h.id) ? 'checked' : ''}> ${esc(h.icon)} ${esc(h.name)}</label>`).join('') : '<p class="muted">No habits yet. Add one in Habit Tracker.</p>';
}
$('#today-list').addEventListener('change', e => { if (e.target.dataset.id) toggle(todayISO(), e.target.dataset.id); });

/* ---------- habits: CRUD + monthly grid ---------- */
function renderHabits() {
  $('#habit-list').innerHTML = state.habits.map(h => `<li draggable="true" data-id="${h.id}"><span class="grip" title="Drag to reorder">⠿</span><span class="dot" style="background:${h.color}"></span><span class="name">${esc(h.icon)} ${esc(h.name)} <small class="muted">· ${esc(h.cat)}</small></span><button data-up="${h.id}" aria-label="Move up">↑</button><button data-down="${h.id}" aria-label="Move down">↓</button><button data-edit="${h.id}">Edit</button><button data-del="${h.id}">Delete</button></li>`).join('') || '<li class="muted">No habits yet.</li>';
  const y = cursor.getFullYear(), m = cursor.getMonth(), n = daysIn(y, m), t = todayISO();
  $('#month-label').textContent = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  $('#month-pick').value = `${y}-${pad(m + 1)}`;
  let head = '<tr><th class="hname">Habit</th>';
  for (let d = 1; d <= n; d++) head += `<th class="${iso(y, m, d) === t ? 'today' : ''}">${d}<br><small>${'SMTWTFS'[new Date(y, m, d).getDay()]}</small></th>`;
  let html = head + '<th>%</th></tr>';
  state.habits.forEach(h => {
    let count = 0, row = `<tr><td class="hname">${esc(h.icon)} ${esc(h.name)}</td>`;
    for (let d = 1; d <= n; d++) {
      const date = iso(y, m, d), done = isDone(date, h.id); if (done) count++;
      row += `<td><button class="cell ${done ? 'done' : ''}" data-h="${h.id}" data-d="${date}" aria-label="${esc(h.name)} ${date}" aria-pressed="${done}"></button></td>`;
    }
    html += row + `<td>${pct(count, n)}%</td></tr>`;
  });
  html += '<tr><td class="hname"><b>Daily %</b></td>';
  let total = 0;
  for (let d = 1; d <= n; d++) { const c = doneOn(iso(y, m, d)); total += c; html += `<td><small>${pct(c, state.habits.length)}</small></td>`; }
  $('#grid').innerHTML = html + `<td><b>${pct(total, n * state.habits.length)}%</b></td></tr>`;
}
$('#grid').addEventListener('click', e => { const b = e.target.closest('.cell'); if (b) toggle(b.dataset.d, b.dataset.h); });
$('#prev').onclick = () => { cursor.setMonth(cursor.getMonth() - 1); renderHabits(); };
$('#next').onclick = () => { cursor.setMonth(cursor.getMonth() + 1); renderHabits(); };
$('#month-pick').onchange = e => { const [y, m] = e.target.value.split('-').map(Number); if (y) { cursor = new Date(y, m - 1, 1); renderHabits(); } };

function resetHabitForm() {
  editingId = null; $('#h-name').value = ''; $('#h-icon').value = '✅'; $('#h-error').textContent = '';
  $('#form-title').textContent = 'Add a habit'; $('#h-save').textContent = 'Add habit'; $('#h-cancel').hidden = true;
}
$('#h-save').onclick = () => {
  const name = $('#h-name').value.trim();
  if (!name) { $('#h-error').textContent = 'Please enter a habit name.'; return; }
  if (state.habits.some(h => h.name.toLowerCase() === name.toLowerCase() && h.id !== editingId)) { $('#h-error').textContent = 'That habit already exists.'; return; }
  const data = { name, cat: $('#h-cat').value, icon: $('#h-icon').value || '✅', color: $('#h-color').value };
  if (editingId) Object.assign(state.habits.find(h => h.id === editingId), data);
  else state.habits.push({ id: 'h' + Date.now(), ...data });
  save(); resetHabitForm(); renderHabits();
};
$('#h-cancel').onclick = resetHabitForm;
$('#habit-list').addEventListener('click', e => {
  if (e.target.dataset.up) return moveHabit(e.target.dataset.up, -1);
  if (e.target.dataset.down) return moveHabit(e.target.dataset.down, 1);
  const ed = e.target.dataset.edit, del = e.target.dataset.del;
  const mv = e.target.dataset.up || e.target.dataset.down;   // reorder: swap with neighbour
  if (mv) {
    const i = state.habits.findIndex(h => h.id === mv), j = e.target.dataset.up ? i - 1 : i + 1;
    if (j >= 0 && j < state.habits.length) { [state.habits[i], state.habits[j]] = [state.habits[j], state.habits[i]]; save(); renderHabits(); }
    return;
  }
  if (ed) {
    const h = state.habits.find(x => x.id === ed); editingId = ed;
    $('#h-name').value = h.name; $('#h-cat').value = h.cat; $('#h-icon').value = h.icon; $('#h-color').value = h.color;
    $('#form-title').textContent = 'Edit habit'; $('#h-save').textContent = 'Save changes'; $('#h-cancel').hidden = false;
  }
  if (del && confirm('Delete this habit and its history?')) {
    state.habits = state.habits.filter(h => h.id !== del);
    Object.keys(state.log).forEach(d => { state.log[d] = state.log[d].filter(id => id !== del); if (!state.log[d].length) delete state.log[d]; });
    save(); renderHabits();
  }
});

/* Reordering: arrow buttons (work on touch) and drag-and-drop (desktop).
   The order of state.habits is the order shown everywhere in the app. */
function moveHabit(id, step) {
  const i = state.habits.findIndex(h => h.id === id), j = i + step;
  if (i < 0 || j < 0 || j >= state.habits.length) return;
  [state.habits[i], state.habits[j]] = [state.habits[j], state.habits[i]];
  save(); renderHabits();
}
let dragId = null;
$('#habit-list').addEventListener('dragstart', e => { const li = e.target.closest('li'); if (li) { dragId = li.dataset.id; e.dataTransfer.effectAllowed = 'move'; } });
$('#habit-list').addEventListener('dragover', e => e.preventDefault());
$('#habit-list').addEventListener('drop', e => {
  e.preventDefault();
  const li = e.target.closest('li'); if (!li || !dragId || li.dataset.id === dragId) return;
  const from = state.habits.findIndex(h => h.id === dragId), to = state.habits.findIndex(h => h.id === li.dataset.id);
  state.habits.splice(to, 0, state.habits.splice(from, 1)[0]);
  dragId = null; save(); renderHabits();
});

/* ---------- mood tracker ---------- */
function renderMood() {
  if (!$('#m-date').value) $('#m-date').value = todayISO();
  const entry = state.moods[$('#m-date').value];
  selectedMood = entry ? entry.mood : selectedMood;
  $('#mood-options').innerHTML = Object.entries(MOODS).map(([k, v]) => `<button data-mood="${k}" class="${k === selectedMood ? 'sel' : ''}">${v.e} ${k}</button>`).join('');
  $('#m-note').value = entry ? entry.note : '';
  const dates = Object.keys(state.moods).sort().reverse();
  $('#mood-history').innerHTML = dates.map(d => `<li><span class="name"><b>${d}</b> ${MOODS[state.moods[d].mood].e} ${state.moods[d].mood}${state.moods[d].note ? ' – ' + esc(state.moods[d].note) : ''}</span><button data-medit="${d}">Edit</button><button data-mdel="${d}">Delete</button></li>`).join('') || '<li class="muted">No entries yet. Pick a mood above.</li>';
}
$('#mood-options').onclick = e => { if (e.target.dataset.mood) { selectedMood = e.target.dataset.mood; renderMood(); } };
$('#m-date').onchange = () => { selectedMood = null; renderMood(); };
$('#m-save').onclick = () => {
  if (!selectedMood) return alert('Choose a mood first.');
  state.moods[$('#m-date').value] = { mood: selectedMood, note: $('#m-note').value.trim() };
  save(); renderMood();
};
$('#m-delete').onclick = () => { delete state.moods[$('#m-date').value]; selectedMood = null; save(); renderMood(); };
$('#mood-history').onclick = e => {
  if (e.target.dataset.medit) { $('#m-date').value = e.target.dataset.medit; selectedMood = null; renderMood(); }
  if (e.target.dataset.mdel) { delete state.moods[e.target.dataset.mdel]; save(); renderMood(); }
};

/* ---------- analytics (Chart.js) ---------- */
function drawChart(id, config) {
  if (charts[id]) charts[id].destroy();
  charts[id] = new Chart($('#' + id), config);
}
function renderAnalytics() {
  if (typeof Chart === 'undefined') { $('#an-stats').innerHTML = '<p class="error">Chart.js failed to load. Check your internet connection.</p>'; return; }
  Chart.defaults.color = state.theme === 'dark' ? '#cdd8d0' : '#2b3a33';
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), ms = monthStats(y, m);
  const labels = Array.from({ length: ms.days }, (_, i) => i + 1);

  // Weekly buckets: days 1-7, 8-14, ... of this month
  const weeks = [];
  for (let s = 1; s <= ms.days; s += 7) {
    let done = 0, cnt = 0;
    for (let d = s; d < Math.min(s + 7, ms.days + 1); d++) if (ms.perDay[d - 1] !== null) { cnt++; done += doneOn(iso(y, m, d)); }
    weeks.push({ label: `Week ${weeks.length + 1}`, p: pct(done, cnt * state.habits.length) });
  }
  const best = weeks.reduce((a, b) => b.p > a.p ? b : a, { p: -1, label: '–' });

  // All-time totals + habit ranking
  let totalDone = 0; Object.values(state.log).forEach(a => totalDone += a.length);
  const ranked = state.habits.map(h => ({ h, c: ms.perHabit[h.id] })).sort((a, b) => b.c - a.c);
  $('#an-stats').innerHTML =
    statCard(pct(ms.done, ms.possible) + '%', 'Overall completion (this month)') + statCard(totalDone, 'Total completed tasks') +
    statCard(currentStreak() + ' days', 'Current streak') + statCard(best.p >= 0 && ms.done ? best.label : '–', 'Best-performing week') +
    statCard(ranked.length ? esc(ranked[0].h.name) : '–', 'Most consistent') + statCard(ranked.length ? esc(ranked[ranked.length - 1].h.name) : '–', 'Least consistent');

  const pctOpts = { scales: { y: { min: 0, max: 100 } } };
  drawChart('c-daily', { type: 'line', data: { labels, datasets: [{ label: '% done', data: ms.perDay, borderColor: '#4caf6f', backgroundColor: '#bfe6c8', tension: .3, fill: true }] }, options: pctOpts });
  drawChart('c-weekly', { type: 'bar', data: { labels: weeks.map(w => w.label), datasets: [{ label: '% done', data: weeks.map(w => w.p), backgroundColor: '#9cc5ea' }] }, options: pctOpts });

  const mLabels = [], mData = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(y, m - i, 1), s = monthStats(d.getFullYear(), d.getMonth());
    mLabels.push(d.toLocaleDateString(undefined, { month: 'short' })); mData.push(pct(s.done, s.possible));
  }
  drawChart('c-monthly', { type: 'bar', data: { labels: mLabels, datasets: [{ label: '% done', data: mData, backgroundColor: '#f3d96b' }] }, options: pctOpts });

  const moodData = labels.map(d => { const e = state.moods[iso(y, m, d)]; return e ? MOODS[e.mood].v : null; });
  drawChart('c-mood', {
    type: 'line', data: { labels, datasets: [{ label: 'Mood', data: moodData, borderColor: '#7a9fd4', spanGaps: true, tension: .3 }] },
    options: { scales: { y: { min: 1, max: 6, ticks: { stepSize: 1, callback: v => MOOD_LABELS[v] } } }, plugins: { tooltip: { callbacks: { label: c => MOOD_LABELS[c.raw] } } } }
  });

  drawChart('c-habits', {
    type: 'bar', data: { labels: state.habits.map(h => h.name), datasets: [{ label: '% of days done', data: state.habits.map(h => pct(ms.perHabit[h.id], ms.counted)), backgroundColor: state.habits.map(h => h.color) }] },
    options: { indexAxis: 'y', scales: { x: { min: 0, max: 100 } } }
  });
}

/* ---------- settings ---------- */
function applyTheme() { document.documentElement.dataset.theme = state.theme; }
$('#theme-btn').onclick = () => { state.theme = state.theme === 'dark' ? 'light' : 'dark'; save(); applyTheme(); };
$('#csv-btn').onclick = () => {
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const dates = [...new Set([...Object.keys(state.log), ...Object.keys(state.moods)])].sort();
  const rows = [['Date', 'Habit', 'Category', 'Completed', 'Mood', 'Note']];
  dates.forEach(d => state.habits.forEach(h => rows.push([d, h.name, h.cat, isDone(d, h.id) ? 'Yes' : 'No', (state.moods[d] || {}).mood || '', (state.moods[d] || {}).note || ''])));
  const blob = new Blob([rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'habit-history.csv'; a.click();
};
$('#reset-btn').onclick = () => {
  if (confirm('This permanently deletes all habits, records and moods. Continue?')) { localStorage.removeItem(KEY); state = freshState(); save(); applyTheme(); show('dashboard'); }
};
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => show(b.dataset.view));

applyTheme(); save(); refresh();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
