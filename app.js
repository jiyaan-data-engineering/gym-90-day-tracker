'use strict';
// Shows which code is running; if this line stays unchanged on screen, an old copy is loaded.
const VERSION = 'Version 11';
document.querySelector('#ver').textContent = VERSION;
addEventListener('error', (e) => { document.querySelector('#ver').textContent = `${VERSION} · Error: ${e.message}`; });
// A client's data has its own key; see clients.js.
let KEY = localStorage.getItem('gym90.active') ? `gym90.v1.c.${localStorage.getItem('gym90.active')}` : 'gym90.v1';
const SPLITS = ['Push', 'Pull', 'Legs', 'Upper', 'Lower', 'Full Body', 'Cardio', 'Rest'];
const MEALS = ['Breakfast', 'Lunch', 'Snack', 'Pre-workout', 'Post-workout', 'Dinner'];
const EXERCISES = {
  Chest: ['Bench Press', 'Incline Bench Press', 'Decline Bench Press', 'Dumbbell Bench Press', 'Incline Dumbbell Press', 'Decline Dumbbell Press',
    'Smith Machine Press', 'Machine Chest Press', 'Dumbbell Fly', 'Incline Dumbbell Fly', 'Pec Deck', 'Cable Fly', 'High-to-Low Cable Fly',
    'Low-to-High Cable Fly', 'Push-up', 'Chest Dip', 'Dumbbell Pullover'],
  Triceps: ['Triceps Pushdown', 'Rope Pushdown', 'Reverse-Grip Pushdown', 'Overhead Triceps Extension', 'Cable Overhead Extension', 'Skull Crusher',
    'Close-Grip Bench Press', 'Triceps Dip', 'Bench Dip', 'Triceps Kickback', 'Single-Arm Pushdown', 'Triceps Machine Extension', 'Diamond Push-up'],
  Shoulders: ['Overhead Press', 'Dumbbell Shoulder Press', 'Arnold Press', 'Machine Shoulder Press', 'Lateral Raise', 'Cable Lateral Raise',
    'Front Raise', 'Rear Delt Fly', 'Upright Row'],
  Back: ['Deadlift', 'Pull-up', 'Chin-up', 'Assisted Pull-up', 'Lat Pulldown', 'Close-Grip Lat Pulldown', 'Barbell Row', 'Dumbbell Row', 'T-Bar Row',
    'Seated Cable Row', 'Machine Row', 'Chest-Supported Row', 'Straight-Arm Pulldown', 'Rack Pull', 'Back Extension', 'Face Pull', 'Shrug'],
  Biceps: ['Barbell Curl', 'EZ-Bar Curl', 'Dumbbell Curl', 'Alternating Dumbbell Curl', 'Hammer Curl', 'Incline Dumbbell Curl', 'Preacher Curl',
    'Concentration Curl', 'Cable Curl', 'Rope Hammer Curl', 'Spider Curl', 'Machine Curl', 'Reverse Curl'],
  Legs: ['Squat', 'Front Squat', 'Goblet Squat', 'Hack Squat', 'Smith Machine Squat', 'Sumo Squat', 'Bulgarian Split Squat', 'Leg Press',
    'Walking Lunge', 'Reverse Lunge', 'Step-up', 'Romanian Deadlift', 'Stiff-Leg Deadlift', 'Sumo Deadlift', 'Good Morning', 'Hip Thrust',
    'Glute Bridge', 'Cable Kickback', 'Leg Extension', 'Leg Curl', 'Seated Leg Curl', 'Nordic Curl', 'Hip Abduction', 'Hip Adduction',
    'Calf Raise', 'Seated Calf Raise', 'Leg Press Calf Raise'],
  Core: ['Plank', 'Crunch', 'Hanging Leg Raise', 'Cable Crunch', 'Russian Twist'],
};
const GROUPS = { Push: ['Chest', 'Triceps', 'Shoulders', 'Core'], Pull: ['Back', 'Biceps', 'Core'], Legs: ['Legs', 'Core'], Lower: ['Legs', 'Core'],
  Upper: ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Core'] };
function exerciseOptions(split) {
  const group = (label, list) => (list.length ? `<optgroup label="${label}">${list.map((e) => `<option>${esc(e)}</option>`).join('')}</optgroup>` : '');
  const mine = state.exercises.filter((e) => !Object.values(EXERCISES).flat().includes(e));
  return '<option value="">Choose an exercise</option>' + (GROUPS[split] || Object.keys(EXERCISES)).map((g) => group(g, EXERCISES[g])).join('') + group('My exercises', mine);
}
// [name, kcal, protein g, carbs g, fat g] per serving (approximate)
const FOODS = [
  ['Roti / chapati (1)', 100, 3, 18, 2.5], ['Cooked rice (1 cup)', 205, 4, 45, 0.5], ['Dal (1 bowl)', 180, 10, 27, 4],
  ['Idli (1)', 60, 2, 12, 0.5], ['Dosa (1)', 170, 4, 29, 4], ['Poha (1 plate)', 270, 6, 45, 7], ['Oats (50 g)', 190, 6.5, 33, 3.5],
  ['Bread (2 slices)', 150, 5, 28, 2], ['Egg, whole (1)', 72, 6, 0.5, 5], ['Egg white (1)', 17, 3.5, 0, 0],
  ['Chicken breast (100 g)', 165, 31, 0, 3.5], ['Chicken curry (1 bowl)', 250, 22, 6, 15], ['Fish (100 g)', 200, 22, 0, 12],
  ['Paneer (100 g)', 290, 18, 4, 22], ['Soya chunks, dry (50 g)', 170, 26, 16, 0.5], ['Chana, cooked (1 cup)', 270, 14.5, 45, 4],
  ['Sprouts (1 bowl)', 100, 7, 18, 0.5], ['Curd (200 g)', 120, 7, 9, 6], ['Milk (250 ml)', 150, 8, 12, 8],
  ['Banana (1)', 105, 1.3, 27, 0.4], ['Apple (1)', 95, 0.5, 25, 0.3],
  ['Almonds (10)', 70, 2.5, 2.5, 6], ['Peanut butter (1 tbsp)', 95, 4, 3, 8], ['Sweet potato (100 g)', 90, 2, 21, 0],
  ['Tea with milk and sugar (1 cup)', 90, 2, 12, 3],
];

const $ = (s) => document.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const num = (v) => Number(v) || 0;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
const nice = (s) => parse(s).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
const today = () => iso(new Date());
const round = (n) => Math.round(n * 10) / 10;

function defaults() {
  return {
    settings: { name: '', start: today(), goalWeight: '', kcal: 2200, protein: 130, carbs: 250, fat: 70, water: 3000,
      week: ['Rest', 'Push', 'Pull', 'Legs', 'Push', 'Pull', 'Legs'] }, // Sunday first
    days: {}, foods: [], exercises: [],
    supps: [
      { name: 'Whey protein', dose: '1 scoop', time: 'Post-workout', p: 24, kcal: 120, c: 3, f: 1.5 },
      { name: 'Creatine', dose: '', time: 'Post-workout' },
      { name: 'Fish oil (Omega-3)', dose: '', time: 'With meal' },
      { name: 'Multivitamin', dose: '', time: 'Morning' },
      { name: 'Vitamin D3', dose: '', time: 'With meal' },
      { name: 'Vitamin B12', dose: '', time: 'Morning' },
      { name: 'Calcium', dose: '', time: 'Night' },
      { name: 'Magnesium', dose: '', time: 'Night' },
    ],
  };
}
function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return defaults();
  try {
    const d = JSON.parse(raw), base = defaults();
    return { ...base, ...d, settings: { ...base.settings, ...d.settings } };
  } catch {
    localStorage.setItem(KEY + '.broken', raw); // keep the unreadable copy instead of overwriting it
    return defaults();
  }
}

