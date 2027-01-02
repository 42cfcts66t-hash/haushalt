const db = supabase.createClient('https://vdjpbjfmdqzpiohjvqxz.supabase.co', 'sb_publishable_1awG_xvHd8ekU2sGUMByow_CkZVsvEk');
const $ = id => document.getElementById(id);
const show = id => ['login', 'reg', 'who', 'app'].forEach(x => $(x).hidden = x !== id);
const fail = e => { $('msg').textContent = e ? 'Fehler: ' + e.message : ''; return !!e; };
let me, members = [], tasks = [], current, channel;
const iso = d => d.toLocaleDateString('sv-SE');
const de = d => new Date(d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' });
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const nameOf = id => members.find(m => m.id === id)?.display_name;
const who = t => t.assignee_type === 'both' ? 'Beide' : nameOf(t.assignee_member_id) || 'Nicht zugewiesen';
const rank = { urgent: 0, normal: 1, low: 2 };

function group(t) {
  if (t.status === 'completed') return 'Erledigt';
  if (!t.next_due_date) return t.suggested_due_date ? 'Termin bestätigen' : 'Ohne Termin';
  const today = iso(new Date());
  if (t.next_due_date < today) return 'Überfällig';
  if (t.next_due_date === today) return 'Heute';
  return t.next_due_date <= iso(new Date(Date.now() + 7 * 864e5)) ? 'Nächste 7 Tage' : 'Später';
}
const SYMBOLS = [['staubsaugerfilter|flusensieb|spülersieb|dunstabzug', '⚙️'], ['wocheneinkauf|einkauf', '🛒'], ['essensplan|wochenplan', '📝'], ['winterreifen|reifen', '🛞'], ['auto\\b|tanken', '🚗'], ['weihnacht', '🎄'], ['geschenk', '🎁'], ['rauchmelder', '🚨'], ['router|update', '📶'], ['foto', '📷'], ['passw', '🔑'], ['steuer|beleg', '🧾'], ['rechnung|budget|finanz', '💶'], ['vertr|versicher|unterlagen|post\\b|post und', '📄'], ['daten sichern|haushaltsdaten|backup', '💾'], ['apotheke|medikament', '💊'], ['toilettenpapier', '🧻'], ['getränk', '🥤'], ['drogerie|putzmittel|waschmittel', '🧴'], ['klarspüler|spülmaschinensalz', '🧂'], ['batterie', '🔋'], ['elektroschrott', '🔌'], ['sperrmüll', '🛋️'], ['altglas', '🍾'], ['pfand|gelbe|verpackung', '♻️'], ['papier', '📦'], ['bio', '🍂'], ['müll', '🗑️'], ['gieß', '💧'], ['düng|umtopf|pflanz|balkonkästen|verblüht|blume', '🪴'], ['schädling', '🐛'], ['insekt|spinn', '🕸️'], ['winterfest', '❄️'], ['frühlingsfit|frühjahr', '🌷'], ['ablauf|abfluss', '🚰'], ['balkonmöbel', '🪑'], ['balkon', '🌿'], ['kaffee', '☕'], ['wasserkocher', '🫖'], ['duschkopf', '🚿'], ['insekt', '🦟'], ['vorhäng', '🪟'], ['zahnbürste', '🪥'], ['duschkopf|entkalk', '🫧'], ['toilette|wc\\b', '🚽'], ['waschbecken|spüle reinigen', '🚰'], ['badewanne', '🛁'], ['dusch', '🚿'], ['spiegel', '🪞'], ['fliesen|silikon|fugen', '🧱'], ['badschrank', '🧴'], ['badematte', '🛁'], ['bettwäsche|matratze|schlafzimmer', '🛏️'], ['bügel', '👔'], ['schuh', '👟'], ['jacke|winterkleidung', '🧥'], ['sommerkleidung|kleiderschrank', '👕'], ['handtuch|handtücher', '🧖'], ['kissen|decken waschen', '🛌'], ['wäsche zusammen', '🧦'], ['waschmaschine', '🫧'], ['wäsche|waschen', '🧺'], ['geschirr|küche aufräumen', '🍽️'], ['arbeitsfläche', '🧽'], ['herd|kochen', '🍳'], ['backofen|backen', '🥧'], ['mikrowelle', '♨️'], ['gefrier', '🧊'], ['kühlschrank', '❄️'], ['wasserkocher', '🫖'], ['kaffee', '☕'], ['lebensmittel|vorrat', '🥫'], ['küchenschr', '🗄️'], ['fenster', '🪟'], ['tür', '🚪'], ['lichtschalter|lampe', '💡'], ['heizkörper', '🌡️'], ['lüften|ventilator', '🌬️'], ['teppich|sofa', '🛋️'], ['vorhäng', '🪟'], ['keller', '📦'], ['flur', '🚪'], ['wohnzimmer|aufräumen', '🧺'], ['fußleiste|staub wischen', '🪶'], ['saug|staub', '🧹'], ['fegen', '🧹'], ['wisch|boden', '🪣'], ['filter|wartung|reparier', '🔧']];
const sym = title => SYMBOLS.find(([re]) => new RegExp(re, 'i').test(title))?.[1] || '✅';
function card(t) {
  const g = group(t), c = el('div', '', 'card task' + (g === 'Überfällig' ? ' late' : ''));
  const box = el('div');
  box.append(el('strong', (t.icon || sym(t.title)) + ' ' + (t.priority === 'urgent' ? '❗ ' : '') + t.title),
    el('small', [t.next_due_date ? 'Fällig ' + de(t.next_due_date) : t.suggested_due_date ? 'Vorschlag ' + de(t.suggested_due_date) : 'Ohne Termin', who(t)].join(' · ')),
    el('small', t.last_completed_at ? 'Zuletzt ' + de(t.last_completed_at) + (nameOf(t.last_completed_by) ? ' von ' + nameOf(t.last_completed_by) : '') : 'Noch nie erledigt'));
  box.onclick = () => openEdit(t);
  c.append(box);
  if (t.status === 'active') {
    const side = el('div', '', 'side');
    if (t.suggested_due_date) { const p = el('button', 'Termin', 'ghost'); p.onclick = () => openSuggest(t); side.append(p); }
    const b = el('button', 'Erledigt'); b.onclick = () => openDone(t); side.append(b);
    c.append(side);
  }
  return c;
}
// feste Elemente der Übersicht: werden verschoben oder versteckt, nie entfernt
const FIXED = { tiles: 'tiles', plan: 'openPlan', trash: 'trash', weather: 'weather', meals: 'mealsHome', light: 'lightHome', vouchers: 'voucherHome' };
const BLOCKS = { tiles: 'Zähler', plan: 'Woche planen und Urlaub', trash: 'Müllabholung', weather: 'Wetter', meals: 'Essensplan', light: 'Licht', vouchers: 'Pinnwand', hints: 'Hinweise und Vorschläge', chart: 'Verlauf', activity: 'Letzte Aktivität', late: 'Überfällig', today: 'Heute', confirm: 'Termin bestätigen', week: 'Nächste 7 Tage', cal: 'Diese Woche', stats: 'Statistik' };
let layout = Object.keys(BLOCKS).map(id => ({ id, on: true })), cats = [], done = [], cursor = new Date(), picked = iso(new Date()), weekly = false;
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const monday = d => addDays(d, -((d.getDay() + 6) % 7));

const isLate = t => t.status === 'active' && !!t.next_due_date && t.next_due_date < iso(new Date());
function filtered() {
  const q = $('search').value.toLowerCase(), p = $('fwho').value, c = $('fcat').value;
  const st = $('fstate').value;
  return tasks.filter(t => (!st || (st === 'late' ? isLate(t) : t.status === 'active' && !isLate(t))) && t.title.toLowerCase().includes(q) && (!c || t.category_id == c) &&
    (!p || (p === 'none' ? t.assignee_type === 'unassigned' : t.assignee_type === 'both' || t.assignee_member_id === p)));
}
function dayButton(d, dim) {
  const key = iso(d), b = el('button', String(d.getDate()), 'day' + (key === picked ? ' sel' : '') + (dim ? ' dim' : ''));
  const due = tasks.some(t => t.status === 'active' && t.next_due_date === key);
  const did = done.some(c => iso(new Date(c.completed_at)) === key);
  b.append(el('i', (due ? '●' : '') + (did ? '✓' : '') + (meals.some(m => m.planned === key) ? '🍲' : '') , due && key < iso(new Date()) ? 'red' : ''));
  const bins = el('span', '', 'bins');
  bins.append(...pickups.filter(p => p.day === key).map(p => dot(p.title)));
  b.append(bins);
  const gone = onVacation(key), stripes = el('span', '', 'vac');
  stripes.append(...gone.map(a => { const x = el('i'); x.style.background = personColor(a.member_id); x.title = nameOf(a.member_id) + ' im Urlaub'; return x; }));
  b.append(stripes);
  b.onclick = () => { picked = key; renderCalendar(); go('calendar'); };
  return b;
}
function weekRow(start) {
  const g = el('div', '', 'grid');
  for (let i = 0; i < 7; i++) g.append(dayButton(addDays(start, i)));
  return g;
}
function renderCalendar() {
  const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const start = monday(weekly ? cursor : first);
  const count = weekly ? 7 : Math.ceil(((first.getDay() + 6) % 7 + new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate()) / 7) * 7;
  $('month').textContent = cursor.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
  $('mode').textContent = weekly ? 'Zur Monatsansicht' : 'Zur Wochenansicht';
  const g = el('div', '', 'grid');
  g.append(...['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(x => el('small', x)));
  for (let i = 0; i < count; i++) { const d = addDays(start, i); g.append(dayButton(d, !weekly && d.getMonth() !== cursor.getMonth())); }
  $('grid').replaceChildren(g);
  $('legend').replaceChildren(...['Restmüll', 'Gelbe Tonne', 'Papier'].map(t => binLine(t, t)), ...members.map(m => { const r = el('div', '', 'binline'), x = el('i', '', 'key'); x.style.background = personColor(m.id); r.append(x, el('span', 'Urlaub ' + m.display_name)); return r; }));
  const due = tasks.filter(t => t.status === 'active' && t.next_due_date === picked).map(card);
  const did = done.filter(c => iso(new Date(c.completed_at)) === picked).map(c =>
    el('div', '✓ ' + (tasks.find(t => t.id === c.task_id)?.title || 'Archivierte Aufgabe') + ' · ' + (nameOf(c.completed_by) || 'nicht angegeben'), 'card'));
  did.push(...pickups.filter(p => p.day === picked).map(p => { const c = el('div', '', 'card'); c.append(binLine(p.title, p.title + ' wird abgeholt')); return c; }));
  did.push(...onVacation(picked).map(a => el('div', '✈️ ' + nameOf(a.member_id) + ' ist im Urlaub', 'card')));
  did.push(...meals.filter(m => m.planned === picked).map(m => el('div', '🍲 ' + m.name, 'card')));
  $('dayList').replaceChildren(el('h2', de(picked + 'T12:00')), ...(due.length + did.length ? [...due, ...did] : [el('div', 'Keine Einträge.', 'card')]));
}
// Verlauf als weiche Linie über 8 Wochen
function chartCard() {
  const v = [...Array(8)].map((_, i) => done.filter(c => Math.floor((Date.now() - new Date(c.completed_at)) / 6048e5) === 7 - i).length);
  const max = Math.max(1, ...v), pt = v.map((n, i) => [10 + i * 300 / 7, 100 - 80 * n / max]);
  const line = pt.map((p, i) => i ? `C${(pt[i - 1][0] + p[0]) / 2} ${pt[i - 1][1]} ${(pt[i - 1][0] + p[0]) / 2} ${p[1]} ${p[0]} ${p[1]}` : `M${p[0]} ${p[1]}`).join('');
  const c = el('div', '', 'card');
  c.innerHTML = `<strong>Erledigungen</strong><small>Letzte 8 Wochen</small><svg class="spark" viewBox="0 0 320 112"><path class="area" d="${line}L310 110L10 110Z"/><path class="line" d="${line}"/>${pt.map((p, i) => `<text x="${p[0]}" y="${p[1] - 7}">${v[i] || ''}</text>`).join('')}</svg>`;
  return c;
}
function activityCard() {
  const c = el('div', '', 'card');
  c.append(el('strong', 'Letzte Aktivität'), ...(done.length ? done.slice(0, 5).map(d => { const r = el('div', '', 'act'); r.append(el('span', de(d.completed_at)), el('span', titleOf(d)), el('small', nameOf(d.completed_by) || '–')); return r; }) : [el('small', 'Noch nichts erledigt.')]));
  return c;
}
let aiHints = [];
const median = a => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
function hintsCard() {
  const c = el('div', '', 'card');
  c.append(el('strong', '✨ Hinweise und Vorschläge'), el('small', 'Geändert wird nur, was du übernimmst'));
  const add = (level, title, note, run) => {
    const r = el('div', '', 'hint'), head = el('div');
    head.append(el('strong', title), el('span', level, 'badge ' + level));
    r.append(head, el('small', note));
    if (run) { const b = el('button', 'Übernehmen', 'ghost'); b.onclick = async () => { b.disabled = true; if (!fail((await run()).error)) loadTasks(); }; r.append(b); }
    c.append(r);
  };
  const late = tasks.filter(isLate);
  if (late.length) add('Hoch', late.length + ' überfällig', late.slice(0, 3).map(t => t.title).join(', '));
  const soon = pantry.filter(p => p.expires && p.expires <= iso(addDays(new Date(), 3)));
  if (soon.length) add('Hoch', 'Bald verbrauchen', soon.map(p => p.name).join(', '));
  const due = vouchers.filter(v => !v.used && v.expires && v.expires >= iso(new Date()) && v.expires <= iso(addDays(new Date(), 30)));
  if (due.length) add('Mittel', 'Gutscheine laufen ab', due.map(v => v.name + ' (' + de(v.expires + 'T12:00') + ')').join(', '));
  const bins = pickups.filter(p => p.day === iso(addDays(new Date(), 1)));
  if (bins.length) add('Mittel', 'Morgen Müllabfuhr', bins.map(p => p.title).join(', '));
  for (const t of tasks.filter(t => t.status === 'active')) {
    const times = done.filter(d => d.task_id === t.id).map(d => +new Date(d.completed_at)).sort((a, b) => a - b);
    const real = times.length > 2 ? Math.round(median(times.slice(1).map((x, i) => (x - times[i]) / 864e5))) : 0;
    if (real > 0 && t.interval_days && Math.abs(real - t.interval_days) >= Math.max(1, t.interval_days * 0.2))
      add('Tipp', t.title + ': alle ' + real + ' Tage', 'Geplant sind ' + t.interval_days + ', tatsächlich eher ' + real + '.', () => db.from('tasks').update({ interval_days: real }).eq('id', t.id));
    else if (!t.next_due_date && t.interval_days) {
      const date = t.suggested_due_date || iso(addDays(new Date(), t.interval_days));
      add('Tipp', t.title + ': Termin ' + de(date + 'T12:00'), 'Noch ohne Fälligkeit.', () => db.rpc('set_due_date', { p_task: t.id, p_date: date, p_source: t.manual_due_lock ? 'manual' : 'suggestion_accepted' }));
    }
  }
  for (const [t, days] of aiHints) if (!tasks.find(x => x.id === t.id)?.interval_days) add('KI', t.title + ': alle ' + days + ' Tage', 'Vorschlag der KI.', () => db.from('tasks').update({ interval_days: days }).eq('id', t.id));
  const open = tasks.filter(t => t.status === 'active' && !t.interval_days && t.task_type === 'recurring');
  if (open.length) {
    const b = el('button', 'KI-Intervalle für ' + open.length + ' Aufgaben holen', 'ghost');
    b.onclick = async () => {
      b.disabled = true;
      try {
        const reply = await askAI('Schlage je Haushaltsaufgabe ein übliches Intervall in Tagen vor. Nutze keine Werkzeuge. Nur Zeilen "Nummer: Tage".\n' + open.slice(0, 20).map((t, i) => (i + 1) + '. ' + t.title).join('\n'));
        aiHints = [...reply.matchAll(/^\s*(\d+)\s*[:.)]\s*(\d+)/gm)].filter(x => open[x[1] - 1] && x[2] > 0).map(x => [open[x[1] - 1], Number(x[2])]);
        renderHome();
      } catch (e) { b.textContent = e.message; }
    };
    c.append(b);
  }
  if (c.children.length === 2) c.append(el('small', 'Alles im Griff.'));
  return c;
}
// Govee-Licht über die Serverfunktion, der Schlüssel bleibt dort
async function govee(body) {
  const { data, error } = await db.functions.invoke('smooth-function', { body: { action: 'govee', ...body } });
  if (error || data?.error) throw new Error(error?.message || data.error);
  return data;
}
async function loadLight() {
  const card = el('div', '', 'card'), note = el('small');
  card.append(el('strong', '💡 Licht'), note);
  $('lightHome').replaceChildren(card);
  try {
    const { devices } = await govee({});
    if (!devices?.length) throw new Error('Noch nicht eingerichtet (GOVEE_KEY und Funktion aktualisieren).');
    // Gruppen aus der Govee-App auslassen, sonst würde doppelt geschaltet
    const lamps = devices.filter(d => /^H/i.test(d.sku));
    const targets = lamps.length > 1 ? [{ name: 'Alle Lampen (' + lamps.length + ')', all: lamps }] : (lamps.length ? lamps : devices).map(d => ({ name: d.name, all: [d] }));
    for (const d of targets) {
      const send = async (what, value) => {
        note.textContent = 'Sende …';
        const need = { power: 'powerSwitch', brightness: 'brightness', color: 'colorRgb' }[what];
        const results = await Promise.allSettled(d.all.map(l => l.can && !l.can.includes(need) ? Promise.reject(new Error('Lampe meldet diese Funktion nicht. Sie kann: ' + l.can.join(', '))) : govee({ device: l.device, sku: l.sku, what, value })));
        const bad = results.findIndex(r => r.status === 'rejected');
        note.textContent = bad < 0 ? 'Gesendet ✓' : d.all[bad].name + ': ' + results[bad].reason.message;
      };
      const row = el('div', '', 'row'), on = el('button', 'An'), off = el('button', 'Aus', 'ghost'), dim = el('input'), colors = el('div', '', 'row');
      on.onclick = () => send('power', 1); off.onclick = () => send('power', 0);
      dim.type = 'range'; dim.min = 1; dim.max = 100; dim.value = 60; dim.setAttribute('aria-label', 'Helligkeit'); dim.onchange = () => send('brightness', Number(dim.value));
      colors.append(...['#ffb46b', '#ffffff', '#ff3b30', '#34c759', '#0a84ff', '#bf5af2'].map(hex => { const b = el('button', '', 'swatch'); b.style.background = hex; b.setAttribute('aria-label', 'Farbe ' + hex); b.onclick = () => send('color', parseInt(hex.slice(1), 16)); return b; }));
      row.append(el('span', d.name), on, off);
      card.append(row, dim, colors);
    }
  } catch (e) { note.textContent = e.message; }
}
function renderHome() {
  $('open').textContent = tasks.filter(isLate).length;
  $('planned').textContent = tasks.filter(t => t.status === 'active' && !isLate(t)).length;
  $('due0').textContent = tasks.filter(t => group(t) === 'Heute').length;
  const now = Date.now(), inDays = (a, b) => done.filter(c => { const d = (now - new Date(c.completed_at)) / 864e5; return d >= a && d < b; }).length;
  const cur = inDays(0, 7), before = inDays(7, 14);
  $('week7').textContent = cur;
  $('trend').textContent = (cur >= before ? '↗ +' : '↘ ') + (cur - before) + ' zur Vorwoche';
  $('trend').className = cur >= before ? 'up' : 'down';
  const nodes = layout.flatMap(b => {
    if (FIXED[b.id]) { const e = $(FIXED[b.id]); e.hidden = !b.on; return [e]; }
    if (!b.on) return [];
    if (b.id === 'chart') return [chartCard()];
    if (b.id === 'activity') return [activityCard()];
    if (b.id === 'hints') return [hintsCard()];
    if (b.id === 'cal') return [el('h2', BLOCKS.cal), weekRow(monday(new Date()))];
    if (b.id === 'stats') {
      const c = el('button', 'Statistik ansehen', 'ghost');
      c.onclick = () => { go('stats'); view(true); };
      return [el('h2', BLOCKS.stats), c];
    }
    const items = tasks.filter(t => group(t) === BLOCKS[b.id]);
    return items.length ? [el('h2', BLOCKS[b.id]), ...items.map(card)] : [];
  });
  $('today').replaceChildren(...nodes);
}
function renderLayout() {
  $('layout').replaceChildren(...layout.map((b, i) => {
    const r = el('div', '', 'row'), box = el('input'), label = el('span', BLOCKS[b.id]), up = el('button', '↑', 'ghost');
    box.type = 'checkbox'; box.checked = b.on; box.setAttribute('aria-label', BLOCKS[b.id]);
    box.onchange = () => { b.on = box.checked; saveLayout(); };
    up.disabled = !i; up.onclick = () => { [layout[i - 1], layout[i]] = [layout[i], layout[i - 1]]; saveLayout(); };
    r.append(box, label, up);
    return r;
  }));
}
async function saveLayout() {
  renderLayout(); renderHome();
  const { error } = await db.from('user_layouts').upsert({ user_id: me.user_id, layout });
  fail(error);
}
function render(target, groups, source = tasks) {
  const nodes = groups.flatMap(g => {
    const items = source.filter(t => group(t) === g).sort((a, b) => target === 'list' && $('tsort').value === 'name' ? a.title.localeCompare(b.title, 'de') : (a.next_due_date || '').localeCompare(b.next_due_date || '') || rank[a.priority] - rank[b.priority]);
    return items.length ? [el('h2', g), ...items.map(card)] : [];
  });
  $(target).replaceChildren(...(nodes.length ? nodes : [el('div', 'Nichts offen.', 'card')]));
}
function options(select, list, value) {
  $(select).replaceChildren(...list.map(([v, l]) => new Option(l, v)));
  $(select).value = value;
}
async function openEdit(t) {
  current = t;
  $('head').textContent = t ? 'Aufgabe bearbeiten' : 'Neue Aufgabe';
  $('title').value = t?.title || '';
  $('cat').value = t?.category_id || '';
  $('type').value = t?.task_type || 'recurring';
  $('prio').value = t?.priority || 'normal';
  options('assignee', [['', 'Nicht zugewiesen'], ['both', 'Beide'], ...members.map(m => [m.id, m.display_name])],
    t?.assignee_type === 'both' ? 'both' : t?.assignee_member_id || '');
  $('days').value = t?.interval_days || '';
  $('due').value = t?.next_due_date || '';
  $('archive').hidden = !t;
  $('history').replaceChildren();
  $('edit').showModal();
  if (!t) return;
  const [c, d] = await Promise.all([
    db.from('task_completions').select('*').eq('task_id', t.id),
    db.from('task_due_date_events').select('*').eq('task_id', t.id).neq('source', 'completion')
  ]);
  if (fail(c.error || d.error) || current !== t) return;
  const rows = [
    ...c.data.map(x => [x.completed_at, 'Erledigt von ' + (nameOf(x.completed_by) || 'nicht angegeben')]),
    ...d.data.map(x => [x.created_at, (x.source === 'manual' ? 'Termin manuell: ' : 'Vorschlag bestätigt: ') + (x.old_due ? de(x.old_due) : 'ohne') + ' → ' + (x.new_due ? de(x.new_due) : 'ohne')])
  ].sort((a, b) => b[0].localeCompare(a[0]));
  $('history').replaceChildren(el('h2', 'Verlauf'), ...rows.map(r => el('small', de(r[0]) + ' · ' + r[1])));
}
function openDone(t) {
  current = t;
  $('doneTitle').textContent = t.title;
  options('doer', [['', 'Bitte wählen'], ...members.map(m => [m.id, m.display_name]), ['none', 'Nicht angeben']], '');
  $('done').showModal();
}
function openSuggest(t) {
  current = t;
  $('why').textContent = t.title + ': Vorschlag aus letzter Erledigung plus ' + t.interval_days + ' Tage.';
  $('sdate').value = t.suggested_due_date;
  $('suggest').showModal();
}
let library = [], dismissed = [];
async function loadLibrary() {
  const [l, d] = await Promise.all([db.from('library_tasks').select('*').order('id'), db.from('library_dismissals').select('library_id')]);
  if (fail(l.error || d.error)) return;
  library = l.data; dismissed = d.data.map(x => x.library_id);
  renderLibrary();
}
function renderLibrary() {
  const q = $('lsearch').value.toLowerCase();
  const hidden = $('showHidden').checked;
  const open = library.filter(x => dismissed.includes(x.id) === hidden && x.title.toLowerCase().includes(q) && !tasks.some(t => t.library_id === x.id));
  $('lib').replaceChildren(...cats.flatMap(c => {
    const items = open.filter(x => x.category_id === c.id);
    return items.length ? [el('h2', c.name), ...items.map(x => {
      const box = el('div', '', 'card task'), text = el('div'), add = el('button', 'Aktivieren'), no = el('button', '✕', 'ghost');
      text.append(el('strong', sym(x.title) + ' ' + x.title), el('small', x.description + (x.interval_days ? ' · alle ' + x.interval_days + ' Tage' : ' · bei Bedarf')));
      add.onclick = async () => {
        add.disabled = true;
        const { error } = await db.from('tasks').insert({ household_id: me.household_id, library_id: x.id, title: x.title, description: x.description,
          category_id: x.category_id, task_type: x.task_type, interval_days: x.interval_days });
        if (fail(error)) return;
        await loadTasks();
      };
      no.setAttribute('aria-label', 'Ausblenden');
      no.onclick = async () => {
        const { error } = await db.from('library_dismissals').insert({ household_id: me.household_id, library_id: x.id });
        if (!fail(error)) { dismissed.push(x.id); renderLibrary(); }
      };
      if (hidden) {
        const back = el('button', 'Einblenden');
        back.onclick = async () => {
          const { error } = await db.from('library_dismissals').delete().eq('library_id', x.id);
          if (!fail(error)) { dismissed = dismissed.filter(i => i !== x.id); renderLibrary(); }
        };
        box.append(text, back);
      } else box.append(text, add, no);
      return box;
    })] : [];
  }));
}
function renderChart() {
  const per = $('sper').value, by = $('sby').value, type = $('stype').value, now = new Date();
  const list = done.filter(c => { const d = new Date(c.completed_at); return per === 'all' || (per === '30' ? now - d < 30 * 864e5 : d.getFullYear() === now.getFullYear() && (per === 'y' || d.getMonth() === now.getMonth())); });
  const keyOf = c => by === 'person' ? nameOf(c.completed_by) || 'Nicht angegeben' : by === 'task' ? titleOf(c) : cats.find(k => k.id === (tasks.find(t => t.id === c.task_id) || c.tasks)?.category_id)?.name || 'Ohne Kategorie';
  const count = items => items.reduce((m, c) => m.set(keyOf(c), (m.get(keyOf(c)) || 0) + 1), new Map());
  let data = [...count(type === 'time' ? done : list)].sort((a, b) => b[1] - a[1]);
  if (data.length > 8) data = by === 'task' ? data.slice(0, 8) : [...data.slice(0, 7), ['Übrige', data.slice(7).reduce((s, x) => s + x[1], 0)]];
  const color = i => COLORS[i % COLORS.length], total = data.reduce((s, x) => s + x[1], 0);
  const box = el('div', '', 'card');
  $('sper').disabled = type === 'time';
  $('chart').replaceChildren(box);
  if (!total) { box.append(el('div', 'Noch keine Daten für diese Auswahl.')); return; }
  const legend = data.map(([name, n], i) => { const r = el('div', '', 'binline'), x = el('i', '', 'key'); x.style.background = color(i); r.append(x, el('span', name + ': ' + n + ' (' + Math.round(100 * n / total) + ' %)')); return r; });
  if (type === 'pie') {
    let sum = 0;
    const pie = el('div', '', 'pie');
    pie.style.background = 'conic-gradient(' + data.map(([, n], i) => color(i) + ' ' + 100 * sum / total + '% ' + 100 * (sum += n) / total + '%').join(',') + ')';
    pie.append(el('b', String(total)));
    box.append(pie, ...legend);
  } else if (type === 'bar') {
    const cols = el('div', '', 'cols');
    cols.append(...data.map(([name, n], i) => { const col = el('div'), fill = el('i'); fill.style.height = 140 * n / data[0][1] + 'px'; fill.style.background = color(i); col.append(el('small', String(n)), fill, el('small', name, 'vlabel')); return col; }));
    box.append(cols);
  } else {
    const months = [...Array(12)].map((_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1));
    const parts = months.map(m => count(done.filter(c => { const d = new Date(c.completed_at); return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth(); })));
    const sums = parts.map(p => [...p.values()].reduce((a, b) => a + b, 0)), max = Math.max(1, ...sums);
    const names = data.map(x => x[0]);
    const cols = el('div', '', 'cols');
    cols.append(...months.map((m, i) => {
      const col = el('div'), stack = el('div');
      names.forEach((name, k) => { const n = name === 'Übrige' ? [...parts[i]].filter(([key]) => !names.includes(key)).reduce((s, x) => s + x[1], 0) : parts[i].get(name) || 0; if (n) { const seg = el('i'); seg.style.height = 120 * n / max + 'px'; seg.style.background = color(k); stack.append(seg); } });
      col.append(el('small', sums[i] ? String(sums[i]) : ''), stack, el('small', m.toLocaleDateString('de-DE', { month: 'narrow' })));
      return col;
    }));
    box.append(cols, ...legend);
  }
}
for (const id of ['sper', 'sby', 'stype']) {
  try { const v = localStorage.getItem(id); if (v) $(id).value = v; } catch {}
  $(id).onchange = () => { try { localStorage.setItem(id, $(id).value); } catch {} renderChart(); };
}
function renderStats() {
    const people = [...members.map(m => [m.id, m.display_name]), [null, 'Nicht angegeben']];
  const shares = list => people.map(([id, name]) => {
    const n = list.filter(c => c.completed_by === id).length;
    return el('div', name + ': ' + n + ' (' + (list.length ? Math.round(100 * n / list.length) : 0) + ' %)');
  });
  const gaps = [];
  for (const t of tasks) {
    const times = done.filter(c => c.task_id === t.id).map(c => +new Date(c.completed_at)).sort();
    for (let i = 1; i < times.length; i++) gaps.push((times[i] - times[i - 1]) / 864e5);
  }
  const box = (title, rows) => { const c = el('div', '', 'card'); c.append(el('strong', title), ...rows); return c; };
  renderChart();
  $('nums').replaceChildren(
    box('Aktuell', [el('div', 'Offene Aufgaben: ' + tasks.filter(isLate).length),
      el('div', 'Geplante Aufgaben: ' + tasks.filter(t => t.status === 'active' && !isLate(t)).length),
      el('div', 'Überfällig: ' + tasks.filter(t => group(t) === 'Überfällig').length),
      el('div', 'Ø Abstand zwischen Erledigungen: ' + (gaps.length ? (gaps.reduce((a, b) => a + b) / gaps.length).toFixed(1).replace('.', ',') + ' Tage' : 'noch keine Daten'))]),
    box('Insgesamt: ' + done.length + ' erledigt', shares(done)),
    ...[...new Set(done.map(c => new Date(c.completed_at).getFullYear()))].sort((a, b) => b - a).flatMap(year => {
      const list = done.filter(c => new Date(c.completed_at).getFullYear() === year);
      const months = [...new Set(list.map(c => new Date(c.completed_at).getMonth()))].sort((a, b) => b - a);
      return [el('h2', year + ': ' + list.length + ' erledigt'), ...months.map(m => {
        const part = list.filter(c => new Date(c.completed_at).getMonth() === m);
        return box(new Date(year, m).toLocaleDateString('de-DE', { month: 'long' }) + ': ' + part.length, shares(part));
      })];
    }));
}
let entry, undoId;
const titleOf = c => tasks.find(t => t.id === c.task_id)?.title || c.tasks?.title || 'Archivierte Aufgabe';
function renderLog() {
  $('log').replaceChildren(...(done.length ? done.map(c => {
    const box = el('div', '', 'card task'), text = el('div'), edit = el('button', 'Ändern', 'ghost');
    text.append(el('strong', sym(titleOf(c)) + ' ' + titleOf(c)), el('small', de(c.completed_at) + ' · ' + (nameOf(c.completed_by) || 'nicht angegeben') + (c.note ? ' · ' + c.note : '')));
    edit.onclick = () => openEntry(c);
    box.append(text, edit);
    return box;
  }) : [el('div', 'Noch nichts erledigt.', 'card')]));
}
function openEntry(c) {
  entry = c;
  $('entryTitle').textContent = titleOf(c);
  options('eby', [['', 'Nicht angegeben'], ...members.map(m => [m.id, m.display_name])], c.completed_by || '');
  $('edate').value = iso(new Date(c.completed_at)); $('edate').max = iso(new Date());
  $('enote').value = c.note || '';
  $('entry').showModal();
}
function view(stats) {
  $('stats').hidden = !stats; $('log').hidden = stats;
  $('showStats').className = stats ? '' : 'ghost'; $('showLog').className = stats ? 'ghost' : '';
}
async function change(args) {
  const { error } = await db.rpc('change_completion', args);
  if (fail(error)) return false;
  $('toast').hidden = true;
  await loadTasks();
  return true;
}
function renderList() { render('list', ['Überfällig', 'Heute', 'Nächste 7 Tage', 'Termin bestätigen', 'Später', 'Ohne Termin', 'Erledigt'], filtered()); }
function renderAll() { renderHome(); renderList(); renderCalendar(); renderLayout(); renderLibrary(); renderStats(); renderLog(); }
let pickups = [], vacations = [];
const COLORS = ['#1f63e0', '#e0568a', '#f5a300', '#2a9d6f', '#8b5cf6', '#0ea5b7', '#d9480f', '#6b7280'];
const personColor = id => COLORS[Math.max(0, members.findIndex(m => m.id === id))];
const onVacation = key => vacations.filter(a => a.starts <= key && a.ends >= key);
const BINS = { 'Restmüll': 'rest', 'Gelbe Tonne': 'gelb', 'Papier': 'blau', 'Biotonne': 'bio' };
// Mülltonne in der Farbe der Tonne
const dot = title => {
  const e = el('span', '', 'bin ' + (BINS[title] || 'rest'));
  e.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 3h12v2H2zM6 1h4v2H6zM3 6h10l-1 9H4z"/></svg>';
  e.setAttribute('role', 'img'); e.setAttribute('aria-label', title);
  return e;
};
const binLine = (title, text) => { const r = el('div', '', 'binline'); r.append(dot(title), el('span', text)); return r; };
async function loadTrash() {
  const { data, error } = await db.from('external_events').select('*').gte('day', iso(addDays(new Date(), -60))).order('day').limit(500);
  if (fail(error)) return;
  pickups = data;
  const next = data.filter(p => p.day >= iso(new Date()));
  const first = next.filter(p => p.day === next[0]?.day);
  const tomorrow = iso(addDays(new Date(), 1));
  const box = el('div', '', 'card');
  if (first.length) box.append(el('strong', 'Nächste Müllabholung: ' + (first[0].day === iso(new Date()) ? 'heute' : first[0].day === tomorrow ? 'morgen, heute rausstellen' : de(first[0].day + 'T12:00'))), ...first.map(p => binLine(p.title, p.title)));
  $('trash').replaceChildren(...(first.length ? [box] : []));
  $('tlist').replaceChildren(...next.map(p => {
    const r = el('div', '', 'row'), x = el('button', '✕', 'ghost');
    x.setAttribute('aria-label', 'Termin löschen');
    x.onclick = async () => {
      if (!confirm('Abholtermin löschen?')) return;
      if (!fail((await db.from('external_events').delete().eq('id', p.id)).error)) loadTrash();
    };
    r.append(dot(p.title), el('span', de(p.day + 'T12:00') + ' · ' + p.title), x);
    return r;
  }));
  renderCalendar();
}
async function saveTrash(rows) {
  const { error } = await db.from('external_events').upsert(rows.map(r => ({ ...r, household_id: me.household_id })), { onConflict: 'household_id,day,title', ignoreDuplicates: true });
  if (!fail(error)) await loadTrash();
  return !error;
}
// Wetter: nur Stadtkoordinaten, keine Adresse
async function loadWeather() {
  const { data } = await db.from('household_settings').select('*').single();
  if (!data) return;
  $('rain').value = data.rain_mm; $('gust').value = data.gust_kmh;
  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=50.72&longitude=12.49&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,precipitation,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,weather_code,precipitation,wind_gusts_10m&forecast_hours=24&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum&forecast_days=10&timezone=Europe%2FBerlin');
    if (!res.ok) throw new Error();
    const w = await res.json(), now = w.current, h = w.hourly, d = w.daily;
    const icon = c => c === 0 ? '☀️' : c < 4 ? '⛅' : c < 50 ? '🌫️' : c < 70 || (c >= 80 && c < 83) ? '🌧️' : c < 90 ? '🌨️' : '⛈️';
    // Warnung für die nächsten 24 Stunden
    const rain = h.precipitation.reduce((a, b) => a + b, 0), gust = Math.max(...h.wind_gusts_10m);
    const first = test => { const t = h.time[test]; return t ? ' ab ' + de(t) + ', ' + t.slice(11, 16) + ' Uhr' : ''; };
    let sum = 0;
    const warn = [
      rain >= data.rain_mm ? 'Regen ' + Math.round(rain) + ' mm' + first(h.precipitation.findIndex(v => (sum += v) > 0)) : '',
      gust >= data.gust_kmh ? 'Böen bis ' + Math.round(gust) + ' km/h' + first(h.wind_gusts_10m.findIndex(v => v >= data.gust_kmh)) : ''
    ].filter(Boolean);
    const box = el('div', '', 'card');
    box.append(el('strong', 'Wetter in Zwickau'),
      el('div', icon(now.weather_code) + ' ' + Math.round(now.temperature_2m) + ' °C', 'temp'),
      el('div', 'Wind ' + Math.round(now.wind_speed_10m) + ' km/h · Böen ' + Math.round(now.wind_gusts_10m) + ' km/h · Niederschlag ' + now.precipitation + ' mm'),
      ...d.time.slice(0, 3).map((t, i) => el('div', (i === 0 ? 'Heute' : i === 1 ? 'Morgen' : de(t + 'T12:00')) + ': ' + icon(d.weather_code[i]) + ' ' + Math.round(d.temperature_2m_min[i]) + ' bis ' + Math.round(d.temperature_2m_max[i]) + ' °C')),
      el('small', 'Stand ' + now.time.slice(11, 16) + ' Uhr · Antippen für Details'));
    box.onclick = () => go('wetter');
    const alarm = warn.length ? [el('div', '⚠️ Warnung für die nächsten 24 Stunden: ' + warn.join(' · ') + '. Balkon sichern.', 'card warn')] : [];
    $('weather').replaceChildren(...alarm, box);
    renderSky(w, icon, warn);
    loadAir();
  } catch { $('weather').replaceChildren(el('div', 'Wetter gerade nicht erreichbar.', 'card')); }
}
const TEXT = c => c === 0 ? 'Klar' : c < 3 ? 'Leicht bewölkt' : c === 3 ? 'Bedeckt' : c < 50 ? 'Nebel' : c < 60 ? 'Nieselregen' : c < 70 ? 'Regen' : c < 80 ? 'Schnee' : c < 83 ? 'Regenschauer' : c < 90 ? 'Schneeschauer' : 'Gewitter';
const tile = (title, value, note, wide) => { const t = el('div', '', 'glass' + (wide ? ' wide' : '')); t.append(el('small', title), el('div', value, 'big'), el('small', note)); return t; };
function renderSky(w, icon, warn) {
  const now = w.current, h = w.hourly, d = w.daily, deg = v => Math.round(v) + '°', clock = v => v.slice(11, 16);
  const head = el('div', '', 'head');
  head.append(el('div', 'Zwickau', 'place'), el('div', deg(now.temperature_2m), 'huge'), el('div', TEXT(now.weather_code)),
    el('div', 'H: ' + deg(d.temperature_2m_max[0]) + '  T: ' + deg(d.temperature_2m_min[0])));
  const hours = el('div', '', 'glass wide hours');
  hours.append(...h.time.map((t, i) => { const c = el('div'); c.append(el('small', i ? clock(t).slice(0, 2) + ' Uhr' : 'Jetzt'), el('div', icon(h.weather_code[i])), el('strong', deg(h.temperature_2m[i]))); return c; }));
  const low = Math.min(...d.temperature_2m_min), span = Math.max(...d.temperature_2m_max) - low || 1;
  const days = el('div', '', 'glass wide');
  days.append(el('small', '10 Tage'), ...d.time.map((t, i) => {
    const r = el('div', '', 'dayline'), bar = el('i'), fill = el('b');
    fill.style.left = 100 * (d.temperature_2m_min[i] - low) / span + '%';
    fill.style.width = 100 * (d.temperature_2m_max[i] - d.temperature_2m_min[i]) / span + '%';
    bar.append(fill);
    r.append(el('span', i ? new Date(t + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short' }) : 'Heute'), el('span', icon(d.weather_code[i])), el('span', deg(d.temperature_2m_min[i])), bar, el('span', deg(d.temperature_2m_max[i])));
    return r;
  }));
  const wind = tile('Wind', Math.round(now.wind_speed_10m) + ' km/h', 'Böen ' + Math.round(now.wind_gusts_10m) + ' km/h');
  const arrow = el('div', '↑', 'compass'); arrow.style.transform = 'rotate(' + (now.wind_direction_10m + 180) + 'deg)';
  wind.append(arrow);
  const uv = d.uv_index_max[0];
  $('sky').replaceChildren(head, ...(warn.length ? [el('div', '⚠️ Nächste 24 Stunden: ' + warn.join(' · '), 'glass wide')] : []), hours, days, wind,
    tile('Gefühlt', deg(now.apparent_temperature), now.apparent_temperature < now.temperature_2m ? 'Kälter als gemessen' : 'Wie gemessen oder wärmer'),
    tile('Sonnenuntergang', clock(d.sunset[0]), 'Aufgang ' + clock(d.sunrise[0])),
    tile('UV-Index (heute)', String(Math.round(uv)), uv < 3 ? 'Niedrig' : uv < 6 ? 'Mäßig, Schutz sinnvoll' : 'Hoch, Schutz nötig'),
    tile('Niederschlag heute', Math.round(d.precipitation_sum[0]) + ' mm', 'Luftfeuchte ' + now.relative_humidity_2m + ' %'),
    el('div', '', 'glass'), el('small', 'Stand ' + clock(now.time) + ' Uhr · Daten: Open-Meteo.com (CC BY 4.0)', 'wide'));
  $('sky').children[$('sky').children.length - 2].id = 'air';
}
async function loadAir() {
  try {
    const r = await (await fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=50.72&longitude=12.49&current=european_aqi')).json();
    const q = r.current.european_aqi;
    $('air').replaceChildren(el('small', 'Luftqualität'), el('div', String(Math.round(q)), 'big'), el('small', q <= 40 ? 'Gut' : q <= 60 ? 'Mäßig' : q <= 80 ? 'Schlecht' : 'Sehr schlecht'));
  } catch { $('air').replaceChildren(el('small', 'Luftqualität nicht verfügbar')); }
}
setInterval(() => { if (me && !document.hidden) loadWeather(); }, 15 * 60000);
let vapid, subscription;
const canPush = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const prefBoxes = () => [...document.querySelectorAll('[data-pref]')];
function pushText() {
  $('pushState').textContent = !canPush ? 'Bitte zuerst zum Home-Bildschirm hinzufügen und von dort öffnen.' : subscription ? 'Auf diesem Gerät aktiv' : 'Auf diesem Gerät aus';
  $('pushOn').textContent = subscription ? 'Auf diesem Gerät ausschalten' : 'Auf diesem Gerät aktivieren';
  $('pushOn').disabled = !canPush; $('pushTest').disabled = !subscription;
}
async function loadPush() {
  const { data } = await db.from('notification_preferences').select('*').maybeSingle();
  prefBoxes().forEach(b => b.checked = data ? data[b.dataset.pref] : true);
  if (canPush) {
    const reg = await navigator.serviceWorker.register('sw.js');
    subscription = Notification.permission === 'granted' ? await reg.pushManager.getSubscription() : null;
    vapid = (await db.functions.invoke('smooth-function', { body: {} })).data?.key;
  }
  pushText();
}
const savePrefs = async () => !fail((await db.from('notification_preferences').upsert({ user_id: me.user_id, ...Object.fromEntries(prefBoxes().map(b => [b.dataset.pref, b.checked])) })).error);
let meals = [], pantry = [], shopping = [];
async function loadMeals() {
  const [m, p, s] = await Promise.all([db.from('meals').select('id,name,ingredients,ai_ingredients,photo,photo_auto,planned,last_cooked,done,file_name').order('name'), db.from('pantry').select('*').order('expires'), db.from('shopping').select('*').order('created_at')]);
  shopping = s.data || [];
  renderShop();
  if (m.error || p.error) { $('meals').replaceChildren(el('div', 'Essensplan noch nicht eingerichtet (SQL 09 bis 13).', 'card')); return; }
  meals = m.data; pantry = p.data;
  renderMeals(); renderCalendar(); renderHome();
}
function renderShop() {
  $('shop').replaceChildren(...[...shopping].sort((a, b) => a.bought - b.bought || ($('ssort').value === 'name' ? a.name.localeCompare(b.name, 'de') : 0)).map(i => {
    const r = el('div', '', 'card task' + (i.bought ? ' bought' : '')), b = el('button', i.bought ? '↺' : '✓', 'ghost');
    b.setAttribute('aria-label', i.bought ? 'Doch noch kaufen' : 'Gekauft');
    b.onclick = () => change2(db.from('shopping').update({ bought: !i.bought }).eq('id', i.id));
    const name = el('div', i.name);
    name.onclick = () => { const v = prompt('Eintrag ändern', i.name); if (v?.trim()) change2(db.from('shopping').update({ name: v.trim().slice(0, 80) }).eq('id', i.id)); };
    if (i.image) { const img = el('img', '', 'thumb'); img.src = i.image; img.alt = 'Foto: ' + i.name; img.onclick = () => { $('bigPic').src = i.image; $('picture').showModal(); }; r.append(img); }
    r.append(name, b);
    return r;
  }));
  $('shopClear').hidden = !shopping.some(i => i.bought);
}
const askAI = async content => {
  const { data, error } = await db.functions.invoke('swift-handler', { body: { messages: [{ role: 'user', content }] } });
  if (error || data?.error) throw new Error(error?.message || data.error);
  return String(data.reply || '').replace(/\*/g, '');
};
async function ingredientsFor(names) {
  const reply = await askAI('Nenne je Gericht ALLE Zutaten eines üblichen Rezepts: erst alle wichtigen, dann alle optionalen mit dem Zusatz (optional), auch Gewürze, mindestens 8. Nutze keine Werkzeuge. Genau eine Zeile je Gericht: "Nummer: Zutat, Zutat, Zutat (optional)".\n' + names.map((n, i) => (i + 1) + '. ' + n).join('\n'));
  const out = [];
  for (const line of reply.split('\n')) { const x = line.match(/^\s*(\d+)\s*[:.)]\s*(.+,.+)$/); if (x && names[x[1] - 1]) out[x[1] - 1] = x[2].trim().slice(0, 600); }
  return out;
}
let filling = false;
async function fillIngredients() {
  if (filling) return;
  filling = true;
  try {
    for (let round = 0; round < 3; round++) {
      const open = meals.filter(m => !m.ingredients && !m.done).slice(0, 6);
      if (!open.length) break;
      const found = await ingredientsFor(open.map(m => m.name));
      let n = 0;
      for (let i = 0; i < open.length; i++) if (found[i]) { await db.from('meals').update({ ingredients: found[i], ai_ingredients: found[i] }).eq('id', open[i].id); n++; }
      if (!n) break;
      await loadMeals();
    }
  } catch {} finally { filling = false; }
}
async function change2(query) { if (!fail((await query).error)) await loadMeals(); }
// verschiedene Namen für dasselbe Lebensmittel
const SYNONYMS = ['feta schafskäse schafkäse hirtenkäse', 'hackfleisch gehacktes rinderhack mett hack', 'möhre möhren karotte karotten', 'porree lauch', 'frühlingszwiebel lauchzwiebel', 'sahne schlagsahne cremefine rahm', 'joghurt jogurt', 'hähnchen hühnchen huhn geflügel', 'champignons champignon pilze', 'nudeln pasta spaghetti penne', 'passata tomatensoße', 'brötchen semmeln'].map(x => x.split(' '));
const forms = name => { const n = name.trim().toLowerCase(); return SYNONYMS.find(g => g.includes(n)) || [n, n.length > 4 ? n.replace(/(en|n|e)$/, '') : n]; };
const has = (m, name) => {
  const words = (m.name + ' ' + m.ingredients).toLowerCase().split(/[^a-zäöüß]+/);
  return forms(name).some(f => words.some(w => w.startsWith(f) || (f.length >= 6 && w.endsWith(f))));
};
const uses = m => pantry.filter(p => has(m, p.name));
// Erst die eigene Kochliste, danach neue Ideen
let seen = [];
const again = () => { const b = el('button', '🔄 Neue Vorschläge', 'ghost'); b.id = 'again'; b.onclick = suggest; return b; };
async function suggest() {
  const foods = pantry.map(p => p.name).join(', '), box = $('ideas');
  box.replaceChildren(el('div', 'Ich schaue nach …', 'card'));
  let own = meals.filter(m => uses(m).length).sort((a, b) => uses(b).length - uses(a).length), fresh = [], problem = '';
  try {
    let list = '';
    for (let i = 0; i < meals.length && list.length < 600; i++) list += (i + 1) + '. ' + meals[i].name + '; ';
    const reply = await askAI('Zu verbrauchen: ' + foods.slice(0, 120) + '. Nutze keine Werkzeuge. Zeile 1: "LISTE: Nummern" der Gerichte unten, die das verwenden (gleiche Lebensmittel mit anderem Namen zählen). Dann 3 Zeilen "NEU: Name – kurze Erklärung" mit anderen Rezepten.' + (seen.length ? ' Nicht wiederholen: ' + seen.slice(-12).join(', ').slice(0, 200) + '.' : '') + '\n' + list);
    const nums = reply.match(/LISTE:([^\n]*)/i)?.[1].match(/\d+/g) || [];
    for (const n of nums) if (meals[n - 1] && !own.includes(meals[n - 1])) own.push(meals[n - 1]);
    fresh = reply.split('\n').map(l => l.match(/NEU:\s*(.+)/i)?.[1]).filter(Boolean).slice(0, 3);
    seen.push(...fresh.map(t => t.split(/\s[–-]\s/)[0]));
  } catch (e) { problem = e.message; }
  const card = (title, note, label, run) => { const c = el('div', '', 'card task'), t = el('div'), b = el('button', label, 'ghost'); t.append(el('strong', title), el('small', note)); b.onclick = () => run(b); c.append(t, b); return c; };
  box.replaceChildren(el('h2', '📒 Aus eurer Kochliste'), ...(own.length ? own.map(m => card(m.name, (uses(m).length ? 'Verwertet: ' + uses(m).map(p => p.name).join(', ') : 'Passt laut KI') + (m.done ? ' · schon gekocht' : ''), 'Heute', () => change2(db.from('meals').update({ planned: iso(new Date()), done: false }).eq('id', m.id)))) : [el('div', 'Nichts Passendes auf eurer Liste.', 'card')]),
    el('h2', '✨ Neue Ideen der KI (nicht auf eurer Liste)'), ...(fresh.length ? fresh.map(text => { const [name, ...rest] = text.split(/\s[–-]\s/); return card(name, rest.join(' – '), '+ Liste', async b => { b.disabled = true; await change2(db.from('meals').insert({ household_id: me.household_id, name: name.slice(0, 80) })); b.textContent = '✓'; fillIngredients(); }); }) : [el('div', problem || 'Gerade keine Ideen.', 'card')]), again());
}
function renderMeals() {
  $('pantry').replaceChildren(...pantry.map(p => {
    const r = el('div', '', 'card task'), x = el('button', '✓', 'ghost');
    x.setAttribute('aria-label', 'Verbraucht');
    x.onclick = () => change2(db.from('pantry').delete().eq('id', p.id));
    const info = el('div');
    info.append(el('div', p.name, 'food'), el('small', p.expires ? 'haltbar bis ' + de(p.expires + 'T12:00') : 'ohne Datum'));
    r.append(info, x);
    return r;
  }));
  $('askMeals').hidden = !pantry.length;
  const q = $('dsearch').value.trim().toLowerCase();
  const sorted = meals.filter(m => q ? has(m, q) || (m.name + ' ' + m.ingredients).toLowerCase().includes(q) : $('showCooked').checked || !m.done).sort($('msort').value === 'name' ? (a, b) => a.name.localeCompare(b.name, 'de') : $('msort').value === 'date' ? (a, b) => (a.planned || '9999').localeCompare(b.planned || '9999') : (a, b) => uses(b).length - uses(a).length || (a.planned || '9999').localeCompare(b.planned || '9999'));
  $('meals').replaceChildren(...(sorted.length ? sorted.map(m => {
    const c = el('div', '', 'card' + (m.done ? ' cooked' : '')), hit = uses(m), row = el('div', '', 'row'), date = el('input'), cooked = el('button', '✓ Gekocht', 'ghost'), x = el('button', '✕', 'ghost');
    if (m.done) cooked.textContent = '↺ Wieder kochen';
    const more = el('details');
    const ai = new Set(parts(m.ai_ingredients).map(x => x.toLowerCase())), chips = el('div', '', 'chips');
    chips.append(...parts(m.ingredients).map(x => el('span', x, ai.has(x.toLowerCase()) ? 'chip ai' : 'chip own')));
    more.append(el('summary', m.ingredients ? 'Zutaten (' + parts(m.ingredients).length + ')' : 'Noch keine Zutaten'), chips);
    if (m.ingredients) more.append(el('small', 'Blau: von der KI · Orange: von euch'));
    more.open = !!q;
    c.append(el('strong', '🍲 ' + m.name + (m.done ? ' · schon gekocht' : '')), more);
    if (m.photo && !m.photo_auto) {
      const fig = el('figure'), img = el('img');
      img.src = m.photo; img.alt = m.name; img.loading = 'lazy';
      fig.append(img, el('figcaption', 'Eigenes Foto'));
      c.prepend(fig);
    }
    const edit = el('button', '✎', 'pen');
    edit.setAttribute('aria-label', 'Bearbeiten');
    edit.onclick = () => { editMeal = m; upload = null; aiNow = null; newPhoto = null; $('ephoto').value = ''; $('ephotoState').textContent = ''; $('ename').value = m.name; $('eing').value = m.ingredients; $('efile').value = ''; $('estate').textContent = m.file_name ? 'Gespeichert: ' + m.file_name : ''; $('mealDialog').showModal(); };
    const title = c.querySelector(':scope > strong');
    title.append(edit);
    if (m.file_name) { const clip = el('button', '📎', 'pen'); clip.setAttribute('aria-label', 'Rezept ansehen'); clip.onclick = () => showRecipe(m); title.append(clip); }
    if (m.last_cooked) c.append(el('small', 'Zuletzt gekocht ' + de(m.last_cooked + 'T12:00')));
    date.type = 'date'; date.value = m.planned || ''; date.setAttribute('aria-label', 'Kochen am');
    date.onchange = () => change2(db.from('meals').update({ planned: date.value || null }).eq('id', m.id));
    cooked.onclick = () => change2(db.from('meals').update(m.done ? { done: false } : { done: true, planned: null, last_cooked: iso(new Date()) }).eq('id', m.id));
    x.setAttribute('aria-label', 'Gericht löschen');
    x.onclick = () => { if (confirm(m.name + ' löschen?')) change2(db.from('meals').delete().eq('id', m.id)); };
    row.append(date, cooked, x); c.append(row);
    return c;
  }) : [el('div', q ? 'Kein Gericht damit gefunden.' : 'Noch keine Gerichte.', 'card')]));
  const next = meals.filter(m => m.planned >= iso(new Date())).sort((a, b) => a.planned.localeCompare(b.planned));
  const box = el('div', '', 'card');
  box.append(el('strong', 'Essensplan'), ...(next.length ? next.map(m => el('div', (m.planned === iso(new Date()) ? 'Heute' : new Date(m.planned + 'T12:00').toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' })) + ': ' + m.name)) : [el('div', 'Noch nichts geplant.')]), el('small', 'Antippen zum Planen'));
  const todo = shopping.filter(i => !i.bought).length;
  if (todo) box.append(el('div', '🛒 ' + todo + ' auf der Einkaufsliste'));
  box.onclick = () => { go('meals'); fillIngredients(); };
  $('mealsHome').replaceChildren(box);
}
async function pickIcon(id, title) {
  if (!id) return;
  try {
    const icon = (await askAI('Antworte nur mit genau einem Emoji, das am besten zu dieser Haushaltsaufgabe passt. Nutze keine Werkzeuge. Aufgabe: ' + title)).match(/\p{Extended_Pictographic}\uFE0F?/u)?.[0];
    if (icon) { await db.from('tasks').update({ icon }).eq('id', id); loadTasks(); }
  } catch {}
}
// Fotos und Dateien liest die Serverfunktion mit einem Bildmodell
async function readAI(body) {
  const { data, error } = await db.functions.invoke('smooth-function', { body: { action: 'read', ...body } });
  if (error || data?.error) throw new Error(error?.message || data.error);
  return String(data.text || '');
}
const dataUrl = file => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(file); });
let pdfReady;
function pdfLib() {
  return pdfReady ||= new Promise((ok, no) => {
    const x = document.createElement('script');
    x.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    x.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = x.src.replace('pdf.min', 'pdf.worker.min'); ok(pdfjsLib); };
    x.onerror = no; document.head.append(x);
  });
}
const openPdf = async url => (await pdfLib()).getDocument({ data: Uint8Array.from(atob(url.split(',')[1]), c => c.charCodeAt(0)), isEvalSupported: false }).promise;
async function renderPage(doc, n) {
  const page = await doc.getPage(n), view = page.getViewport({ scale: 1.5 }), c = document.createElement('canvas');
  c.width = view.width; c.height = view.height;
  await page.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
  return c;
}
async function showRecipe(m) {
  const { data, error } = await db.from('meals').select('file').eq('id', m.id).single();
  if (fail(error) || !data.file) return;
  $('pages').replaceChildren(el('div', 'Lädt …'));
  $('recipe').showModal();
  try {
    if (data.file.startsWith('data:image')) { const img = el('img'); img.src = data.file; $('pages').replaceChildren(img); }
    else if (data.file.startsWith('data:application/pdf')) {
      const doc = await openPdf(data.file), pages = [];
      for (let n = 1; n <= doc.numPages; n++) pages.push(await renderPage(doc, n));
      $('pages').replaceChildren(...pages);
    } else $('pages').replaceChildren(el('div', new TextDecoder().decode(Uint8Array.from(atob(data.file.split(',')[1]), c => c.charCodeAt(0))), 'answer'));
  } catch { $('pages').replaceChildren(el('div', 'Datei konnte nicht angezeigt werden.')); }
}
// Rezeptdatei speichern und Zutaten daraus lesen
let upload = null;
async function takeRecipe(file) {
  $('estate').textContent = 'Datei wird gelesen …';
  try {
    let url, body;
    if (file.type.startsWith('image/')) { url = await shrink(file, 1400); body = { image: url }; }
    else {
      if (file.size > 1.5e6) throw new Error('Datei ist größer als 1,5 MB.');
      url = await dataUrl(file);
      if (file.type === 'application/pdf') {
        const doc = await openPdf(url); let text = '';
        for (let n = 1; n <= Math.min(doc.numPages, 5); n++) text += (await (await doc.getPage(n)).getTextContent()).items.map(i => i.str).join(' ') + ' ';
        body = text.trim().length > 30 ? { text } : { image: (await renderPage(doc, 1)).toDataURL('image/jpeg', 0.7) };
      } else body = { text: await file.text() };
    }
    upload = { file: url, file_name: file.name.slice(0, 80) };
    const found = (await readAI({ kind: 'recipe', ...body })).replace(/\n+/g, ', ').trim();
    if (found && found !== 'KEINE') { $('eing').value = aiNow = found.slice(0, 600); $('estate').textContent = 'Zutaten aus der Datei übernommen. Bitte prüfen.'; }
    else $('estate').textContent = 'Keine Zutaten erkannt, die Datei wird trotzdem gespeichert.';
  } catch (e) { $('estate').textContent = (upload ? 'Datei bereit, Lesen fehlgeschlagen: ' : 'Fehler: ') + e.message; }
}
async function stitch(files, width = 1100) {
  const imgs = await Promise.all(files.map(f => createImageBitmap(f)));
  const hs = imgs.map(i => Math.round(i.height * width / i.width)), total = hs.reduce((a, b) => a + b, 0), k = Math.min(1, 2200 / total);
  const c = document.createElement('canvas');
  c.width = width * k; c.height = total * k;
  let y = 0;
  imgs.forEach((img, i) => { c.getContext('2d').drawImage(img, 0, y, c.width, hs[i] * k); y += hs[i] * k; });
  return c.toDataURL('image/jpeg', 0.7);
}
const jsonFrom = text => JSON.parse(text.match(/\{[\s\S]*\}/)[0]);
let pShots = [], dShots = [], dishFile = null;
const resetShots = () => { pShots = []; dShots = []; dishFile = null; aiAdd = ''; $('pstate').textContent = $('dstate').textContent = ''; };
function sub(name) {
  document.querySelectorAll('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== name);
  document.querySelectorAll('[data-sub]').forEach(b => b.className = b.dataset.sub === name ? '' : 'ghost');
}
const parts = text => String(text || '').split(',').map(x => x.trim()).filter(Boolean);
let aiAdd = '', aiNow = null, newPhoto = null;
let vouchers = [];
async function loadVouchers() {
  const { data, error } = await db.from('vouchers').select('*').order('expires');
  if (error) { $('vouchers').replaceChildren(el('small', 'Noch nicht eingerichtet (14_update.sql).')); return; }
  vouchers = data;
  const soon = iso(addDays(new Date(), 30)), today = iso(new Date());
  const open = data.filter(v => !v.used).sort((a, b) => $('vsort').value === 'name' ? a.name.localeCompare(b.name, 'de') : (a.expires || '9999').localeCompare(b.expires || '9999')), used = data.filter(v => v.used);
  const row = v => {
    const r = el('div', '', 'act voucher'), info = el('div'), done = el('button', v.used ? '↺' : '✓', 'ghost'), x = el('button', '✕', 'ghost');
    const late = v.expires && v.expires < today, near = v.expires && v.expires <= soon;
    info.append(el('strong', v.name), el('small', [v.expires ? (late ? 'abgelaufen am ' : 'einlösen bis ') + new Date(v.expires + 'T12:00').toLocaleDateString('de-DE') : 'ohne Ablauf', v.note].filter(Boolean).join(' · '), !v.used && near ? 'down' : ''));
    done.setAttribute('aria-label', v.used ? 'Wieder offen' : 'Eingelöst');
    done.onclick = async () => { if (!fail((await db.from('vouchers').update({ used: !v.used }).eq('id', v.id)).error)) loadVouchers(); };
    x.setAttribute('aria-label', 'Gutschein löschen');
    x.onclick = async () => { if (confirm(v.name + ' löschen?') && !fail((await db.from('vouchers').delete().eq('id', v.id)).error)) loadVouchers(); };
    if (v.image) { const img = el('img', '', 'thumb'); img.src = v.image; img.alt = v.name; img.onclick = () => { $('bigPic').src = v.image; $('picture').showModal(); }; r.append(img); }
    const pen = el('button', '✎', 'ghost');
    pen.setAttribute('aria-label', 'Bearbeiten');
    pen.onclick = () => { editVoucher = v; $('vename').value = v.name; $('venote').value = v.note; $('vedate').value = v.expires || ''; $('vephoto').value = ''; $('vestate').textContent = v.image ? 'Foto vorhanden' : ''; $('vedit').showModal(); };
    r.append(info, pen, done, x);
    return r;
  };
  const past = el('details');
  past.append(el('summary', 'Eingelöst (' + used.length + ')'), ...used.map(row));
  $('vouchers').replaceChildren(...(open.length ? open.map(row) : [el('small', 'Keine offenen Gutscheine.')]), ...(used.length ? [past] : []));
  $('vsummary').replaceChildren(...(open.length ? open.map(v => el('div', v.name + (v.expires ? ' · bis ' + new Date(v.expires + 'T12:00').toLocaleDateString('de-DE') : ''), v.expires && v.expires <= soon ? 'down' : '')) : [el('div', 'Keine offenen Gutscheine.')]));
  renderHome();
}
let pins = [], pinKind = 'voucher';
const PIN = { gift: ['Geschenkidee', 'Für wen? Preis, Link …', 'Bis wann (z. B. Anlass)'], wish: ['Mein Wunsch', 'Preis, Link, Größe …', 'Wunschdatum'] };
function pinTab(kind) {
  pinKind = kind;
  document.querySelectorAll('[data-pin]').forEach(b => b.className = b.dataset.pin === kind ? '' : 'ghost');
  $('voucherPane').hidden = kind !== 'voucher';
  $('pinPane').hidden = kind === 'voucher';
  if (kind === 'voucher') return;
  const [name, note, date] = PIN[kind];
  $('kname').placeholder = name; $('knote').placeholder = note; $('kdayLabel').firstChild.textContent = date;
  $('ksecret').checked = kind === 'gift';
  renderPins();
}
function renderPins() {
  const list = pins.filter(p => p.kind === pinKind);
  list.sort((a, b) => $('psort').value === 'name' ? a.title.localeCompare(b.title, 'de') : (a.day || '9999').localeCompare(b.day || '9999'));
  const card = p => {
    const c = el('div', '', 'card' + (p.done ? ' cooked' : '')), row = el('div', '', 'act voucher'), info = el('div'), x = el('button', '✕', 'ghost');
    info.append(el('strong', p.title + (p.secret ? ' 🔒' : '')), el('small', [p.day ? new Date(p.day + 'T12:00').toLocaleDateString('de-DE') : '', p.note].filter(Boolean).join(' · ')));
    if (p.image) { const img = el('img', '', 'thumb'); img.src = p.image; img.alt = p.title; img.onclick = () => { $('bigPic').src = p.image; $('picture').showModal(); }; row.append(img); }
    row.append(info);
    if (p.kind !== 'birthday') {
      const ok = el('button', p.done ? '↺' : '✓', 'ghost');
      ok.setAttribute('aria-label', p.done ? 'Wieder offen' : 'Erledigt');
      ok.onclick = async () => { if (!fail((await db.from('pins').update({ done: !p.done }).eq('id', p.id)).error)) loadPins(); };
      row.append(ok);
    }
    x.setAttribute('aria-label', 'Löschen');
    x.onclick = async () => { if (confirm(p.title + ' löschen?') && !fail((await db.from('pins').delete().eq('id', p.id)).error)) loadPins(); };
    row.append(x); c.append(row);
    return c;
  };
  const open = list.filter(p => !p.done), old = list.filter(p => p.done), past = el('details');
  past.append(el('summary', (pinKind === 'gift' ? 'Schon verschenkt' : 'Erfüllt') + ' (' + old.length + ')'), ...old.map(card));
  $('pins').replaceChildren(...(open.length ? open.map(card) : [el('div', 'Noch nichts eingetragen.', 'card')]), ...(old.length ? [past] : []));
}
async function loadPins() {
  const { data, error } = await db.from('pins').select('*').order('day');
  if (error) { $('pins').replaceChildren(el('div', 'Noch nicht eingerichtet (15_pinnwand.sql).', 'card')); return; }
  pins = data;
  if (pinKind !== 'voucher') renderPins();
}
async function allDone() {
  const data = [];
  for (let from = 0; ; from += 1000) {
    const r = await db.from('task_completions').select('*, tasks(title, category_id)').order('completed_at', { ascending: false }).order('id').range(from, from + 999);
    if (r.error) return r;
    data.push(...r.data);
    if (r.data.length < 1000) return { data };
  }
}
async function loadTasks() {
  const [t, c, l, mine] = await Promise.all([
    db.from('tasks').select('*').neq('status', 'archived').order('next_due_date'),
    allDone(),
    db.from('dashboard_layouts').select('layout'),
    db.from('user_layouts').select('layout')
  ]);
  if (fail(t.error || c.error || l.error)) return false;
  tasks = t.data; done = c.data;
  const saved = mine.data?.[0]?.layout || l.data[0]?.layout || [];
  if (saved.length) {
    const fresh = layout.filter(x => !saved.some(y => y.id === x.id));
    const dash = ['vouchers', 'hints', 'chart', 'activity'], list = [...fresh.filter(x => FIXED[x.id] && x.id !== 'light' && x.id !== 'vouchers'), ...saved.filter(x => BLOCKS[x.id])];
    list.splice(list.findIndex(x => x.id === 'tiles') + 1, 0, ...fresh.filter(x => dash.includes(x.id)));
    layout = [...list, ...fresh.filter(x => !list.includes(x) && !dash.includes(x.id))];
  }
  renderAll();
  return true;
}

function go(tab) {
  document.querySelectorAll('[data-tab]').forEach(s => s.hidden = s.dataset.tab !== tab);
  document.querySelectorAll('[data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === tab));
  window.scrollTo(0, 0);
}

async function load() {
  fail();
  const { data: { session } } = await db.auth.getSession();
  if (!session) return show('login');
  const own = await db.from('household_members').select('id').eq('user_id', session.user.id);
  if (fail(own.error)) return;
  if (!own.data.length) {
    show('reg');
    $('msg').textContent = 'Dein Konto gehört noch zu keinem Haushalt. Bitte Name, Passwort und Haushaltscode eingeben.';
    return;
  }
  const [h, m] = await Promise.all([
    db.from('households').select('name').single(),
    db.from('household_members').select('*').order('created_at')
  ]);
  if (fail(h.error || m.error)) return;
  members = m.data;
  me = m.data.find(x => x.user_id === session.user.id);
  if (!me.name_chosen) return show('who');
  const hour = new Date().getHours();
  $('hello').textContent = (hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend') + ', ' + me.display_name + '!';
  $('house').textContent = h.data.name;
  $('date').textContent = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  $('members').textContent = 'Im Haushalt: ' + m.data.map(x => x.display_name).join(', ');
  const k = await db.from('categories').select('*').order('id');
  if (fail(k.error)) return;
  cats = k.data;
  const list = cats.map(c => [c.id, c.name]);
  options('cat', [['', 'Keine'], ...list], '');
  options('fcat', [['', 'Alle Kategorien'], ...list], $('fcat').value);
  options('fwho', [['', 'Alle Personen'], ...members.map(m => [m.id, m.display_name]), ['none', 'Nicht zugewiesen']], $('fwho').value);
  if (!await loadTasks()) return;
  channel ||= db.channel('tasks').on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, loadTasks).subscribe();
  window.mealChannel ||= db.channel('meals').on('postgres_changes', { event: '*', schema: 'public', table: 'meals' }, loadMeals).on('postgres_changes', { event: '*', schema: 'public', table: 'pantry' }, loadMeals).on('postgres_changes', { event: '*', schema: 'public', table: 'shopping' }, loadMeals).subscribe();
  show('app');
  loadPush();
  loadMeals();
  loadNote();
  loadLight();
  loadVouchers();
  loadPins();
  window.pinChannel ||= db.channel('pins').on('postgres_changes', { event: '*', schema: 'public', table: 'pins' }, loadPins).subscribe();
  window.voucherChannel ||= db.channel('vouchers').on('postgres_changes', { event: '*', schema: 'public', table: 'vouchers' }, loadVouchers).subscribe();
  window.noteChannel ||= db.channel('note').on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'household_settings' }, loadNote).subscribe();
  loadPlan();
  loadTrash();
  loadWeather();
}

// Name wird zur internen Kennung; eine E-Mail funktioniert weiterhin
const loginId = v => v.includes('@') ? v.trim() : v.trim().toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '') + '@haushalt.example';
$('toReg').onclick = () => { fail(); show('reg'); };
$('toLogin').onclick = async () => { await db.auth.signOut(); fail(); show('login'); };
$('reg').onsubmit = async e => {
  e.preventDefault();
  fail();
  const name = $('rname').value.trim(), password = $('rpw').value, email = loginId(name);
  if (email.startsWith('@')) { $('msg').textContent = 'Bitte einen Namen mit Buchstaben eingeben.'; return; }
  let { data: { session } } = await db.auth.getSession();
  if (!session) {
    let r = await db.auth.signUp({ email, password });
    // Konto existiert schon (z. B. nach falschem Code): mit demselben Passwort anmelden
    if (r.error && /already/i.test(r.error.message)) r = await db.auth.signInWithPassword({ email, password });
    if (fail(r.error)) return;
    if (!r.data.session) { $('msg').textContent = 'In Supabase muss „Confirm email“ ausgeschaltet sein.'; return; }
  }
  const { error } = await db.rpc('join_household', { p_code: $('rcode').value, p_name: name });
  if (!fail(error)) { $('rpw').value = $('rcode').value = ''; load(); }
};
$('login').onsubmit = async e => {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword({ email: loginId($('email').value), password: $('pw').value });
  if (!fail(error)) { $('pw').value = ''; load(); }
};
$('who').onsubmit = async e => {
  e.preventDefault();
  const name = $('nick').value.trim();
  if (!name) return;
  const { error } = await db.from('household_members').update({ display_name: name, name_chosen: true }).eq('id', me.id);
  if (!fail(error)) load();
};
$('rename').onclick = () => { $('nick').value = me.display_name; show('who'); };
$('logout').onclick = async () => { await db.auth.signOut(); history.length = 0; $('chat').replaceChildren(); go('home'); load(); };
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
const close = id => { $(id).close(); return loadTasks(); };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
$('search').oninput = renderList;
$('fwho').onchange = $('fcat').onchange = renderList;
const move = n => { cursor = weekly ? addDays(cursor, 7 * n) : new Date(cursor.getFullYear(), cursor.getMonth() + n, 1); picked = iso(cursor); renderCalendar(); };
$('prev').onclick = () => move(-1);
$('next').onclick = () => move(1);
$('mode').onclick = () => { weekly = !weekly; cursor = new Date(picked + 'T12:00'); renderCalendar(); };
const history = [];
function actionCard(a) {
  const c = el('div', '', 'card task'), b = el('button', 'Bestätigen');
  c.append(el('div', a.type === 'erledigt' ? 'Erledigt: ' + a.title : a.type === 'termin' ? a.title + ' auf ' + de(a.date + 'T12:00') : 'Neue Aufgabe: ' + a.title + (a.interval ? ', alle ' + a.interval + ' Tage' : '')), b);
  b.onclick = async () => {
    if (a.type === 'erledigt') {
      const t = tasks.find(x => x.id === a.task_id);
      if (t) openDone(t);
      return;
    }
    b.disabled = true;
    const { error } = a.type === 'termin'
      ? await db.rpc('set_due_date', { p_task: a.task_id, p_date: a.date, p_source: 'suggestion_accepted' })
      : await db.from('tasks').insert({ household_id: me.household_id, title: a.title, interval_days: a.interval });
    if (fail(error)) { b.disabled = false; return; }
    b.textContent = '✓';
    loadTasks();
  };
  return c;
}
$('ask').onsubmit = async e => {
  e.preventDefault();
  const q = $('q').value.trim();
  if (!q) return;
  $('q').value = ''; $('send').disabled = true;
  history.push({ role: 'user', content: q });
  $('chat').append(el('div', q, 'card mine'));
  const { data, error } = await db.functions.invoke('swift-handler', { body: { messages: history.slice(-6).map((h, i, all) => i === all.length - 1 && /koch|essen|rezept|gericht|verbrauch/i.test(h.content)
    ? { role: h.role, content: (h.content + '\n(Prüfe zuerst unsere Kochliste und nenne daraus 2-3 passende unter "Aus eurer Liste"; Feta = Schafskäse. Danach getrennt 2-3 "Neue Ideen". Kochliste: ' + meals.map(m => m.name).join('; ')).slice(0, 990) + ')' } : h) } });
  $('send').disabled = false;
  const problem = error?.message || data.error;
  if (problem) { history.pop(); $('chat').append(el('div', problem, 'card')); }
  else {
    history.push({ role: 'assistant', content: data.reply });
    $('chat').append(el('div', data.reply, 'card answer'), ...data.actions.map(actionCard));
  }
  $('ask').scrollIntoView({ block: 'end' });
};
$('openLib').onclick = () => { go('library'); loadLibrary(); };
$('lsearch').oninput = renderLibrary;
$('showLog').onclick = () => view(false);
$('showStats').onclick = () => view(true);
$('showHidden').onchange = renderLibrary;
const showTasks = state => { $('search').value = $('fwho').value = $('fcat').value = ''; $('fstate').value = state; renderList(); go('tasks'); };
$('openTile').onclick = () => showTasks('late');
$('planTile').onclick = () => showTasks('plan');
$('fstate').onchange = renderList;
$('hideToast').onclick = () => { $('toast').hidden = true; };
$('undo').onclick = () => { if (confirm('Erledigung zurücknehmen?')) change({ p_id: undoId, p_delete: true }); };
$('edel').onclick = async () => {
  if (confirm('Eintrag wirklich löschen? Er zählt dann nicht mehr.') && await change({ p_id: entry.id, p_delete: true })) $('entry').close();
};
$('entry').firstElementChild.onsubmit = async e => {
  e.preventDefault();
  if (confirm('Änderung speichern?') && await change({ p_id: entry.id, p_delete: false, p_member: $('eby').value || null, p_date: $('edate').value, p_note: $('enote').value.trim() || null })) $('entry').close();
};
$('pwOpen').onclick = () => { $('pw1').value = $('pw2').value = ''; $('pwMsg').textContent = ''; $('pwDialog').showModal(); };
$('pwDialog').firstElementChild.onsubmit = async e => {
  e.preventDefault();
  if ($('pw1').value !== $('pw2').value) { $('pwMsg').textContent = 'Die Passwörter sind verschieden.'; return; }
  const { error } = await db.auth.updateUser({ password: $('pw1').value });
  if (error) { $('pwMsg').textContent = 'Fehler: ' + error.message; return; }
  $('pwDialog').close();
  alert('Passwort geändert.');
};
let absences = [], weekRows = [], awayRows = [];
const day = n => iso(addDays(new Date(), n));
const shift = (key, n) => iso(addDays(new Date(key + 'T12:00'), n));
const away = (member, key) => absences.some(a => a.member_id === member && a.starts <= key && a.ends >= key);
// ohne feste Person ist eine Aufgabe nur blockiert, wenn alle weg sind
const blocked = (t, key) => t.assignee_member_id ? away(t.assignee_member_id, key) : members.every(m => away(m.id, key));
// Termin setzen; manuell gesperrte bleiben als manuell markiert
const setDue = (t, date) => db.rpc('set_due_date', { p_task: t.id, p_date: date, p_source: t.manual_due_lock ? 'manual' : 'suggestion_accepted' });

function renderWeek() {
  const days = [0, 1, 2, 3, 4, 5, 6].map(day), load = Object.fromEntries(days.map(d => [d, 0]));
  const open = tasks.filter(t => t.status === 'active' && (t.next_due_date ? t.next_due_date <= days[6] : t.suggested_due_date <= days[6]));
  const planned = [], flexible = [];
  for (const t of open) {
    const d = t.next_due_date;
    if (d >= days[0] && !blocked(t, d)) { load[d]++; planned.push([t, d]); } else flexible.push(t);
  }
  flexible.sort((a, b) => rank[a.priority] - rank[b.priority]);
  for (const t of flexible) {
    const free = days.filter(d => !blocked(t, d));
    if (!free.length) continue;
    const d = free.reduce((best, x) => load[x] < load[best] ? x : best);
    load[d]++; planned.push([t, d]);
  }
  weekRows = [];
  $('week').replaceChildren(...days.flatMap(d => {
    const items = planned.filter(p => p[1] === d);
    if (!items.length) return [];
    return [el('h2', new Date(d + 'T12:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' })), ...items.map(([t]) => {
      const c = el('div', '', 'card task'), text = el('div'), input = el('input');
      text.append(el('strong', t.title), el('small', who(t) + (t.next_due_date === d ? '' : ' · neu eingeplant')));
      input.type = 'date'; input.value = d; input.min = days[0]; input.className = 'short';
      weekRows.push([t, input]);
      c.append(text, input);
      return c;
    })];
  }));
  if (!weekRows.length) $('week').replaceChildren(el('div', 'Diese Woche steht nichts an.', 'card'));
  $('applyWeek').hidden = !weekRows.length;
}
function renderAway() {
  $('absences').replaceChildren(...absences.map(a => {
    const c = el('div', '', 'card task'), x = el('button', '✕', 'ghost');
    c.append(el('div', nameOf(a.member_id) + ': ' + de(a.starts) + ' bis ' + de(a.ends)), x);
    x.setAttribute('aria-label', 'Abwesenheit löschen');
    x.onclick = async () => {
      if (!confirm('Abwesenheit löschen?')) return;
      const { error } = await db.from('absences').delete().eq('id', a.id);
      if (!fail(error)) loadPlan();
    };
    return c;
  }));
  awayRows = [];
  const seen = new Set();
  const nodes = absences.flatMap(a => tasks.filter(t => t.status === 'active' && t.next_due_date >= a.starts && t.next_due_date <= a.ends &&
    (t.assignee_type !== 'one' || t.assignee_member_id === a.member_id) && !seen.has(t.id) && seen.add(t.id)).map(t => {
    const c = el('div', '', 'card'), select = el('select');
    const choices = [['', 'Nichts ändern']];
    if (a.starts > day(0)) choices.push(['d' + shift(a.starts, -1), 'Vorziehen auf ' + de(shift(a.starts, -1) + 'T12:00')]);
    choices.push(['d' + shift(a.ends, 1), 'Verschieben auf ' + de(shift(a.ends, 1) + 'T12:00')]);
    for (const m of members) if (m.id !== a.member_id && !away(m.id, t.next_due_date)) choices.push(['m' + m.id, m.display_name + ' übernimmt']);
    select.append(...choices.map(([v, l]) => new Option(l, v)));
    awayRows.push([t, select]);
    c.append(el('strong', t.title + ' · fällig ' + de(t.next_due_date)), select);
    return c;
  }));
  $('affected').replaceChildren(...(nodes.length ? [el('h2', 'Betroffene Aufgaben'), ...nodes] : []));
  $('applyAway').hidden = !nodes.length;
}
async function loadPlan() {
  const { data, error } = await db.from('absences').select('*').order('starts');
  if (fail(error)) return;
  vacations = data;
  absences = data.filter(a => a.ends >= day(0));
  renderWeek(); renderAway(); renderCalendar();
}
$('openPlan').onclick = () => {
  options('awho', [...members.map(m => [m.id, m.display_name]), ...(members.length > 1 ? [['both', 'Wir beide']] : [])], me.id);
  go('plan'); loadPlan();
};
$('away').onsubmit = async e => {
  e.preventDefault();
  if ($('ato').value < $('afrom').value) { alert('„Bis“ liegt vor „Von“.'); return; }
  const ids = $('awho').value === 'both' ? members.map(m => m.id) : [$('awho').value];
  const { error } = await db.from('absences').insert(ids.map(id => ({ household_id: me.household_id, member_id: id, starts: $('afrom').value, ends: $('ato').value })));
  if (!fail(error)) { $('afrom').value = $('ato').value = ''; loadPlan(); }
};
$('applyWeek').onclick = async () => {
  const changes = weekRows.filter(([t, i]) => i.value && i.value !== t.next_due_date);
  if (!changes.length) { alert('Es gibt nichts zu ändern.'); return; }
  if (!confirm(changes.length + ' Termine ändern?')) return;
  for (const [t, i] of changes) if (fail((await setDue(t, i.value)).error)) break;
  await loadTasks(); renderWeek(); renderAway();
};
$('applyAway').onclick = async () => {
  const changes = awayRows.filter(([, s]) => s.value);
  if (!changes.length || !confirm(changes.length + ' Änderungen übernehmen?')) return;
  for (const [t, s] of changes) {
    const value = s.value.slice(1);
    const r = s.value[0] === 'd' ? await setDue(t, value) : await db.from('tasks').update({ assignee_type: 'one', assignee_member_id: value }).eq('id', t.id);
    if (fail(r.error)) break;
  }
  await loadTasks(); renderWeek(); renderAway();
};
$('trashAdd').onsubmit = async e => {
  e.preventDefault();
  const start = $('tday').value, rows = [];
  for (let d = new Date(start + 'T12:00'); d.getFullYear() === Number(start.slice(0, 4)); d = addDays(d, 14)) {
    rows.push({ day: iso(d), title: $('ttype').value });
    if (!$('trepeat').checked) break;
  }
  if (await saveTrash(rows)) { $('tday').value = ''; $('trepeat').checked = false; }
};
$('limits').onsubmit = async e => {
  e.preventDefault();
  const { error } = await db.from('household_settings').update({ rain_mm: Number($('rain').value), gust_kmh: Number($('gust').value) }).eq('household_id', me.household_id);
  if (!fail(error)) { await loadWeather(); alert('Gespeichert.'); }
};
prefBoxes().forEach(b => b.onchange = savePrefs);
$('pushOn').onclick = async () => {
  try {
    if (subscription) {
      await db.from('push_subscriptions').delete().eq('endpoint', subscription.endpoint);
      await subscription.unsubscribe(); subscription = null;
    } else {
      // Erlaubnis muss direkt beim Antippen erfragt werden
      if (await Notification.requestPermission() !== 'granted') { alert('Mitteilungen wurden nicht erlaubt.'); return; }
      if (!vapid) { alert('Die Push-Funktion ist noch nicht erreichbar.'); return; }
      const reg = await navigator.serviceWorker.ready;
      const key = Uint8Array.from(atob(vapid.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      const k = sub.toJSON().keys;
      const { error } = await db.from('push_subscriptions').upsert({ endpoint: sub.endpoint, user_id: me.user_id, p256dh: k.p256dh, auth: k.auth });
      if (fail(error) || !await savePrefs()) return;
      subscription = sub;
    }
  } catch (e) { fail(e); }
  pushText();
};
$('pushTest').onclick = async () => {
  const { data, error } = await db.functions.invoke('smooth-function', { body: { action: 'test' } });
  alert(error || data.error ? 'Fehler: ' + (error?.message || data.error) : data.sent ? 'Gesendet.' : 'Keine Nachricht zugestellt.');
};
$('pantryAdd').onsubmit = async e => {
  e.preventDefault();
  await change2(db.from('pantry').insert({ household_id: me.household_id, name: $('pname').value.trim(), expires: $('pdate').value || null }));
  $('pantryAdd').reset();
  resetShots();
};
$('mealAdd').onsubmit = async e => {
  e.preventDefault();
  await change2(db.from('meals').insert({ household_id: me.household_id, name: $('mname').value.trim(), ingredients: $('ming').value.trim(), ai_ingredients: aiAdd, ...dishFile }));
  $('mealAdd').reset();
  resetShots();
  fillIngredients();
};
const lines = () => [...new Set($('bulk').value.split('\n').map(l => l.replace(/^[\s\-–•○◦*\[\]]+/, '').trim().slice(0, 80)).filter(Boolean))];
async function bulk(table, have) {
  const known = new Set(have.map(x => x.name.toLowerCase()));
  const rows = lines().filter(n => !known.has(n.toLowerCase())).map(name => ({ household_id: me.household_id, name }));
  if (!rows.length) { alert('Nichts Neues gefunden.'); return; }
  if (!confirm(rows.length + ' Einträge übernehmen?')) return;
  const { error } = await db.from(table).insert(rows);
  if (fail(error)) return;
  $('bulk').value = '';
  await loadMeals();
  if (table === 'meals') fillIngredients();
}
$('bulkMeals').onclick = () => bulk('meals', meals);
$('bulkShop').onclick = () => bulk('shopping', shopping);
// Foto verkleinern, damit die Datenbank klein bleibt
async function shrink(file, size = 900) {
  const img = await createImageBitmap(file), k = Math.min(1, size / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * k; c.height = img.height * k;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
}
$('sphoto').onchange = () => { $('photoName').textContent = $('sphoto').files[0] ? 'Foto ausgewählt ✓' : ''; };
$('shopAdd').onsubmit = async e => {
  e.preventDefault();
  try {
    const file = $('sphoto').files[0];
    await change2(db.from('shopping').insert({ household_id: me.household_id, name: $('sname').value.trim(), ...(file ? { image: await shrink(file) } : {}) }));
    $('shopAdd').reset(); $('photoName').textContent = '';
  } catch (err) { fail(err); }
};
$('shopClear').onclick = () => change2(db.from('shopping').delete().eq('bought', true));
$('showCooked').onchange = renderMeals;
$('askMeals').onclick = suggest;
let editMeal;
$('erefresh').onclick = async () => {
  $('erefresh').disabled = true;
  try { const [found] = await ingredientsFor([$('ename').value.trim()]); if (found) { $('eing').value = found; aiNow = found; } else alert('Keine Antwort, bitte nochmal versuchen.'); }
  catch (e) { alert(e.message); }
  $('erefresh').disabled = false;
};
$('mealDialog').firstElementChild.onsubmit = async e => {
  e.preventDefault();
  await change2(db.from('meals').update({ name: $('ename').value.trim(), ingredients: $('eing').value.trim(), ...upload, ...newPhoto, ...(aiNow ? { ai_ingredients: aiNow } : {}) }).eq('id', editMeal.id));
  $('mealDialog').close();
};
// Notiz für alle
async function loadNote() {
  const { data } = await db.from('household_settings').select('*').single();
  if (data && document.activeElement !== $('note')) { $('note').value = data.note || ''; $('noteSave').hidden = true; }
  if (data) $('noteMini').replaceChildren(el('small', '📌 Notiz für alle'), el('div', data.note?.trim() || 'Keine Notiz'));
}
$('note').oninput = () => { $('noteSave').hidden = false; };
$('ephoto').onchange = async () => {
  const file = $('ephoto').files[0];
  if (!file) return;
  newPhoto = { photo: await shrink(file, 800), photo_auto: false };
  $('ephotoState').textContent = 'Foto ausgewählt, die KI liest mit …';
  try {
    const found = jsonFrom(await readAI({ kind: 'dish', image: newPhoto.photo }));
    const text = [].concat(found.ingredients || []).join(', ').slice(0, 600);
    if (text && (!$('eing').value.trim() || confirm('Zutaten durch die aus dem Foto ersetzen?'))) $('eing').value = aiNow = text;
    $('ephotoState').textContent = 'Foto wird mit Speichern übernommen.';
  } catch { $('ephotoState').textContent = 'Foto wird gespeichert, Zutaten ließen sich nicht lesen.'; }
};
$('vcard').onclick = () => { go('pins'); pinTab('voucher'); };
document.querySelectorAll('[data-pin]').forEach(b => b.onclick = () => pinTab(b.dataset.pin));
$('kphoto').onchange = () => { $('kstate').textContent = $('kphoto').files[0] ? 'Foto ausgewählt ✓' : ''; };
$('pinAdd').onsubmit = async e => {
  e.preventDefault();
  try {
    const file = $('kphoto').files[0];
    const { error } = await db.from('pins').insert({ household_id: me.household_id, kind: pinKind, title: $('kname').value.trim(), note: $('knote').value.trim(), day: $('kday').value || null, secret: $('ksecret').checked, ...(file ? { image: await shrink(file, 1000) } : {}) });
    if (fail(error)) return;
    $('pinAdd').reset(); $('kstate').textContent = ''; pinTab(pinKind); loadPins();
  } catch (err) { fail(err); }
};
pinTab('voucher');
let editVoucher;
$('noteMini').onclick = () => go('pins');
$('vephoto').onchange = () => { $('vestate').textContent = $('vephoto').files[0] ? 'Neues Foto ausgewählt ✓' : ''; };
$('vedit').firstElementChild.onsubmit = async e => {
  e.preventDefault();
  try {
    const file = $('vephoto').files[0];
    const { error } = await db.from('vouchers').update({ name: $('vename').value.trim(), note: $('venote').value.trim(), expires: $('vedate').value || null, ...(file ? { image: await shrink(file, 1100) } : {}) }).eq('id', editVoucher.id);
    if (fail(error)) return;
    $('vedit').close(); loadVouchers();
  } catch (err) { fail(err); }
};
for (const [id, again] of [['tsort', () => renderList()], ['msort', () => renderMeals()], ['ssort', () => renderShop()], ['vsort', () => loadVouchers()], ['psort', () => renderPins()]]) {
  try { const v = localStorage.getItem(id); if (v) $(id).value = v; } catch {}
  $(id).onchange = () => { try { localStorage.setItem(id, $(id).value); } catch {} again(); };
}
$('vphoto').onchange = () => { $('vstate').textContent = $('vphoto').files[0] ? 'Foto ausgewählt ✓' : ''; };
$('vadd').onsubmit = async e => {
  e.preventDefault();
  try {
    const file = $('vphoto').files[0];
    const { error } = await db.from('vouchers').insert({ household_id: me.household_id, name: $('vname').value.trim(), note: $('vnote').value.trim(), expires: $('vdate').value || null, ...(file ? { image: await shrink(file, 1100) } : {}) });
    if (fail(error)) return;
    $('vadd').reset(); $('vstate').textContent = '';
    loadVouchers();
  } catch (err) { fail(err); }
};
$('efile').onchange = () => $('efile').files[0] && takeRecipe($('efile').files[0]);
$('pphoto').onchange = async () => {
  pShots = [...pShots, ...$('pphoto').files].slice(-4);
  $('pphoto').value = '';
  if (!pShots.length) return;
  $('pstate').textContent = pShots.length + ' Foto(s) werden erkannt …';
  try {
    const found = jsonFrom(await readAI({ kind: 'food', image: await stitch(pShots) }));
    $('pname').value = String(found.name || '').slice(0, 60);
    $('pdate').value = /^\d{4}-\d{2}-\d{2}$/.test(found.date) ? found.date : '';
    $('pstate').textContent = pShots.length + ' Foto(s) ausgewertet. ' + ($('pdate').value ? 'Bitte prüfen.' : 'Datum fehlt: zweites Foto aufnehmen oder selbst eintragen.');
  } catch (e) { $('pstate').textContent = 'Nicht erkannt: ' + e.message; }
};
$('dphoto').onchange = async () => {
  dShots = [...dShots, ...$('dphoto').files].slice(-4);
  $('dphoto').value = '';
  if (!dShots.length) return;
  $('dstate').textContent = dShots.length + ' Foto(s) werden gelesen …';
  try {
    const image = await stitch(dShots);
    dishFile = { file: image, file_name: 'Foto.jpg', photo: await shrink(dShots[0], 800), photo_auto: false };
    const found = jsonFrom(await readAI({ kind: 'dish', image }));
    if (found.name) $('mname').value = String(found.name).slice(0, 80);
    if (found.ingredients) $('ming').value = aiAdd = [].concat(found.ingredients).join(', ').slice(0, 600);
    $('dstate').textContent = dShots.length + ' Foto(s) ausgewertet. Bitte prüfen. Weitere Seiten kannst du dazunehmen.';
  } catch (e) { $('dstate').textContent = 'Foto wird gespeichert, Erkennung fehlgeschlagen: ' + e.message; }
};
$('dsearch').oninput = renderMeals;
document.querySelectorAll('[data-sub]').forEach(b => b.onclick = () => sub(b.dataset.sub));
sub('dishes');
$('notePush').onclick = async () => {
  if (!$('note').value.trim()) { alert('Die Notiz ist leer.'); return; }
  if (!confirm('Notiz als Nachricht an alle schicken?')) return;
  const saved = await db.from('household_settings').update({ note: $('note').value }).eq('household_id', me.household_id);
  if (fail(saved.error)) return;
  $('noteSave').hidden = true;
  const { data, error } = await db.functions.invoke('smooth-function', { body: { action: 'note' } });
  alert(error || data?.error ? 'Fehler: ' + (error?.message || data.error) : data.sent ? 'An ' + data.sent + ' Gerät(e) geschickt.' : 'Kein Gerät hat Mitteilungen aktiviert.');
};
$('noteSave').onclick = async () => {
  const { error } = await db.from('household_settings').update({ note: $('note').value }).eq('household_id', me.household_id);
  if (!fail(error)) { $('noteSave').hidden = true; loadNote(); }
};
$('new').onclick = () => openEdit(null);
$('edit').firstElementChild.onsubmit = async e => {
  e.preventDefault();
  const a = $('assignee').value, due = $('due').value || null;
  const row = { title: $('title').value.trim(), category_id: Number($('cat').value) || null, task_type: $('type').value,
    priority: $('prio').value, interval_days: Number($('days').value) || null,
    assignee_type: a === 'both' ? 'both' : a ? 'one' : 'unassigned', assignee_member_id: a && a !== 'both' ? a : null };
  if (!row.title) return;
  const res = current
    ? await db.from('tasks').update(row).eq('id', current.id)
    : await db.from('tasks').insert({ ...row, household_id: me.household_id, next_due_date: due }).select('id').maybeSingle();
  if (fail(res.error)) return $('edit').close();
  if (!current || current.title !== row.title) pickIcon(current?.id || res.data?.id, row.title);
  if (current && due !== current.next_due_date) {
    const r = await db.rpc('set_due_date', { p_task: current.id, p_date: due, p_source: 'manual' });
    fail(r.error);
  }
  close('edit');
};
$('archive').onclick = async () => {
  if (!confirm('Aufgabe archivieren? Der Verlauf bleibt erhalten.')) return;
  const { error } = await db.from('tasks').update({ status: 'archived' }).eq('id', current.id);
  if (!fail(error)) close('edit');
};
$('done').firstElementChild.onsubmit = async e => {
  e.preventDefault();
  const id = current.id, p = $('doer').value;
  const { error } = await db.rpc('complete_task', { p_task: id, p_member: p === 'none' ? null : p });
  $('done').close();
  if (fail(error)) return;
  await loadTasks();
  undoId = done.find(c => c.task_id === id)?.id;
  $('toast').hidden = !undoId;
  clearTimeout(window.toastTimer);
  window.toastTimer = setTimeout(() => { $('toast').hidden = true; }, 10000);
  const t = tasks.find(x => x.id === id);
  if (t?.suggested_due_date) openSuggest(t);
};
$('suggest').firstElementChild.onsubmit = async e => {
  e.preventDefault();
  const d = $('sdate').value;
  const { error } = await db.rpc('set_due_date', { p_task: current.id, p_date: d, p_source: d === current.suggested_due_date ? 'suggestion_accepted' : 'manual' });
  $('suggest').close();
  if (!fail(error)) loadTasks();
};
document.addEventListener('visibilitychange', () => { if (!document.hidden && me) load(); });
go('home');
load();
