'use strict';
// Clients: each has their own body profile, targets, plans and daily log.
// Loaded after app.js, by both the browser version and the synced claude.ai version.
const CLOUD = typeof col !== 'undefined';
const BODY_TYPES = ['Not set', 'Ectomorph (slim)', 'Mesomorph (athletic)', 'Endomorph (heavier)'];
const GOALS = ['Not set', 'Lose fat', 'Build muscle', 'Get stronger', 'General fitness'];
const GENDERS = ['Not set', 'Male', 'Female', 'Other'];

let profile = CLOUD ? '' : localStorage.getItem('gym90.active') || ''; // '' is your own tracker
let roster = CLOUD ? [] : JSON.parse(localStorage.getItem('gym90.clients') || '[]');
let rosterReady = !CLOUD, rosterTimer, planSplit = 'Push';
let store, userPath, rootCol, unsubscribe, pending = null;

const ask = (b, message) => (CLOUD ? sure(b) : confirm(message));
const say = (text) => (CLOUD ? toast(text) : alert(text));
const plan = () => ({ workout: {}, diet: [], ...state.settings.plan });
const setPlan = (change) => { state.settings.plan = { ...plan(), ...change }; };
const clientName = () => (profile ? state.settings.name || roster.find((c) => c.id === profile)?.name || 'Client' : 'Me');

// ---- The list of clients ----
function writeRoster() {
  if (!CLOUD) return localStorage.setItem('gym90.clients', JSON.stringify(roster));
  clearTimeout(rosterTimer);
  rosterTimer = setTimeout(() => rootCol.doc('clients').set({ list: roster }).catch(() => say('Client list not saved. Check your connection.')), 500);
}
function syncRoster() {
  const i = roster.findIndex((c) => c.id === profile);
  if (i < 0 || (CLOUD && !ready)) return;
  const s = state.settings, b = s.body || {};
  const next = { id: profile, name: s.name || roster[i].name, type: b.type || '', goal: b.goal || '', start: s.start };
  if (Object.keys(next).every((k) => next[k] === roster[i][k])) return;
  roster[i] = next;
  writeRoster();
}
const baseSave = save;
save = function () { baseSave(); syncRoster(); };

// ---- Switching between people ----
const keyFor = (id) => (id ? `gym90.v1.c.${id}` : 'gym90.v1');
function connect(db, uid) {
  store = db;
  userPath = 'data/users/' + uid;
  rootCol = db.collection(userPath);
  rootCol.doc('clients').onSnapshot((doc) => {
    if (doc.metadata?.fromCache && !doc.exists) return;
    if (doc.exists) roster = JSON.parse(JSON.stringify(doc.data().list || []));
    rosterReady = true;
    renderSoon();
  }, () => say('Your client list could not be loaded.'));
  openProfile(profile);
}
function openProfile(id, init) {
  if (typeof unsubscribe === 'function') unsubscribe();
  profile = id;
  pending = init || null;
  ready = false;
  clearTimeout(timer);
  clearTimeout(retry);
  for (const key of Object.keys(saved)) delete saved[key];
  busy.clear();
  state = defaults();
  date = today();
  const mine = id ? store.collection(`${userPath}/clients/${id}`) : rootCol;
  col = mine;
  status('Loading…');
  render();
  unsubscribe = mine.onSnapshot((snap) => { if (col === mine) receive(snap); },
    () => { status(''); $('#view').innerHTML = '<section class="card"><p>This data could not be loaded. Close the page and open it again.</p></section>'; });
}
if (CLOUD) {
  const baseReceive = receive;
  receive = function (snap) {
    baseReceive(snap);
    if (!ready) return;
    status(busy.size ? 'Saving…' : 'Saved');
    if (!pending) return;
    pending();
    pending = null;
    save();
    render();
  };
}
// Leave only once everything on screen is stored, so nothing lands on the wrong person.
function whenSaved(then, tries = 0) {
  if (!ready) return then();
  flush();
  const waiting = busy.size || Object.entries(docs()).some(([id, body]) => canon(body) !== saved[id]);
  if (!waiting) return then();
  if (tries > 25) return say('Still saving. Check your connection, then try again.');
  setTimeout(() => whenSaved(then, tries + 1), 200);
}
function goTo(id, init) {
  if (CLOUD) return whenSaved(() => openProfile(id, init));
  save();
  profile = id;
  KEY = keyFor(id);
  localStorage.setItem('gym90.active', id);
  state = load();
  date = today();
  if (init) init();
  save();
  render();
}
async function deleteClient(id) {
  try {
    if (CLOUD) {
      const theirs = store.collection(`${userPath}/clients/${id}`);
      const list = await theirs.get();
      await Promise.all(list.docs.map((doc) => theirs.doc(doc.id).delete()));
    } else localStorage.removeItem(keyFor(id));
  } catch { return say('Could not delete. Check your connection and try again.'); }
  roster = roster.filter((c) => c.id !== id);
  writeRoster();
  render();
}