let state = load();
let date = today();
let tab = 'today';
function save() { localStorage.setItem(KEY, JSON.stringify(state)); }
save();

const blank = (d) => ({ type: state.settings.week[parse(d).getDay()], exercises: [], meals: [], water: 0 });
const peek = (d) => state.days[d] || blank(d);
const day = (d = date) => (state.days[d] ||= blank(d));

const doneSets = (x) => x.exercises.flatMap((e) => e.sets).filter((s) => num(s.r) > 0);
const volume = (x) => doneSets(x).reduce((t, s) => t + num(s.w) * num(s.r), 0);
const totals = (x) => [...x.meals, ...(x.supps || []).map((s) => ({ ...s, qty: num(s.qty) || 1 }))].reduce((t, m) => ({ kcal: t.kcal + num(m.kcal) * m.qty, p: t.p + num(m.p) * m.qty,
  c: t.c + num(m.c) * m.qty, f: t.f + num(m.f) * m.qty }), { kcal: 0, p: 0, c: 0, f: 0 });
const trained = (x) => doneSets(x).length > 0 || num(x.cardio) > 0;
// A day counts toward the streak if you trained, or it is a rest day with something logged.
const active = (d) => { const x = state.days[d]; return !!x && (trained(x) || (x.type === 'Rest' && (x.meals.length > 0 || num(x.weight) > 0))); };
const status = (d) => { const x = state.days[d]; if (!x) return ''; if (active(d) && x.meals.length) return 'full';
  return trained(x) || x.meals.length || num(x.weight) || x.water || x.supps?.length ? 'part' : ''; };
const challenge = () => Array.from({ length: 90 }, (_, i) => addDays(state.settings.start, i));
const dayNo = (d) => Math.round((parse(d) - parse(state.settings.start)) / 864e5) + 1;
function streak() {
  let d = today(), n = 0;
  if (!active(d)) d = addDays(d, -1); // today is still in progress
  while (active(d)) { n++; d = addDays(d, -1); }
  return n;
}

const meter = (label, value, target, unit) => `<div class="split"><span>${label}</span><span class="muted">${round(value)} / ${esc(target)} ${unit}</span></div>
  <div class="meter"><i style="width:${Math.min(100, (value / (num(target) || 1)) * 100)}%"></i></div>`;
const macros = (x) => { const t = totals(x), s = state.settings;
  return meter('Calories', t.kcal, s.kcal, 'kcal') + meter('Protein', t.p, s.protein, 'g') + meter('Carbs', t.c, s.carbs, 'g') + meter('Fat', t.f, s.fat, 'g'); };
const tile = (label, value, note) => `<div class="card"><div class="muted">${label}</div><div class="big">${value}</div><div class="muted">${note}</div></div>`;
const field = (label, key, value, type = 'number') => `<label>${label}<input type="${type}" step="any" min="0" data-field="${key}" value="${esc(value)}"></label>`;
const options = (list, sel) => list.map((o) => `<option${o === sel ? ' selected' : ''}>${esc(o)}</option>`).join('');

