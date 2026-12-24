const db = supabase.createClient('https://vdjpbjfmdqzpiohjvqxz.supabase.co', 'sb_publishable_1awG_xvHd8ekU2sGUMByow_CkZVsvEk');
const $ = id => document.getElementById(id);
const show = id => ['login', 'who', 'app'].forEach(x => $(x).hidden = x !== id);
const fail = e => { $('msg').textContent = e ? 'Fehler: ' + e.message : ''; return !!e; };
let me;

function go(tab) {
  document.querySelectorAll('[data-tab]').forEach(s => s.hidden = s.dataset.tab !== tab);
  document.querySelectorAll('[data-go]').forEach(b => b.classList.toggle('on', b.dataset.go === tab));
  window.scrollTo(0, 0);
}

async function load() {
  fail();
  const { data: { session } } = await db.auth.getSession();
  if (!session) return show('login');
  const [h, m] = await Promise.all([
    db.from('households').select('name').single(),
    db.from('household_members').select('*').order('created_at')
  ]);
  if (fail(h.error || m.error)) return;
  me = m.data.find(x => x.user_id === session.user.id);
  if (!me.name_chosen) return show('who');
  const hour = new Date().getHours();
  $('hello').textContent = (hour < 11 ? 'Guten Morgen' : hour < 18 ? 'Hallo' : 'Guten Abend') + ', ' + me.display_name + '!';
  $('house').textContent = h.data.name;
  $('date').textContent = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  $('members').textContent = 'Im Haushalt: ' + m.data.map(x => x.display_name).join(', ');
  show('app');
}

$('login').onsubmit = async e => {
  e.preventDefault();
  const { error } = await db.auth.signInWithPassword({ email: $('email').value.trim(), password: $('pw').value });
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
$('logout').onclick = async () => { await db.auth.signOut(); go('home'); load(); };
document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
go('home');
load();