// ---- Screens ----
const pick = (label, key, list, value) => `<label>${label}<select data-body="${key}">${options(list, value || 'Not set')}</select></label>`;
const entry = (label, key, value) => `<label>${label}<input type="number" inputmode="decimal" min="0" step="any" data-body="${key}" value="${esc(value)}"></label>`;

function clientsCard() {
  const row = (id, name, type, goal, start) => {
    const n = start ? Math.round((parse(today()) - parse(start)) / 864e5) + 1 : 0;
    return `<tr><td><b>${esc(name)}</b></td><td>${esc(type || '–')}</td><td>${esc(goal || '–')}</td><td>${n > 0 && n <= 90 ? `${n} / 90` : '–'}</td>
      <td>${id === profile ? '<span class="muted">Open now</span>' : `<button data-act="openclient" data-id="${esc(id)}">Open</button>${id ? ` <button data-act="delclient" data-id="${esc(id)}">Delete</button>` : ''}`}</td></tr>`;
  };
  const mine = profile ? '' : state.settings.body || {};
  return `<section class="card"><h2>Clients</h2>
    <div class="tablewrap"><table><tr><th>Name</th><th>Body type</th><th>Goal</th><th>Day</th><th></th></tr>
    ${row('', 'Me (my own tracker)', mine.type, mine.goal, profile ? '' : state.settings.start)}
    ${roster.map((c) => row(c.id, c.name, c.type, c.goal, c.start)).join('')}</table></div>
    <h2>Add a client</h2>
    <div class="fields"><label>Client name<input id="newname"></label><label>Body type<select id="newtype">${options(BODY_TYPES)}</select></label>
    <label>Goal<select id="newgoal">${options(GOALS)}</select></label></div>
    <p><button class="primary" data-act="addclient">Add client</button></p>
    <p class="muted">Only you see this list. Clients cannot see their plan from their own phone.</p></section>`;
}
function bodyCard() {
  const b = state.settings.body || {};
  return `<section class="card"><h2>Body profile &middot; ${esc(clientName())}</h2><div class="fields">
    ${pick('Body type', 'type', BODY_TYPES, b.type)}${pick('Goal', 'goal', GOALS, b.goal)}${pick('Gender', 'gender', GENDERS, b.gender)}
    ${entry('Age', 'age', b.age)}${entry('Height (cm)', 'height', b.height)}${entry('Starting weight (kg)', 'weight', b.weight)}</div>
    <label>Notes (injuries, health, food preferences)<textarea rows="2" data-body="notes">${esc(b.notes)}</textarea></label></section>`;
}
function planCards() {
  const p = plan(), s = state.settings;
  const days = SPLITS.filter((x) => x !== 'Rest');
  const cell = (key, at, value, label, type = 'number') => `<input type="${type}" ${type === 'number' ? 'min="0.25" step="any"' : ''} ${key}="${at}" value="${esc(value)}" aria-label="${label}">`;
  const exercises = SPLITS.flatMap((split) => (p.workout[split] || []).map((e, i) => {
    const at = `data-split="${esc(split)}" data-i="${i}"`;
    return `<tr><td><select data-pe="day" ${at} aria-label="Workout day">${options(days, split)}</select></td>
      <td><input data-pe="name" ${at} value="${esc(e.name)}" aria-label="Exercise name"></td>
      <td><input type="number" min="1" data-pe="sets" ${at} value="${esc(e.sets)}" aria-label="Rounds"></td>
      <td><input type="number" min="1" data-pe="reps" ${at} value="${esc(e.reps)}" aria-label="Reps"></td>
      <td><button data-act="delplanex" ${at} aria-label="Remove ${esc(e.name)}">&times;</button></td></tr>`; })).join('');
  const sum = (k) => round(p.diet.reduce((t, f) => t + num(f[k]) * num(f.qty), 0));
  const names = foodList().map((f) => f[0]);
  const foods = p.diet.map((f, i) => `<tr><td><select data-pf="meal" data-i="${i}" aria-label="Meal">${options(MEALS, f.meal)}</select></td>
    <td><select data-pf="name" data-i="${i}" aria-label="Food">${options(names.includes(f.name) ? names : [f.name, ...names], f.name)}</select></td>
    <td><input type="number" min="0.25" step="0.25" data-pf="qty" data-i="${i}" value="${esc(f.qty)}" aria-label="Servings"></td>
    <td>${Math.round(f.kcal * f.qty)}</td><td>${round(f.p * f.qty)} g</td><td><button data-act="delplanfood" data-i="${i}" aria-label="Remove ${esc(f.name)}">&times;</button></td></tr>`).join('');
  return `<section class="card"><h2>Workout plan &middot; ${esc(clientName())}</h2>
      <div class="fields"><label>Workout day<select id="psplit">${options(SPLITS.filter((x) => x !== 'Rest'), planSplit)}</select></label>
      <label>Exercise<select id="pex">${exerciseOptions(planSplit)}</select></label><label>Not in the list?<input id="pcustom" placeholder="Type a new one"></label>
      <label>Rounds<input type="number" id="psets" min="1" value="3"></label><label>Reps<input type="number" id="preps" min="1" value="10"></label></div>
      <p><button class="primary" data-act="addplanex">Add to workout plan</button></p>
      <div class="tablewrap"><table><tr><th>Day</th><th>Exercise</th><th>Rounds</th><th>Reps</th><th></th></tr>${exercises || '<tr><td colspan="5" class="muted">No exercises planned yet.</td></tr>'}</table></div></section>
    <section class="card"><h2>Diet plan &middot; ${esc(clientName())}</h2>
      <div class="fields"><label>Meal<select id="pmeal">${options(MEALS)}</select></label>
      <label>Food<select id="pfood">${foodList().map((f, i) => `<option value="${i}">${esc(f[0])}</option>`).join('')}</select></label>
      <label>Servings<input type="number" id="pqty" value="1" min="0.25" step="0.25"></label></div>
      <p><button class="primary" data-act="addplanfood">Add to diet plan</button></p>
      <div class="tablewrap"><table><tr><th>Meal</th><th>Food</th><th>Servings</th><th>kcal</th><th>Protein</th><th></th></tr>${foods || '<tr><td colspan="6" class="muted">No food planned yet.</td></tr>'}</table></div>
      <p class="muted">Plan total: ${Math.round(sum('kcal'))} of ${esc(s.kcal)} kcal, ${sum('p')} of ${esc(s.protein)} g protein.</p>
      <h2>Start this plan again</h2>
      <p class="muted">Clears the workout plan and diet plan, and puts the weekly plan and targets back to default. Logged days are kept.</p>
      <button data-act="resetplan">Reset plan</button></section>`;
}
function plannedWorkout() {
  const type = peek(date).type, list = plan().workout[type] || [];
  if (!list.length) return '';
  const done = peek(date).exercises;
  return `<section class="card"><h2>Planned today &middot; ${esc(type)}</h2>${list.map((e, i) =>
    `<div class="split"><span>${done.some((d) => d.name === e.name) ? '&#10003; ' : ''}${esc(e.name)} <span class="muted">${esc(e.sets)} &times; ${esc(e.reps)}</span></span><button data-act="planlog" data-i="${i}">Log it</button></div>`).join('')}</section>`;
}
const eaten = (f) => peek(date).meals.some((m) => m.meal === f.meal && m.name === f.name);
function plannedFood() {
  const list = plan().diet;
  if (!list.length) return '';
  return `<section class="card"><h2>Diet plan for today</h2>${list.map((f, i) =>
    `<div class="split"><span>${esc(f.meal)}: ${esc(f.name)} <span class="muted">&times; ${esc(f.qty)}</span></span>${eaten(f) ? '<span class="muted">&#10003; Added</span>' : `<button data-act="planfood" data-i="${i}">Add</button>`}</div>`).join('')}
    <p><button data-act="planfoodall">Add all planned food</button></p></section>`;
}
const baseViews = { ...VIEWS };
VIEWS.settings = () => clientsCard() + bodyCard() + planCards() + baseViews.settings().replace('<label>Your name<', () => (profile ? '<label>Client name<' : '<label>Your name<'));
VIEWS.workout = () => plannedWorkout() + baseViews.workout();
VIEWS.diet = () => plannedFood() + baseViews.diet();