// Single-series chart. points: [{d, v}]
function chart(points, { type = 'line', unit = '', target } = {}) {
  if (!points.length) return '<p class="muted">No data yet. It appears here once you log it.</p>';
  const W = 500, H = 190, L = 44, R = 10, T = 10, B = 24;
  const vals = points.map((p) => p.v).concat(num(target) || []);
  let lo = type === 'bar' ? 0 : Math.min(...vals), hi = Math.max(...vals);
  if (type === 'line') { const pad = (hi - lo) * 0.15 || 1; lo -= pad; hi += pad; }
  hi = hi || 1;
  const slot = (W - L - R) / points.length;
  const x = (i) => L + slot * (i + 0.5);
  const y = (v) => T + (H - T - B) * (1 - (v - lo) / (hi - lo));
  const hit = (p) => `data-tip="${esc(nice(p.d))}: ${round(p.v)} ${unit}"`;
  const grid = [lo, (lo + hi) / 2, hi].map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/>
    <text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${Math.round(v)}</text>`).join('');
  const marks = type === 'bar'
    ? points.map((p, i) => { const w = Math.max(2, Math.min(24, slot - 2)), h = Math.max(0, y(0) - y(p.v)), r = Math.min(4, w / 2, h);
        return `<path fill="var(--accent)" d="M${x(i) - w / 2} ${y(0)}v${r - h}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z"/>
          <rect x="${x(i) - slot / 2}" y="${T}" width="${slot}" height="${H - T - B}" fill="transparent" ${hit(p)}/>`; }).join('')
    : `<polyline fill="none" stroke="var(--accent)" stroke-width="2" points="${points.map((p, i) => `${x(i)},${y(p.v)}`).join(' ')}"/>` +
      points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.v)}" r="4" fill="var(--accent)" stroke="var(--card)" stroke-width="2"/>
        <circle cx="${x(i)}" cy="${y(p.v)}" r="12" fill="transparent" ${hit(p)}/>`).join('');
  const goal = num(target) ? `<line x1="${L}" x2="${W - R}" y1="${y(num(target))}" y2="${y(num(target))}" stroke="var(--muted)" stroke-dasharray="4 4"/>` : '';
  const last = points.length - 1;
  return `<svg viewBox="0 0 ${W} ${H}" role="img">${grid}${goal}${marks}<text x="${L}" y="${H - 6}">${esc(nice(points[0].d))}</text>
    ${last ? `<text x="${W - R}" y="${H - 6}" text-anchor="end">${esc(nice(points[last].d))}</text>` : ''}</svg>`;
}
const series = (fn) => Object.keys(state.days).sort().map((d) => ({ d, v: fn(state.days[d]) })).filter((p) => p.v > 0);

function viewToday() {
  const x = peek(date), s = state.settings, days = challenge(), n = dayNo(date);
  const elapsed = days.filter((d) => d <= today());
  const workouts = days.filter((d) => state.days[d] && trained(state.days[d])).length;
  const weights = series((d) => num(d.weight));
  const change = weights.length > 1 ? round(weights.at(-1).v - weights[0].v) : 0;
  return `<div class="tiles">
    ${tile('Challenge day', n < 1 ? 'Not started' : n > 90 ? 'Complete' : `${n} <span class="muted">/ 90</span>`, `${Math.max(0, 90 - Math.max(0, n))} days left`)}
    ${tile('Streak', `${streak()} ${streak() === 1 ? 'day' : 'days'}`, 'Trained or logged rest day')}
    ${tile('Workouts', workouts, `Challenge days so far: ${elapsed.length}`)}
    ${tile('Body weight', weights.length ? `${weights.at(-1).v} kg` : '&ndash;', weights.length > 1 ? `${change > 0 ? '+' : ''}${change} kg since first entry` : s.goalWeight ? `Goal ${esc(s.goalWeight)} kg` : weights.length ? 'First entry' : 'Log it below')}
  </div>
  <div class="grid">
    <section class="card"><h2>Workout &middot; ${esc(x.type)}</h2>
      <div class="big">${doneSets(x).length} <span class="muted">sets done</span></div>
      <p class="muted">${Math.round(volume(x))} kg total volume &middot; ${minutesOf(x)} min workout &middot; ${num(x.cardio)} min cardio</p>
      ${x.exercises.map((e) => `<div class="split"><span>${esc(e.name)}</span><span class="muted">Sets: ${e.sets.filter((t) => num(t.r)).length}</span></div>`).join('')}
      <p><button class="primary" data-tab="workout">${x.exercises.length ? 'Edit workout' : 'Log workout'}</button></p>
    </section>
    <section class="card"><h2>Nutrition</h2>${macros(x)}<button class="primary" data-tab="diet">Add food</button></section>
  </div>
  <div class="grid">
    <section class="card"><h2>Water</h2>${meter('Today', x.water, s.water, 'ml')}
      <div class="row"><button data-act="water" data-v="250">+250 ml</button><button data-act="water" data-v="500">+500 ml</button><button data-act="water" data-v="-250">&minus;250 ml</button></div>
    </section>
    <section class="card"><h2>Daily check-in</h2><div class="fields">
      ${field('Weight (kg)', 'weight', x.weight)}${field('Sleep (hours)', 'sleep', x.sleep)}${field('Steps', 'steps', x.steps)}
      ${field('Waist (cm)', 'waist', x.waist)}${field('Chest (cm)', 'chest', x.chest)}${field('Arm (cm)', 'arm', x.arm)}</div>
      <label>Notes<textarea rows="2" data-field="notes">${esc(x.notes)}</textarea></label>
    </section>
  </div>
  ${suppCard(x)}
  <section class="card"><h2>90-day map</h2>
    <div class="days">${days.map((d, i) => `<button class="${status(d)}${d === date ? ' sel' : ''}${d > today() ? ' future' : ''}" data-act="goto" data-v="${d}" data-tip="Day ${i + 1} &middot; ${esc(nice(d))}">${i + 1}</button>`).join('')}</div>
    <p class="muted"><i class="key full" style="margin-left:0"></i>Workout/rest + food logged<i class="key part"></i>Partly logged<i class="key"></i>Nothing yet</p>
  </section>
  <section class="card"><h2>Correct this day</h2><p class="muted">Clears the workout, food, water and check-in for ${esc(nice(date))} only.</p><button data-act="resetday">Reset this day</button></section>`;
}

function lastSession(name) {
  const d = Object.keys(state.days).filter((k) => k < date && state.days[k].exercises.some((e) => e.name === name && e.sets.some((s) => num(s.r)))).sort().pop();
  return d && { d, sets: state.days[d].exercises.find((e) => e.name === name).sets.filter((s) => num(s.r)) };
}

// One row of the entry form. Weight starts from last time; reps are only a hint, so nothing unperformed is logged.
const roundRow = (n, prev) => `<tr><td>Round ${n}</td>
  <td><input type="number" inputmode="decimal" step="any" min="0" class="rw" value="${esc(prev?.w)}" aria-label="Round ${n} weight"></td>
  <td><input type="number" inputmode="numeric" min="0" class="rr" placeholder="${esc(prev?.r)}" aria-label="Round ${n} reps"></td></tr>`;
const lastText = (prev) => prev ? `Last time (${esc(nice(prev.d))}): ${prev.sets.map((s) => `${num(s.w)}kg &times; ${num(s.r)}`).join(', ')}` : '';
function fillRounds(name) {
  const prev = name ? lastSession(name) : null;
  $('#rounds').innerHTML = Array.from({ length: Math.max(3, prev?.sets.length || 0) }, (_, i) => roundRow(i + 1, prev?.sets[i])).join('');
  $('#lasttime').innerHTML = lastText(prev);
}
document.addEventListener('change', (e) => { if (e.target.id === 'exname') fillRounds(e.target.value); });

const minutesOf = (x) => x.exercises.reduce((t, e) => t + num(e.min), 0) || num(x.duration);

function viewWorkout() {
  const x = peek(date);
  const rows = x.exercises.map((e, i) => e.sets.map((s, j) => `<tr><td>${j ? '' : `<b>${esc(e.name)}</b>`}</td><td>${j + 1}</td>
    ${['w', 'r'].map((k) => `<td><input type="number" inputmode="decimal" step="any" min="0" aria-label="${esc(e.name)} round ${j + 1} ${k === 'w' ? 'weight' : 'reps'}" data-set="${i},${j},${k}" value="${esc(s[k])}"></td>`).join('')}
    <td>${j ? '' : `<input type="number" inputmode="numeric" min="0" aria-label="${esc(e.name)} minutes" data-exmin="${i}" value="${esc(e.min)}">`}</td>
    <td><button data-act="delset" data-i="${i}" data-j="${j}" aria-label="Delete ${esc(e.name)} round ${j + 1}">&times;</button></td></tr>`).join('')).join('');
  return `<section class="card"><h2>Add exercise</h2>
      <div class="fields"><label>1. Today's workout<select data-field="type">${options(SPLITS, x.type)}</select></label>
      <label>2. Exercise name<select id="exname">${exerciseOptions(x.type)}</select></label>
      <label>Not in the list?<input id="excustom" placeholder="Type a new one"></label></div>
      <p>3. Weight and reps for each round</p>
      <p class="muted" id="lasttime"></p>
      <div class="tablewrap"><table><thead><tr><th>Round</th><th>Weight (kg)</th><th>Reps</th></tr></thead><tbody id="rounds">${[1, 2, 3].map((n) => roundRow(n)).join('')}</tbody></table></div>
      <div class="fields"><label>4. Duration of this exercise (minutes)<input type="number" inputmode="numeric" min="0" id="exmin" placeholder="e.g. 10"></label></div>
      <p class="row"><button data-act="addround">+ Add round</button><button class="primary" data-act="addworkout">Add to today</button></p>
    </section>
    <section class="card"><h2>Today's workout &middot; ${esc(x.type)}</h2>
      <div class="tablewrap"><table><tr><th>Exercise</th><th>Round</th><th>Weight (kg)</th><th>Reps</th><th>Minutes</th><th></th></tr>
      ${rows || '<tr><td colspan="6" class="muted">Nothing logged for this day.</td></tr>'}</table></div>
      <div class="fields">${field('Cardio (min)', 'cardio', x.cardio)}</div>
      <p><b>Total workout duration today: ${minutesOf(x)} min</b></p>
      <p class="row"><button data-act="copy">Copy last ${esc(x.type)} day</button><button data-act="clearworkout">Clear this day's workout</button></p>
    </section>`;
}