function drawWho() {
  document.querySelector('#who').innerHTML = roster.length ? `<label>Tracking <select id="whosel"><option value="">Me (my own tracker)</option>${roster.map((c) =>
    `<option value="${esc(c.id)}"${c.id === profile ? ' selected' : ''}>Client: ${esc(c.name)}</option>`).join('')}</select></label> <button data-tab="settings">Edit details</button>` : '';
}
const baseRender = render;
render = function () { baseRender(); drawWho(); };

// ---- Buttons ----
Object.assign(ACTIONS, {
  addclient: () => {
    const name = $('#newname').value.trim(), type = $('#newtype').value, goal = $('#newgoal').value;
    if (!name) { $('#newname').focus(); return false; }
    if (!rosterReady) { say('Still loading your client list. Try again in a moment.'); return false; }
    const id = 'c' + Date.now().toString(36);
    const body = { type: type === 'Not set' ? '' : type, goal: goal === 'Not set' ? '' : goal };
    roster.push({ id, name, ...body, start: today() });
    writeRoster();
    goTo(id, () => { Object.assign(state.settings, { name, start: today(), body }); });
    return false;
  },
  openclient: (b) => { goTo(b.dataset.id); return false; },
  delclient: (b) => {
    const client = roster.find((c) => c.id === b.dataset.id);
    if (ask(b, `Permanently delete ${client.name} and everything logged for them?`)) deleteClient(client.id);
    return false;
  },
  addplanex: () => {
    const name = $('#pcustom').value.trim() || $('#pex').value;
    if (!name) { $('#pex').focus(); return false; }
    if (!Object.values(EXERCISES).flat().includes(name) && !state.exercises.includes(name)) state.exercises.push(name);
    const workout = plan().workout;
    setPlan({ workout: { ...workout, [planSplit]: [...(workout[planSplit] || []), { name, sets: num($('#psets').value) || 3, reps: num($('#preps').value) || 10 }] } });
  },
  delplanex: (b) => {
    const workout = plan().workout, split = b.dataset.split;
    setPlan({ workout: { ...workout, [split]: workout[split].filter((_, i) => i !== num(b.dataset.i)) } });
  },
  addplanfood: () => {
    const [name, kcal, p, c, f] = foodList()[$('#pfood').value], qty = num($('#pqty').value);
    if (qty <= 0) { $('#pqty').focus(); return false; }
    setPlan({ diet: [...plan().diet, { meal: $('#pmeal').value, name, qty, kcal, p, c, f }] });
  },
  delplanfood: (b) => { setPlan({ diet: plan().diet.filter((_, i) => i !== num(b.dataset.i)) }); },
  resetplan: (b) => {
    if (!ask(b, `Reset the workout plan, diet plan and targets for ${clientName()}?`)) return false;
    const { week, kcal, protein, carbs, fat, water } = defaults().settings;
    Object.assign(state.settings, { week, kcal, protein, carbs, fat, water, plan: { workout: {}, diet: [] } });
  },
  // fill the entry form from the plan; "return false" keeps it on screen
  planlog: (b) => {
    const item = plan().workout[peek(date).type][b.dataset.i], list = $('#exname');
    list.value = item.name;
    $('#excustom').value = list.value === item.name ? '' : item.name;
    const prev = lastSession(item.name);
    $('#rounds').innerHTML = Array.from({ length: num(item.sets) || 3 }, (_, i) => roundRow(i + 1, { w: prev?.sets[i]?.w, r: item.reps })).join('');
    $('#lasttime').innerHTML = lastText(prev);
    list.scrollIntoView({ block: 'center' });
    return false;
  },
  planfood: (b) => { day().meals.push({ ...plan().diet[b.dataset.i] }); },
  planfoodall: () => { day().meals.push(...plan().diet.filter((f) => !eaten(f)).map((f) => ({ ...f }))); },
});