const TIMES = ['Morning', 'Pre-workout', 'Post-workout', 'With meal', 'Night'];
// General information, matched by name. First match wins. [pattern, what it does, take care]
const SUPP_INFO = [
  [/whey|casein|protein/i, 'Gives amino acids that repair and build muscle after training. It is food in powder form, useful when meals fall short of your protein target.', 'Count it within your daily protein. Check the label if milk upsets your stomach.'],
  [/creatine/i, 'Tops up the quick energy store in muscles, which can help you do an extra rep or a little more weight and build strength over weeks. It is one of the best-studied supplements.', 'Take it daily. Weight may rise a little from water. Ask a doctor first if you have kidney trouble.'],
  [/fish|omega/i, 'Supplies omega-3 fats (EPA and DHA) used by the heart, brain and cell walls. It helps lower triglycerides; the benefit for gym performance or soreness is less certain.', 'Check with a doctor if you take blood thinners.'],
  [/multi/i, 'Helps fill small gaps in vitamins and minerals. It does not replace fruit, vegetables and balanced meals.', 'Avoid doubling up with separate vitamin tablets.'],
  [/vitamin ?d|\\bd3\\b/i, 'Helps the body absorb calcium for bones, and supports muscle and immune function. Most useful if a blood test shows you are low.', 'Too much builds up in the body, so follow the dose you were given.'],
  [/b[- ]?12/i, 'Needed to make red blood cells and keep nerves healthy. Low levels can cause tiredness, and are more common with vegetarian diets.', 'It mainly helps energy if you are actually low.'],
  [/calcium/i, 'Builds and maintains bones and teeth, and is used when muscles contract.', 'It can reduce absorption of iron tablets, so take them at different times.'],
  [/magnesium/i, 'Used in muscle and nerve function and energy production.', 'Too much can cause loose motions. Ask a doctor first if you have kidney trouble.'],
  [/zinc/i, 'Supports immunity, wound healing and protein building.', 'Long-term high doses can lower copper.'],
  [/iron/i, 'Carries oxygen in the blood. Low iron causes tiredness and weaker workouts.', 'Take only if a blood test shows you need it, as excess is harmful.'],
  [/vitamin ?c/i, 'Supports immunity and collagen for skin and joints, and helps absorb iron from food.', 'High doses can upset the stomach.'],
  [/bcaa|eaa|amino/i, 'Amino acids used to build muscle. If you already eat enough protein, the extra benefit is small.', 'Not a replacement for protein in meals.'],
  [/pre.?workout|caffeine|coffee/i, 'Caffeine can raise alertness and help you train harder.', 'Avoid late in the day. Ask a doctor if you have blood pressure or heart trouble.'],
  [/electrolyte|ors/i, 'Replaces salts lost in sweat during long or hot sessions.', 'Watch the sugar and salt if you have diabetes or high blood pressure.'],
  [/glutamine/i, 'An amino acid the body already makes. Evidence that it adds muscle or speeds recovery is weak.', 'Usually not needed with enough protein.'],
  [/ashwagandha/i, 'A herb used for stress and sleep. Some small studies show strength gains, but evidence is limited.', 'Ask a doctor first, especially with thyroid, liver or other medicines.'],
];
const suppInfo = (name) => SUPP_INFO.find(([pattern]) => pattern.test(name));
const COMMON = defaults().supps;
function suppGuide(taken) {
  const rows = taken.map((t) => { const i = suppInfo(t.name);
    return `<p><b>${esc(t.name)}</b><br>${i ? `${i[1]}<br><span class="muted">Take care: ${i[2]}</span>` : '<span class="muted">No information for this one. Ask your doctor or pharmacist what it is for.</span>'}</p>`; }).join('');
  return `<section class="card"><h2>How today's supplements help your body</h2>${rows || '<p class="muted">Press Take next to what you had, and its effect shows here.</p>'}
    <p class="muted">General information, not medical advice. Effects differ from person to person.</p></section>`;
}
// manage = show the add and remove controls (Supplements tab)
function suppCard(x, manage) {
  const taken = x.supps || [];
  // Items ticked on this day stay visible even if later removed from the list.
  const list = [...state.supps, ...taken.filter((t) => !state.supps.some((s) => s.name === t.name))];
  const rows = list.map((s) => {
    const on = taken.some((t) => t.name === s.name);
    return `<div class="supp"><button class="tick${on ? ' on' : ''}" data-act="supp" data-name="${esc(s.name)}" aria-pressed="${on}">${on ? '&#10003; Taken' : 'Take'}</button>
      <div><b>${esc(s.name)}</b><div class="muted">${esc([s.time, s.dose, num(s.p) ? `${num(s.p)} g protein` : ''].filter(Boolean).join(' · '))}</div>${manage && suppInfo(s.name) ? `<details><summary>What it does</summary><p>${suppInfo(s.name)[1]}</p></details>` : ''}</div>
      ${manage && state.supps.includes(s) ? `<button data-act="delsupp" data-name="${esc(s.name)}" aria-label="Remove ${esc(s.name)} from my list">&times;</button>` : ''}</div>`;
  }).join('');
  const extra = '<p><button data-act="commonsupps">Add common supplements</button></p>';
  return `<section class="card"><h2>${manage ? 'Quick tick: my daily list' : 'Supplements'} &middot; ${list.filter((s) => taken.some((t) => t.name === s.name)).length} of ${list.length} taken</h2><div class="supps">${rows}</div>${manage ? extra : ''}</section>`;
}
const foodList = () => [...state.foods, ...FOODS];
function viewDiet() {
  const x = peek(date);
  return `<div class="grid"><section class="card"><h2>Add food</h2>
      <div class="fields"><label>Meal<select id="meal">${options(MEALS, state.lastMeal)}</select></label>
      <label>Food<select id="food">${foodList().map((f, i) => `<option value="${i}">${esc(f[0])}</option>`).join('')}</select></label>
      <label>Servings<input type="number" id="qty" value="1" min="0.25" step="0.25"></label></div>
      <p><button class="primary" data-act="addfood">Add</button></p>
      <h2>Not in the list?</h2>
      <div class="fields"><label>Name<input id="cname"></label><label>Calories<input type="number" id="ckcal" min="0"></label><label>Protein (g)<input type="number" id="cp" min="0"></label>
      <label>Carbs (g)<input type="number" id="cc" min="0"></label><label>Fat (g)<input type="number" id="cf" min="0"></label></div>
      <p><button data-act="custom">Save to my foods and add</button></p>
      <p class="muted">Built-in values are estimates per serving. For exact numbers, save your own food from the packet label.</p>
    </section>
    <section class="card"><h2>Today's totals</h2>${macros(x)}</section></div>
  <section class="card"><h2>Meals</h2><div class="tablewrap"><table><tr><th>Meal</th><th>Food</th><th>Servings</th><th>kcal</th><th>Protein</th><th></th></tr>
    ${x.meals.map((m, i) => ({ m, i })).sort((a, b) => MEALS.indexOf(a.m.meal) - MEALS.indexOf(b.m.meal)).map(({ m, i }) =>
      `<tr><td>${esc(m.meal)}</td><td>${esc(m.name)}</td><td><input type="number" inputmode="decimal" min="0.25" step="0.25" data-serv="${i}" value="${num(m.qty)}" aria-label="Servings of ${esc(m.name)}"></td><td>${Math.round(m.kcal * m.qty)}</td><td>${round(m.p * m.qty)} g</td><td><button data-act="delfood" data-i="${i}" aria-label="Delete food">&times;</button></td></tr>`).join('')
      || '<tr><td colspan="6" class="muted">Nothing logged for this day.</td></tr>'}</table></div>
    <p><button data-act="copymeals">Copy previous day's meals</button> <button data-act="clearfood">Clear this day's food</button></p></section>`;
}

function viewProgress() {
  const s = state.settings, records = {};
  for (const [d, x] of Object.entries(state.days)) for (const e of x.exercises) for (const set of e.sets) {
    const w = num(set.w), r = num(set.r), best = records[e.name];
    if (r && (!best || w > best.w || (w === best.w && r > best.r))) records[e.name] = { w, r, d };
  }
  const card = (title, body) => `<section class="card"><h2>${title}</h2>${body}</section>`;
  const logged = Object.keys(state.days).sort().reverse().filter((d) => status(d));
  return `<div class="grid">
    ${card('Body weight (kg)', chart(series((x) => num(x.weight)), { unit: 'kg', target: s.goalWeight }))}
    ${card('Workout volume (kg lifted)', chart(series(volume), { type: 'bar', unit: 'kg' }))}
    ${card('Calories (dashed = target)', chart(series((x) => totals(x).kcal), { type: 'bar', unit: 'kcal', target: s.kcal }))}
    ${card('Protein in grams (dashed = target)', chart(series((x) => totals(x).p), { type: 'bar', unit: 'g', target: s.protein }))}
    ${card('Waist (cm)', chart(series((x) => num(x.waist)), { unit: 'cm' }))}
    ${card('Personal records', `<div class="tablewrap"><table><tr><th>Exercise</th><th>Best set</th><th>Date</th></tr>${Object.entries(records).sort().map(([n, r]) =>
      `<tr><td>${esc(n)}</td><td>${r.w} kg &times; ${r.r}</td><td>${esc(nice(r.d))}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">Log a set to see records.</td></tr>'}</table></div>`)}
  </div>
  ${card('Daily log', `<div class="tablewrap"><table><tr><th>Date</th><th>Day</th><th>Split</th><th>Sets</th><th>Volume</th><th>Minutes</th><th>kcal</th><th>Protein</th><th>Water</th><th>Supplements</th><th>Weight</th></tr>
    ${logged.map((d) => { const x = state.days[d], t = totals(x); return `<tr><td>${esc(nice(d))}</td><td>${dayNo(d)}</td><td>${esc(x.type)}</td><td>${doneSets(x).length}</td><td>${Math.round(volume(x))}</td><td>${minutesOf(x)}</td><td>${Math.round(t.kcal)}</td><td>${round(t.p)}</td><td>${num(x.water)}</td><td>${esc((x.supps || []).map((s) => s.name).join(', '))}</td><td>${esc(x.weight)}</td></tr>`; }).join('')}</table></div>`)}`;
}

function viewSettings() {
  const s = state.settings;
  const set = (label, key, type = 'number') => `<label>${label}<input type="${type}" data-setting="${key}" value="${esc(s[key])}"></label>`;
  return `<section class="card"><h2>Challenge and targets</h2><div class="fields">
      ${set('Your name', 'name', 'text')}${set('Start date (day 1)', 'start', 'date')}${set('Goal weight (kg)', 'goalWeight')}
      ${set('Calories per day', 'kcal')}${set('Protein (g)', 'protein')}${set('Carbs (g)', 'carbs')}${set('Fat (g)', 'fat')}${set('Water (ml)', 'water')}</div>
      <p class="muted">The default targets are placeholders. Set your own, ideally with your trainer or a dietitian.</p></section>
    <section class="card"><h2>Weekly plan</h2><div class="fields">${['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((n, i) =>
      `<label>${n}<select data-week="${i}">${options(SPLITS, s.week[i])}</select></label>`).join('')}</div></section>
    <section class="card"><h2>Start again</h2>
      <p class="muted"><b>New challenge</b> makes today day 1 and keeps your history. <b>Erase all</b> permanently deletes every logged day. Your targets, weekly plan and saved foods stay. Download a backup first.</p>
      <div class="row"><button class="primary" data-act="newchallenge">New challenge from today</button><button data-act="eraseall">Erase all logged days</button></div></section>
    <section class="card"><h2>Backup</h2><p class="muted">Your data is stored only in this browser. Clearing browser data deletes it, so download a backup every week.</p>
      <div class="row"><button class="primary" data-act="export">Download backup</button><button data-act="csv">Export CSV (Excel)</button>
      <label>Restore from backup<input type="file" id="import" accept=".json"></label></div></section>`;
}

// Everything that can be picked: my list first, then other common ones.
const CATALOG = [...COMMON,
  ...[['Casein protein', '1 scoop', 'Night', 24, 120], ['BCAA / EAA', '1 scoop', 'Pre-workout'], ['Pre-workout', '1 scoop', 'Pre-workout'], ['Electrolytes', '', 'Pre-workout'],
    ['Glutamine', '', 'Post-workout'], ['Vitamin C', '', 'Morning'], ['Iron', '', 'Morning'], ['Zinc', '', 'With meal'], ['Ashwagandha', '', 'Night']]
    .map(([name, dose, time, p, kcal]) => ({ name, dose, time, p, kcal }))];
const suppList = () => [...state.supps, ...CATALOG.filter((c) => !state.supps.some((s) => s.name === c.name))];
const qtyOf = (s) => num(s.qty) || 1;
function takeSupp(item, when, qty) {
  if (!state.supps.some((s) => s.name === item.name)) state.supps.push({ ...item });
  (day().supps ||= []).push({ ...item, time: when || item.time, qty });
}

function viewSupps() {
  const x = peek(date), taken = x.supps || [];
  const rows = taken.map((s, i) => ({ s, i })).sort((a, b) => TIMES.indexOf(a.s.time) - TIMES.indexOf(b.s.time)).map(({ s, i }) =>
    `<tr><td>${esc(s.time)}</td><td>${esc(s.name)}${s.dose ? ` <span class="muted">(${esc(s.dose)})</span>` : ''}</td><td><input type="number" inputmode="decimal" min="0.25" step="0.25" data-suppqty="${i}" value="${qtyOf(s)}" aria-label="Servings of ${esc(s.name)}"></td><td>${Math.round(num(s.kcal) * qtyOf(s))}</td><td>${round(num(s.p) * qtyOf(s))} g</td><td><button data-act="deltaken" data-i="${i}" aria-label="Delete ${esc(s.name)}">&times;</button></td></tr>`).join('');
  return `<div class="grid"><section class="card"><h2>Add supplement</h2>
      <div class="fields"><label>Supplement<select id="spick">${suppList().map((s) => `<option>${esc(s.name)}</option>`).join('')}</select></label>
      <label>When<select id="swhen"><option value="">Usual time</option>${options(TIMES)}</select></label>
      <label>Servings<input type="number" id="sqty" value="1" min="0.25" step="0.25"></label></div>
      <p><button class="primary" data-act="addtaken">Add</button></p>
      <h2>Not in the list?</h2>
      <div class="fields"><label>Name<input id="sname" placeholder="e.g. Iron tablet"></label><label>Dose<input id="sdose" placeholder="e.g. 1 tablet"></label>
      <label>When<select id="stime">${options(TIMES)}</select></label><label>Protein (g), if any<input type="number" id="sp" min="0"></label><label>Calories, if any<input type="number" id="skcal" min="0"></label></div>
      <p><button data-act="addsupp">Save to my list and add</button></p>
    </section>
    <section class="card"><h2>Today's totals (food + supplements)</h2>${macros(x)}
      <p class="muted">Log protein powder here, not under Diet. Check tablet doses with a doctor or pharmacist.</p></section></div>
  <section class="card"><h2>Supplements taken</h2><div class="tablewrap"><table><tr><th>When</th><th>Supplement</th><th>Servings</th><th>kcal</th><th>Protein</th><th></th></tr>
    ${rows || '<tr><td colspan="6" class="muted">Nothing logged for this day.</td></tr>'}</table></div>
    <p class="row"><button data-act="copysupps">Copy previous day's supplements</button><button data-act="clearsupps">Clear this day's supplements</button></p></section>
  ${suppGuide(taken)}${suppCard(x, true)}`;
}
const VIEWS = { today: viewToday, workout: viewWorkout, diet: viewDiet, supps: viewSupps, progress: viewProgress, settings: viewSettings };
function render() {
  $('#view').innerHTML = VIEWS[tab]();
  $('#date').value = date;
  const s = state.settings;
  $('#subtitle').textContent = `${s.name ? s.name + ' · ' : ''}${nice(s.start)} to ${nice(addDays(s.start, 89))}`;
  document.querySelectorAll('nav button').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  $('#tip').hidden = true;
}

function download(name, text, type) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function exportCsv() {
  const q = (v) => { let s = String(v ?? ''); if (/^[=+\-@]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
  const rows = [['date', 'split', 'kind', 'item', 'set_or_meal', 'weight_kg', 'reps_or_servings', 'kcal', 'protein_g', 'minutes']];
  for (const d of Object.keys(state.days).sort()) {
    const x = state.days[d];
    x.exercises.forEach((e) => e.sets.forEach((s, i) => rows.push([d, x.type, 'set', e.name, i + 1, s.w, s.r, '', '', i ? '' : e.min])));
    x.meals.forEach((m) => rows.push([d, x.type, 'food', m.name, m.meal, '', m.qty, Math.round(m.kcal * m.qty), round(m.p * m.qty)]));
    (x.supps || []).forEach((s) => rows.push([d, x.type, 'supplement', s.name, s.time, '', s.dose, num(s.kcal), num(s.p)]));
    if (x.weight) rows.push([d, x.type, 'bodyweight', '', '', x.weight, '', '', '']);
  }
  download(`gym90-${today()}.csv`, rows.map((r) => r.map(q).join(',')).join('\r\n'), 'text/csv');
}

const previous = (test) => Object.keys(state.days).filter((k) => k < date && test(state.days[k])).sort().pop();
const ACTIONS = {
  prev: () => { date = addDays(date, -1); },
  next: () => { date = addDays(date, 1); },
  today: () => { date = today(); },
  goto: (b) => { date = b.dataset.v; },
  water: (b) => { day().water = Math.max(0, day().water + num(b.dataset.v)); },
  addround: () => { $('#rounds').insertAdjacentHTML('beforeend', roundRow($('#rounds').rows.length + 1)); return false; },
  addworkout: () => {
    const name = $('#excustom').value.trim() || $('#exname').value;
    if (!name) { $('#exname').focus(); return false; }
    // A round counts once it has reps; "return false" keeps what was typed on screen.
    const sets = [...$('#rounds').rows].map((tr) => ({ w: tr.querySelector('.rw').value, r: tr.querySelector('.rr').value })).filter((s) => num(s.r) > 0);
    if (!sets.length) { $('#rounds .rr').focus(); return false; }
    if (!Object.values(EXERCISES).flat().includes(name) && !state.exercises.includes(name)) state.exercises.push(name);
    const min = $('#exmin').value;
    const done = day().exercises.find((e) => e.name === name);
    if (done) Object.assign(done, { sets: [...done.sets.filter((s) => num(s.r) > 0), ...sets], min: num(done.min) + num(min) || '' });
    else day().exercises.push({ name, sets, min });
  },
  copy: () => {
    const type = peek(date).type, d = previous((x) => x.type === type && x.exercises.length);
    if (!d) return alert(`No earlier ${type} workout to copy.`);
    if (day().exercises.length && !confirm('Replace the exercises already on this day?')) return;
    day().exercises = state.days[d].exercises.map((e) => ({ name: e.name, sets: e.sets.map((s) => ({ w: s.w, r: '' })) }));
  },
  delset: (b) => {
    const list = day().exercises, e = list[b.dataset.i];
    e.sets.splice(num(b.dataset.j), 1);
    if (!e.sets.length) list.splice(num(b.dataset.i), 1);
  },
  addfood: () => {
    const [name, kcal, p, c, f] = foodList()[$('#food').value], qty = num($('#qty').value);
    if (qty <= 0) return alert('Servings must be more than 0.');
    state.lastMeal = $('#meal').value;
    day().meals.push({ meal: state.lastMeal, name, qty, kcal, p, c, f });
  },
  custom: () => {
    const name = $('#cname').value.trim();
    if (!name || $('#ckcal').value === '') return alert('Enter at least a name and calories.');
    const food = [name, ...['#ckcal', '#cp', '#cc', '#cf'].map((id) => num($(id).value))];
    state.foods.unshift(food);
    state.lastMeal = $('#meal').value;
    const [, kcal, p, c, f] = food;
    day().meals.push({ meal: state.lastMeal, name, qty: 1, kcal, p, c, f });
  },
  delfood: (b) => { day().meals.splice(num(b.dataset.i), 1); },
  copymeals: () => {
    const d = previous((x) => x.meals.length);
    if (!d) return alert('No earlier meals to copy.');
    day().meals.push(...state.days[d].meals.map((m) => ({ ...m })));
  },
  resetday: (b) => { if (!confirm('Reset everything logged for this day?')) return false; state.days[date] = blank(date); },
  clearworkout: (b) => { if (!confirm('Clear this day\'s workout?')) return false; Object.assign(day(), { exercises: [], cardio: '', duration: '' }); },
  clearfood: (b) => { if (!confirm('Clear this day\'s food?')) return false; day().meals = []; },
  newchallenge: (b) => { if (!confirm('Start a new 90-day challenge from today? Your history is kept.')) return false; state.settings.start = today(); date = today(); },
  eraseall: (b) => {
    if (!confirm('Permanently delete EVERY logged day and start again from today? This cannot be undone.')) return false;
    state.days = {};
    state.settings.start = today();
    date = today();
  },
  supp: (b) => {
    const taken = (day().supps ||= []), at = taken.findIndex((t) => t.name === b.dataset.name);
    if (at >= 0) taken.splice(at, 1);
    else taken.push({ ...state.supps.find((s) => s.name === b.dataset.name) });
  },
  addsupp: () => {
    const name = $('#sname').value.trim();
    if (!name) return $('#sname').focus();
    const known = suppList().find((s) => s.name.toLowerCase() === name.toLowerCase());
    if (known) return takeSupp(known, $('#stime').value, 1);
    takeSupp({ name, dose: $('#sdose').value.trim(), time: $('#stime').value, p: num($('#sp').value), kcal: num($('#skcal').value) }, '', 1);
  },
  addtaken: () => {
    const item = suppList().find((s) => s.name === $('#spick').value), qty = num($('#sqty').value);
    if (qty <= 0) return $('#sqty').focus();
    takeSupp(item, $('#swhen').value, qty);
  },
  deltaken: (b) => { day().supps.splice(num(b.dataset.i), 1); },
  clearsupps: () => { if (!confirm('Clear this day\'s supplements?')) return false; day().supps = []; },
  copysupps: () => {
    const d = previous((x) => x.supps?.length);
    if (d) (day().supps ||= []).push(...state.days[d].supps.map((s) => ({ ...s })));
  },
  commonsupps: () => { state.supps.push(...COMMON.filter((c) => !state.supps.some((s) => s.name === c.name)).map((c) => ({ ...c }))); },
  delsupp: (b) => { state.supps = state.supps.filter((s) => s.name !== b.dataset.name); },
  export: () => download(`gym90-backup-${today()}.json`, JSON.stringify(state, null, 2), 'application/json'),
  csv: exportCsv,
};

document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.tab) tab = b.dataset.tab;
  else if (ACTIONS[b.dataset.act]) { if (ACTIONS[b.dataset.act](b) === false) return; }
  else return;
  save();
  render();
});

// Typed values are saved without re-rendering, so focus and the next click are not lost.
document.addEventListener('input', (e) => {
  const el = e.target, k = el.dataset;
  if (k.field && k.field !== 'type') day()[k.field] = el.value;
  else if (k.set) { const [i, j, key] = k.set.split(','); day().exercises[i].sets[j][key] = el.value; }
  else if (k.exmin) day().exercises[k.exmin].min = el.value;
  else if (k.setting && (el.value || k.setting !== 'start')) state.settings[k.setting] = el.value;
  else return;
  save();
});

document.addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset.exmin) setTimeout(render, 200);
  else if (el.dataset.suppqty) {
    if (num(el.value) > 0) day().supps[el.dataset.suppqty].qty = num(el.value);
    save();
    setTimeout(render, 200);
  }
  else if (el.dataset.serv) {
    const meal = day().meals[el.dataset.serv];
    if (num(el.value) > 0) meal.qty = num(el.value);
    save();
    setTimeout(render, 200);
  }
  else if (el.id === 'date') { if (el.value) date = el.value; render(); }
  else if (el.dataset.field === 'type') { day().type = el.value; save(); render(); }
  else if (el.dataset.week) { state.settings.week[el.dataset.week] = el.value; save(); }
  else if (el.id === 'import' && el.files[0]) {
    try {
      const data = JSON.parse(await el.files[0].text());
      const ok = data && data.settings && data.days && Object.values(data.days).every((d) => Array.isArray(d.meals) && Array.isArray(d.exercises));
      if (!ok) throw new Error('not a tracker backup');
      if (!confirm('Replace all current data with this backup?')) return;
      localStorage.setItem(KEY, JSON.stringify(data));
      state = load();
      render();
    } catch (err) { alert(`Could not restore: ${err.message}`); }
  }
});

document.addEventListener('mousemove', (e) => {
  const t = e.target.closest('[data-tip]'), tip = $('#tip');
  tip.hidden = !t;
  if (!t) return;
  tip.textContent = t.dataset.tip;
  tip.style.left = `${Math.min(e.clientX + 12, innerWidth - tip.offsetWidth - 8)}px`;
  tip.style.top = `${e.clientY + 14}px`;
});

render();