document.addEventListener('input', (e) => {
  const key = e.target.dataset.body;
  if (!key || (CLOUD && !ready)) return;
  state.settings.body = { ...state.settings.body, [key]: e.target.value === 'Not set' ? '' : e.target.value };
  save();
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'whosel') goTo(e.target.value);
  else if (e.target.id === 'psplit') { planSplit = e.target.value; $('#pex').innerHTML = exerciseOptions(planSplit); }
});

// Changes made directly in the plan tables
document.addEventListener('change', (e) => {
  const el = e.target, { pe, pf, split } = el.dataset, i = num(el.dataset.i), value = el.value.trim();
  if ((!pe && !pf) || (CLOUD && !ready)) return;
  const redraw = () => (CLOUD ? renderSoon() : render());
  if (!value || (['sets', 'reps', 'qty'].includes(pe || pf) && num(value) <= 0)) return void setTimeout(redraw, 200); // put the old value back
  if (pe) {
    const workout = { ...plan().workout }, list = workout[split].map((x) => ({ ...x }));
    if (pe === 'day') {
      const [moved] = list.splice(i, 1);
      workout[value] = [...(workout[value] || []), moved];
    } else list[i][pe] = pe === 'name' ? value : num(value);
    if (pe === 'name' && !Object.values(EXERCISES).flat().includes(value) && !state.exercises.includes(value)) state.exercises.push(value);
    setPlan({ workout: { ...workout, [split]: list } });
  } else {
    const diet = plan().diet.map((x) => ({ ...x }));
    if (pf === 'name') {
      const food = foodList().find((f) => f[0] === value);
      if (food) { const [name, kcal, p, c, f] = food; Object.assign(diet[i], { name, kcal, p, c, f }); }
    } else diet[i][pf] = pf === 'qty' ? num(value) : value;
    setPlan({ diet });
  }
  save();
  if (pe === 'day' || pf) setTimeout(redraw, 200); // totals and order change
});

if (CLOUD) {
  window.claude?.hot?.snapshot(() => ({ date, tab, profile }));
  const boot = (data) => { if (data?.date) { date = data.date; tab = data.tab; profile = data.profile || ''; } start(); };
  window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data);
} else render();
