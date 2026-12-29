// @ts-nocheck
/* TimeLeap app: the whole interface. Runs in the browser. */
let booted = false;
export function boot(supabase){
if (booted) return; booted = true;

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate()+n); return ymd(d); };
const today = () => ymd(new Date());
const uid = () => Math.random().toString(36).slice(2, 9);
const toMin = t => { const [h,m] = String(t||'0:0').split(':').map(Number); return (h||0)*60 + (m||0); };
const toHM = m => `${pad(Math.floor(m/60)%24)}:${pad(m%60)}`;
const fmtT = m => { const h = Math.floor(m/60)%24, mm = m%60; return `${(h%12)||12}:${pad(mm)} ${h<12?'AM':'PM'}`; };
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const COLORS = ['#4f7a52','#3f7f86','#b08a3e','#a5606a','#6a5f8f','#7a6a4f','#5b7fa6','#8a8f3c'];
const icon = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const I = {
  gear: icon('<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>'),
  left: icon('<path d="M15 6l-6 6 6 6"/>'), right: icon('<path d="M9 6l6 6-6 6"/>'),
  back: icon('<path d="M19 12H5M11 6l-6 6 6 6"/>'), x: icon('<path d="M6 6l12 12M18 6 6 18"/>'),
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
  flag: icon('<path d="M5 21V4h12l-2 4 2 4H5"/>'), lock: icon('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
  fire: icon('<path d="M12 21c-4 0-6-3-6-6 0-4 4-6 4-10 3 2 5 5 5 8 1-1 1.5-2 1.5-3 2 2 2.5 4 2.5 5 0 3-3 6-7 6z"/>')
};
const logo = (cls='') => `<svg class="${cls}" viewBox="0 0 64 64" role="img" aria-label="TimeLeap"><use href="#logo"/></svg>`;
const store = { get(){ try { return JSON.parse(localStorage.getItem('timeleap-prefs')||'null'); } catch { return null; } }, set(v){ try { localStorage.setItem('timeleap-prefs', JSON.stringify(v)); } catch {} } };

/* ---------------- state ---------------- */
function seed(){
  const t = today(), dow = pd(t).getDay();
  const mon = addDays(t, -((dow+6)%7));
  const cats = [{id:'school',name:'School',color:COLORS[0]},{id:'work',name:'Work',color:COLORS[1]},{id:'personal',name:'Personal',color:COLORS[2]},{id:'health',name:'Health',color:COLORS[3]}];
  return {
    view:'landing', mode:'student', authView:'choose', user:null, sample:true,
    skin:'sage', hue:140,
    feat:{calendar:true,schedule:true,todo:true,projects:true,timer:true,music:false,apps:false},
    solo:null, order:['schedule','todo','projects','timer','music'], hoursOpen:false,
    month:t.slice(0,7), sel:t, todoFilter:'all',
    categories:cats,
    events:[
      {id:uid(),title:'Calculus lecture',date:mon,time:'09:00',dur:90,cat:'school',repeat:'weekly',commute:20,cal:'personal'},
      {id:uid(),title:'Calculus lecture',date:addDays(mon,2),time:'09:00',dur:90,cat:'school',repeat:'weekly',commute:20,cal:'personal'},
      {id:uid(),title:'Soccer practice',date:addDays(mon,3),time:'17:00',dur:90,cat:'health',repeat:'weekly',commute:15,cal:'personal'},
      {id:uid(),title:'Biology lab report due',date:addDays(t,2),time:'23:00',dur:30,cat:'school',repeat:'once',commute:0,cal:'personal'},
      {id:uid(),title:'Team standup',date:mon,time:'09:30',dur:15,cat:'work',repeat:'daily',commute:0,cal:'work',priority:'med'},
      {id:uid(),title:'Client review',date:addDays(t,1),time:'14:00',dur:60,cat:'work',repeat:'once',commute:0,cal:'work',priority:'high',prep:15}
    ],
    blocks:[], activities:[{name:'Study for calculus',hours:5,cat:'school',weight:40},{name:'Biology reading',hours:3,cat:'school',weight:25}],
    wactivities:[{name:'Deep work: Q1 report',hours:6,cat:'work',weight:'high'},{name:'Email and admin',hours:2,cat:'work',weight:'low'}],
    todos:[
      {id:'t1',text:'Finish problem set 4',cat:'school',done:false,mode:'student'},
      {id:'t2',text:'Read chapter 6 of Biology',cat:'school',done:false,mode:'student'},
      {id:'t3',text:'Buy a new notebook',cat:'personal',done:true,mode:'student'},
      {id:'t4',text:'Collect sales numbers',cat:'work',done:false,mode:'work',date:t},
      {id:'t5',text:'Draft Q1 report',cat:'work',done:false,mode:'work',after:'t4',date:addDays(t,1)}
    ],
    timer:{study:25,brk:5,sound:'chime',quote:"You've got this. One step at a time.",task:'',est:30},
    projects:[], sessions:[{task:'Draft Q1 report',est:120,actual:95},{task:'Collect sales numbers',est:60,actual:80}],
    settings:{remind:15,custom:45,notif:true,buffer:10,focus:false,asked:false},
    cals:{work:true,personal:true}
  };
}
function blank(){
  return Object.assign(seed(), {events:[], todos:[], sessions:[], blocks:[], projects:[], sample:false,
    activities:[{name:'',hours:2,cat:'school',weight:20}], wactivities:[{name:'',hours:2,cat:'work',weight:'med'}]});
}
const TRANSIENT = ['view','authView','editing','hoursOpen','user'];
let S = Object.assign(blank(), store.get() || {});
S.view = 'landing';
let session = null, saveTimer = null;
const persistable = () => { const o = {}; for (const k in S) if (!TRANSIENT.includes(k)) o[k] = S[k]; return o; };
async function pushState(){
  if (!supabase || !session) return;
  const { error } = await supabase.from('user_state').upsert({ user_id: session.user.id, data: persistable(), updated_at: new Date().toISOString() });
  if (error) toast('Couldn’t save to your account. Check your connection.');
}
async function loadUser(sess){
  session = sess;
  const u = sess.user;
  const { data, error } = await supabase.from('user_state').select('data').eq('user_id', u.id).maybeSingle();
  if (error) toast('Couldn’t load your saved data. Check that the database is set up (see README).');
  const keep = { view:S.view, mode:S.mode, skin:S.skin, hue:S.hue };
  S = Object.assign(blank(), keep, data?.data || {}, { view:keep.view, mode:keep.mode, authView:'choose' });
  S.user = { name: u.user_metadata?.full_name || '', email: u.email };
}
const T = { left: S.timer.study*60, total: S.timer.study*60, run:false, phase:'study', id:null };
let fb = null; // feedback modal state
const save = () => { store.set({skin:S.skin, hue:S.hue}); if (!supabase || !session) return; clearTimeout(saveTimer); saveTimer = setTimeout(pushState, 800); };

/* ---------------- themes ---------------- */
const SKINS = {
  sageWork:{bg:'#DCEAF3',bg2:'#C9DDEA',bg3:'#EBF3F8',dark:'#34506A',dark2:'#4E6E87',mid:'#A9C9DF',accent:'#6F8FA8',ink:'#24384A',soft:'#4E6378',onDark:'#FFFFFF',line:'#A9C3D6',field:'#FFFFFF',blue:'#A9C9DF',blue2:'#E2EEF5',blueDeep:'#4E6E87'},
  sage:{bg:'#D5F0C0',bg2:'#C6E6AE',bg3:'#E7F7DB',dark:'#2E4A33',dark2:'#3D5E42',mid:'#8FAE8B',accent:'#7E8F4E',ink:'#23402A',soft:'#4C6A4F',onDark:'#FFFFFF',line:'#A9C99A',field:'#FFFFFF',blue:'#A9C9DF',blue2:'#E2EEF5',blueDeep:'#4E6E87'},
  midnight:{bg:'#1B2430',bg2:'#26323F',bg3:'#212B37',dark:'#2C3D2F',dark2:'#3A2E25',mid:'#4A5A6A',accent:'#8E9F6E',ink:'#DFE3D6',soft:'#AEB6AA',onDark:'#E8EAD8',line:'#36444F',field:'#28333F',scheme:'dark'},
  cloudy:{bg:'#E4ECF2',bg2:'#D6E2EA',bg3:'#F4F5F0',dark:'#6F879C',dark2:'#8399AB',mid:'#E3D9A8',accent:'#B8A45E',ink:'#2F4152',soft:'#5B6B79',onDark:'#FFFFFF',line:'#C7D3DC',field:'#FFFFFF'},
  meadow:{bg:'#E3EFD3',bg2:'#D2E4BC',bg3:'#F5F1E1',dark:'#4F7A45',dark2:'#7E6143',mid:'#A9C9E2',accent:'#C9962E',ink:'#2F3D22',soft:'#5C6A4C',onDark:'#FFFFFF',line:'#C8D7B0',field:'#FFFDF5',font:'"Caveat",cursive',display:'"Caveat",cursive',scale:1.3},
  arcade:{bg:'#2F3437',bg2:'#3A4044',bg3:'#363C40',dark:'#4E8B88',dark2:'#5A6064',mid:'#7A8286',accent:'#C98F3A',ink:'#E8D6AE',soft:'#B9AE94',onDark:'#F3E9CF',line:'#4D5458',field:'#2A2E31',font:'"VT323",monospace',display:'"VT323",monospace',scale:1.25,scheme:'dark'}
};
function customSkin(h){ return {bg:`hsl(${h} 42% 85%)`,bg2:`hsl(${h} 36% 78%)`,bg3:`hsl(${h} 48% 92%)`,dark:`hsl(${h} 26% 25%)`,dark2:`hsl(${h} 22% 32%)`,mid:`hsl(${h} 18% 62%)`,accent:`hsl(${h} 30% 42%)`,ink:`hsl(${h} 32% 18%)`,soft:`hsl(${h} 18% 34%)`,onDark:'#FFFFFF',line:`hsl(${h} 28% 72%)`,field:'#FFFFFF'}; }
function applySkin(){
  // TimeLeap Sage: Student mode is green, Work mode is blue (landing page shows both)
  const k = S.skin==='custom' ? customSkin(S.hue) : (S.skin==='sage' && S.mode==='work' && S.view!=='landing') ? SKINS.sageWork : SKINS[S.skin] || SKINS.sage;
  const r = document.documentElement.style;
  for (const v of ['bg','bg2','bg3','dark','dark2','mid','accent','ink','soft','onDark','line','field']) r.setProperty('--'+v, k[v]);
  r.setProperty('--blue', k.blue || k.mid); r.setProperty('--blue2', k.blue2 || k.bg3); r.setProperty('--blueDeep', k.blueDeep || k.dark2);
  r.setProperty('--font', k.font || '"Times New Roman",Times,Georgia,serif');
  r.setProperty('--display', k.display || '"Cormorant SC","Times New Roman",serif');
  r.setProperty('--scale', k.scale || 1);
  r.setProperty('color-scheme', k.scheme || 'light');
}
const SCENES = {
  midnight:`<svg viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice"><rect width="120" height="70" fill="#1d2a3a"/><g fill="#e8e4d0"><circle cx="18" cy="12" r=".8"/><circle cx="50" cy="7" r=".7"/><circle cx="70" cy="17" r=".8"/><circle cx="106" cy="30" r=".7"/><circle cx="34" cy="24" r=".6"/></g><path d="M92 12a9 9 0 1 0 9 12 7 7 0 1 1-9-12z" fill="#e8dfb8"/><path d="M0 70V48l22-18 18 14 24-22 26 24 14-10 16 12v22z" fill="#2c3d2f"/><path d="M0 70V58l30-10 30 12 30-8 30 10v8z" fill="#3a2e25"/></svg>`,
  cloudy:`<svg viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice"><rect width="120" height="70" fill="#c9dcea"/><circle cx="88" cy="28" r="12" fill="#f1e3a6"/><path d="M58 40c0-6 8-8 11-4 2-6 12-6 13 0 6-1 9 6 3 8H60c-3 0-3-4-2-4z" fill="#f7f5ee"/><path d="M8 24c0-5 7-7 10-3 2-5 11-5 12 0 5 0 7 5 2 7H10c-3 0-3-4-2-4z" fill="#f7f5ee"/><path d="M84 54c0-4 5-5 7-2 1-4 8-4 9 0 4 0 5 4 1 5H86c-2 0-2-3-2-3z" fill="#f7f5ee"/><rect y="60" width="120" height="10" fill="#e9e3c8"/></svg>`,
  meadow:`<svg viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice"><rect width="120" height="70" fill="#a9c9e2"/><path d="M0 44c20-10 40-10 60-2s40 6 60-4v32H0z" fill="#7fae6a"/><path d="M0 58c30-8 60-6 120 0v12H0z" fill="#5f8f4e"/><rect x="70" y="30" width="22" height="16" fill="#e0c08a"/><path d="M68 31l13-10 13 10z" fill="#9a5b3a"/><rect x="78" y="37" width="6" height="9" fill="#6b4a2e"/><path d="M70 46c2-5 0-10 3-14M92 46c-2-6 1-9-1-14" stroke="#4f7a45" fill="none"/><rect x="18" y="34" width="16" height="12" fill="#d9b98a"/><path d="M16 35l10-8 10 8z" fill="#8a5a3a"/><g><circle cx="12" cy="60" r="1.8" fill="#e8b84a"/><circle cx="24" cy="63" r="1.8" fill="#d97a8a"/><circle cx="40" cy="60" r="1.8" fill="#f2f0e6"/><circle cx="100" cy="62" r="1.8" fill="#d97a8a"/><circle cx="110" cy="59" r="1.8" fill="#e8b84a"/></g><ellipse cx="58" cy="63" rx="6" ry="3" fill="#d9a066"/><circle cx="63" cy="61.5" r="2.4" fill="#d9a066"/><path d="M62 59.5l.6-1.6.9 1.4M64 59.5l.5-1.6.9 1.4" fill="#d9a066"/><path d="M52.5 63c-2 0-3-1.5-2-2.5" stroke="#d9a066" fill="none"/></svg>`,
  arcade:`<svg viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges"><rect width="120" height="70" fill="#3a3f42"/><rect y="40" width="120" height="30" fill="#2b2f31"/><rect y="36" width="120" height="4" fill="#c98f3a" opacity=".7"/><rect x="10" y="20" width="12" height="20" fill="#4e8b88"/><rect x="26" y="12" width="10" height="28" fill="#5a6064"/><rect x="40" y="24" width="14" height="16" fill="#4e8b88"/><rect x="60" y="8" width="8" height="32" fill="#5a6064"/><rect x="72" y="18" width="14" height="22" fill="#4e8b88"/><rect x="92" y="14" width="10" height="26" fill="#5a6064"/><rect x="104" y="26" width="10" height="14" fill="#4e8b88"/><rect x="88" y="6" width="8" height="8" fill="#c98f3a"/><g fill="#c98f3a"><rect x="14" y="28" width="3" height="3"/><rect x="30" y="20" width="3" height="3"/><rect x="44" y="30" width="3" height="3"/><rect x="62" y="16" width="3" height="3"/><rect x="76" y="26" width="3" height="3"/><rect x="95" y="22" width="3" height="3"/></g></svg>`,
  sage:`<svg viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice"><rect width="120" height="70" fill="#8FAE8B"/><path d="M0 52c30-8 60-8 120 0v18H0z" fill="#7d9c79" opacity=".6"/></svg>`
};
const sprite = (flip) => `<svg class="sprite" viewBox="0 0 44 44" aria-hidden="true" style="${flip?'transform:scaleX(-1)':''}"><path d="M22 4c-3 4-1 7 0 8 1-1 3-4 0-8z" fill="#6f9a52"/><path d="M22 12c6-3 9 0 8 2-3 1-6 0-8-2z" fill="#86b064"/><ellipse cx="22" cy="28" rx="13" ry="12" fill="#f3ead2" stroke="#7e6143" stroke-width="1.2"/><circle cx="17.5" cy="26" r="1.6" fill="#3a2e25"/><circle cx="26.5" cy="26" r="1.6" fill="#3a2e25"/><path d="M19.5 31c1.5 1.2 3.5 1.2 5 0" stroke="#3a2e25" stroke-width="1.2" fill="none" stroke-linecap="round"/><circle cx="14.5" cy="30" r="1.8" fill="#e9a9a0" opacity=".7"/><circle cx="29.5" cy="30" r="1.8" fill="#e9a9a0" opacity=".7"/></svg>`;

/* ---------------- data helpers ---------------- */
const cat = id => S.categories.find(c => c.id === id) || {name:'None',color:'#7a8a7a'};
function occurs(ev, date){
  if (date < ev.date) return false;
  if (date === ev.date) return true;
  if (ev.repeat === 'daily') return true;
  if (ev.repeat === 'weekly') return pd(date).getDay() === pd(ev.date).getDay();
  if (ev.repeat === 'monthly') return pd(date).getDate() === pd(ev.date).getDate();
  return false;
}
const evVisible = ev => S.mode === 'work' ? !!S.cals[ev.cal || 'personal'] : ev.cal !== 'work';
const eventsOn = date => S.events.filter(e => evVisible(e) && occurs(e, date)).sort((a,b) => toMin(a.time) - toMin(b.time));
const blocksOn = date => S.blocks.filter(b => b.mode === S.mode && b.dow === pd(date).getDay()).sort((a,b) => a.start - b.start);
const myTodos = () => S.todos.filter(t => t.mode === S.mode);
const blocked = t => { const d = t.after && S.todos.find(x => x.id === t.after); return !!(d && !d.done); };
function effDate(t, depth=0){
  if (!t.date) return null;
  const d = t.after && S.todos.find(x => x.id === t.after);
  if (d && !d.done && depth < 20){ const dd = effDate(d, depth+1) || today(); const next = addDays(dd > today() ? dd : today(), 1); return next > t.date ? next : t.date; }
  return t.date;
}
function critical(){
  const soon = addDays(today(), 2);
  return myTodos().filter(t => !t.done && !blocked(t) && ((effDate(t) && effDate(t) <= soon) || S.todos.some(o => !o.done && o.after === t.id)));
}
function featList(){ return S.mode === 'work' ? ['calendar','schedule','todo','projects','timer','music','apps'] : ['calendar','schedule','todo','timer','music','apps']; }
const FEATS = {calendar:'Calendar',schedule:'Schedule',todo:'To-do list',projects:'Projects',timer:'Timer',music:'Music',apps:'Apps'};
const PRIORITY = ['calendar','todo','schedule','projects','timer','music'];
function cards(){
  if (S.settings.focus) return ['timer','todo'];
  if (S.solo && featList().includes(S.solo)) return [S.solo];
  const on = featList().filter(k => S.feat[k]);
  if (on.includes('apps')) return ['apps'];
  if (!on.length) return [];
  const main = PRIORITY.find(k => on.includes(k)) || on[0];
  const rest = on.filter(k => k !== main).sort((a,b) => S.order.indexOf(a) - S.order.indexOf(b));
  return [main, ...rest];
}

/* ---------------- views ---------------- */
function vLanding(){
  const ic = p => `<span class="fi">${icon(p)}</span>`;
  const letters = 'TimeLeap'.split('').map((c, i) => `<span style="--i:${i}">${c}</span>`).join('');
  const ticks = Array.from({length:60}, (_, i) => `<line x1="300" y1="${i%5?16:8}" x2="300" y2="${i%5?26:34}" transform="rotate(${i*6} 300 300)" />`).join('');
  const dial = `<svg class="dial" viewBox="0 0 600 600" aria-hidden="true"><circle cx="300" cy="300" r="292" class="ring"/><circle cx="300" cy="300" r="250" class="ring dash"/><g class="ticks">${ticks}</g><g class="sweep"><line x1="300" y1="300" x2="300" y2="40"/><circle cx="300" cy="300" r="6"/></g></svg>`;
  const floats = `<div class="floats" aria-hidden="true">
      <div class="fl f1"><span class="dot" style="--c:#4f7a52"></span><div><b>Calculus lecture</b><small>Mon · 9:00 AM</small></div></div>
      <div class="fl f2"><span class="chk">✓</span><div><b>Finish problem set 4</b><small>School · done</small></div></div>
      <div class="fl f3"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" class="t1"/><circle cx="20" cy="20" r="16" class="t2"/></svg><div><b>24:58</b><small>Study time</small></div></div>
      <div class="fl f4"><span class="spk">✦</span><div><b>Week planned</b><small>10 study blocks added</small></div></div>
    </div>`;
  const liveLogo = `<svg class="logo live" viewBox="0 0 64 64" role="img" aria-label="TimeLeap logo"><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><g class="bells"><path d="M9 17a9 9 0 0 1 13-8"/><path d="M55 17a9 9 0 0 0-13-8"/></g><rect x="28" y="4" width="8" height="4" rx="1.5"/><path d="M32 8v3"/><circle cx="32" cy="36" r="22"/><path class="hand hm" d="M32 36 46 24"/><path class="hand hh" d="M32 36 18 46"/><path d="M17 52l-4 6M47 52l4 6"/></g><text x="22" y="32" fill="currentColor" font-family="Times New Roman,serif" font-weight="700" font-size="13" text-anchor="middle">L</text><text x="42" y="49" fill="currentColor" font-family="Times New Roman,serif" font-weight="700" font-size="13" text-anchor="middle">T</text></svg>`;
  let cal = '';
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++){ const k = r*7+c; cal += `<rect class="${[9,17,24].includes(k)?'hl':''}" style="--d:${[9,17,24].indexOf(k)}" x="${10+c*18}" y="${28+r*17}" width="14" height="13" rx="3"/>`; }
  const howArt = [
    `<svg viewBox="0 0 140 100" class="mini cal-mini" aria-hidden="true"><rect x="4" y="4" width="132" height="92" rx="10" class="frame"/><rect x="10" y="10" width="60" height="9" rx="4" class="bar"/><circle cx="124" cy="14.5" r="6" class="plus-dot"/><path d="M124 11.5v6M121 14.5h6" class="plus-x"/>${cal}</svg>`,
    `<svg viewBox="0 0 140 100" class="mini sched-mini" aria-hidden="true"><rect x="4" y="4" width="132" height="92" rx="10" class="frame"/>${[22,42,62,82].map(y => `<path d="M12 ${y}h116" class="line"/>`).join('')}${[[30,16,60],[30,36,40],[76,46,48],[30,66,70]].map(([x,y,w], i) => `<rect class="sb" style="--d:${i}" x="${x}" y="${y}" width="${w}" height="13" rx="4"/>`).join('')}<g class="spark"><path d="M118 72l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/></g></svg>`,
    `<svg viewBox="0 0 140 100" class="mini timer-mini" aria-hidden="true"><rect x="4" y="4" width="132" height="92" rx="10" class="frame"/><circle cx="70" cy="50" r="32" class="track"/><circle cx="70" cy="50" r="32" class="prog"/><path d="M65 41l13 9-13 9z" class="play"/></svg>`
  ];
  const how = [
    ['Add what’s already happening','Put your classes, practices, meetings and deadlines on the calendar with the + button. Pick a category color and how often it repeats.'],
    ['Let TimeLeap plan your week','List what you need time for each week. TimeLeap fits it around your events, gives important classes extra time and keeps breaks between meetings.'],
    ['Focus and finish','Start the timer, check things off and watch your progress. Need more time on something? Press “More” and your schedule reshuffles itself.']
  ];
  const feats = [
    ['<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>','Calendar','See the whole month, jump between months and click any day to open its schedule.'],
    ['<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7 7h10M7 12h6M7 17h8"/>','AI schedule','A weekly plan built around your events, with grade weights for school and priorities for work.'],
    ['<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M11 6h9M11 12h9M11 18h9"/>','To-do list','Your own color categories that match the calendar, so every event shows what you need to do for it.'],
    ['<circle cx="12" cy="13" r="8"/><path d="M12 13V9M10 2h4"/>','Focus timer','Set study and break lengths, pick an alarm and keep a quote that keeps you going.'],
    ['<path d="M5 21V4h12l-2 4 2 4H5"/>','Project tracker','Type a goal and get small steps with milestones, each one waiting on the step before it.'],
    ['<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/>','Themes','Midnight Forest, Cloudy Sky, Cozy Meadow, Retro Arcade, or any color you pick.'],
    ['<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>','Reminders','A heads-up 15 or 30 minutes before events, or whatever time you choose.'],
    ['<path d="M5 16V12l2-5h10l2 5v4"/><path d="M3 16h18v2H3z"/>','Commute time','Add travel time to any event so your schedule leaves room to get there.'],
    ['<path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0zM12 17v4"/>','Connected apps','Bring in calendars from Canvas, Google, Outlook and more as an .ics file.']
  ];
  const modes = [
    ['student','Student mode',['Grade weights so the classes that count most get more study time','Canvas and Google Classroom calendars','Study and break timer with your own quote','School, health and personal categories']],
    ['work','Work mode',['Project tracker that breaks goals into steps and milestones','Automatic buffers so meetings never run back to back','Work and personal calendars, shown separately or merged','Estimated vs actual hours from your focus sessions']]
  ];
  const themes = [['sage','TimeLeap Sage'],['midnight','Midnight Forest'],['cloudy','Cloudy Sky'],['meadow','Cozy Meadow'],['arcade','Retro Arcade']];
  return `<main class="lp">
    <section class="hero">
      <nav class="lp-nav" aria-label="Account">
        <span class="brand"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#logo"/></svg>TimeLeap</span>
        <span class="row" style="gap:10px">${S.user
          ? `<span class="who">Signed in${S.user.name ? ' as ' + esc(String(S.user.name).split(' ')[0]) : ''}</span><button class="btn sm" data-a="go" data-k="dash">My dashboard</button><button class="btn sm ghost" data-a="signout">Sign out</button>`
          : `<button class="btn sm ghost" data-a="navAuth" data-k="login">Log in</button><button class="btn sm" data-a="navAuth" data-k="signup">Sign up</button>`}</span>
      </nav>
      ${dial}${floats}
      <div class="glow" aria-hidden="true"></div>
      ${liveLogo}
      <h1 class="ttl" aria-label="TimeLeap">${letters}</h1>
      <p class="motto fade" style="--d:.9s">Live your life free, we’ll manage your time</p>
      <p class="lead fade" style="--d:1.1s">TimeLeap organizes your calendar, scheduling, to-do lists and focus timer in one AI-powered place, so planning takes minutes and the rest of your day is yours.</p>
      <div class="row fade" style="--d:1.3s;justify-content:center;gap:20px">
        <button class="btn big" data-a="pickMode" data-k="student">Student</button>
        <button class="btn big" data-a="pickMode" data-k="work">Work</button>
      </div>
      <a class="cue fade" style="--d:1.6s" href="#how" data-a="scrollHow">See how it works<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></a>
    </section>

    <section class="band" id="how"><div class="wrap">
      <h2 class="sh rv">Three steps to a calmer week</h2>
      <div class="how">${how.map(([h, p], i) => `<article class="how-card rv"><div class="how-art">${howArt[i]}</div><span class="step-n">${i+1}</span><h3>${h}</h3><p>${p}</p></article>`).join('')}</div>
    </div></section>

    <section class="band alt"><div class="wrap">
      <h2 class="sh rv">Everything in one place</h2>
      <p class="sub rv">Tick the features you want on your dashboard. Your main view sits in the middle and the rest line up beside it as cards you can drag around.</p>
      <div class="feat-grid">${feats.map(([p, h, t]) => `<article class="fcard rv">${ic(p)}<h3>${h}</h3><p>${t}</p></article>`).join('')}</div>
    </div></section>

    <section class="band"><div class="wrap">
      <h2 class="sh rv">Made for school and for work</h2>
      <div class="modes">${modes.map(([k, h, items]) => `<article class="mode-card rv"><h3>${h}</h3><ul>${items.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn" data-a="pickMode" data-k="${k}">Start in ${h}</button></article>`).join('')}</div>
    </div></section>

    <section class="band alt"><div class="wrap">
      <h2 class="sh rv">Make it feel like yours</h2>
      <p class="sub rv">Five themes change the colors, fonts and the picture behind your timer. Or pick any color and the whole app re-shades around it.</p>
      <div class="theme-strip">${themes.map(([k, n]) => `<figure class="tcard rv">${SCENES[k]}<figcaption>${n}</figcaption></figure>`).join('')}</div>
    </div></section>

    <section class="cta"><div class="wrap">
      <h2 class="rv">Ready to take the leap?</h2>
      <p class="rv">Choose how you’ll use TimeLeap. You can switch any time.</p>
      <div class="row rv" style="justify-content:center;gap:16px"><button class="btn light big" data-a="pickMode" data-k="student">Student</button><button class="btn light big" data-a="pickMode" data-k="work">Work</button></div>
    </div></section>
    <footer class="lp-foot">TimeLeap · Live your life free, we’ll manage your time</footer>
  </main>`;
}
function vAuth(){
  const label = S.mode === 'work' ? 'Work' : 'Student';
  let body;
  if (S.authView === 'choose') body = `<div class="auth-card" style="align-items:center"><h2>Welcome</h2>
      <button class="btn" data-a="authView" data-k="signup">Sign up</button>
      <button class="btn ghost" data-a="authView" data-k="login">Log in</button></div>`;
  else if (S.authView === 'signup') body = `<form class="auth-card" data-f="signup"><h2>Sign up</h2>
      <label class="f">First and last name<input id="su-name" name="name" required autocomplete="name"></label>
      <label class="f">Email address<input id="su-email" name="email" type="email" required autocomplete="email"></label>
      <label class="f">Password<input id="su-pass" name="password" type="password" required minlength="8" autocomplete="new-password"></label>
      <button class="btn" id="su-go">Create account</button>
      <p class="notice" id="auth-msg" role="status"></p>
      <button type="button" class="linkbtn" data-a="authView" data-k="login">Already have an account?</button></form>`;
  else body = `<form class="auth-card" data-f="login"><h2>Log in</h2>
      <label class="f">First and last name<input id="li-name" name="name" required autocomplete="name"></label>
      <label class="f">Email address<input id="li-email" name="email" type="email" required autocomplete="email"></label>
      <label class="f">Password<input id="li-pass" name="password" type="password" required autocomplete="current-password"></label>
      <button class="btn" id="li-go">Log in</button>
      <p class="notice" id="auth-msg" role="status"></p>
      <button type="button" class="linkbtn" data-a="forgot">Forgot password?</button>
      <button type="button" class="linkbtn" data-a="authView" data-k="signup">New here? Sign up</button></form>`;
  return `<header class="top"><button class="icon logo-btn" data-a="home" aria-label="TimeLeap home">${logo()}</button><h1>Sign up / Log in for ${label}</h1></header>
    <main class="auth-main">${body}</main>`;
}
function vDash(){
  const list = featList(), cs = cards();
  const nav = list.map(k => `<div class="feat${S.solo===k?' solo':''}"><input type="checkbox" id="ft-${k}" data-c="feat" data-k="${k}" ${S.feat[k]?'checked':''} aria-label="Show ${FEATS[k]}"><button class="fname" data-a="pick" data-k="${k}" data-solo="${k}" title="Double-click to show only ${FEATS[k]}">${FEATS[k]}</button></div>`).join('');
  const banners = [];
  if (!S.settings.asked) banners.push(`<div class="banner"><span style="flex:1">Want reminders ${S.settings.remind === 'custom' ? S.settings.custom : S.settings.remind} minutes before your events?</span><button class="btn sm" data-a="remind" data-k="yes">Yes, remind me</button><button class="btn sm ghost" data-a="remind" data-k="no">Not now</button></div>`);
  if (S.settings.focus) banners.push(`<div class="banner"><span style="flex:1">Focus mode is on. Only your timer and to-do list are showing.</span><button class="btn sm" data-a="focusOff">Turn off</button></div>`);
  if (S.solo) banners.push(`<div class="banner"><span style="flex:1">Showing only ${FEATS[S.solo]}.</span><button class="btn sm" data-a="unsolo">Show all checked</button></div>`);
  let board;
  if (!cs.length) board = `<div class="card"><h2 style="margin:0 0 6px">Nothing selected</h2><p class="muted">Tick a feature on the left to bring it up.</p></div>`;
  else {
    const [main, ...rest] = cs;
    board = `<div>${card(main, true)}</div>${rest.length ? `<div class="stack">${rest.map(k => card(k, false)).join('')}</div>` : ''}`;
  }
  return `<header class="top">
      <button class="icon logo-btn" data-a="home" aria-label="TimeLeap home">${logo()}</button>
      <div class="mode" role="group" aria-label="Mode"><button class="${S.mode==='student'?'on':''}" data-a="mode" data-k="student">Student mode</button><button class="${S.mode==='work'?'on':''}" data-a="mode" data-k="work">Work mode</button></div>
      <button class="icon gear" data-a="go" data-k="settings" aria-label="Settings">${I.gear}</button>
    </header>
      ${S.mode==='work' ? `<div class="cals" aria-label="Calendars"><span class="muted">Calendars:</span><label><input type="checkbox" id="cal-work" data-c="cal" data-k="work" ${S.cals.work?'checked':''}>Work</label><label><input type="checkbox" id="cal-personal" data-c="cal" data-k="personal" ${S.cals.personal?'checked':''}>Personal</label></div>` : ''}
    <div class="dash">
      <aside class="side-nav" aria-label="Features">${nav}<p class="hint">Tick to show. Double-click a name to see only that one. Drag the cards on the right to reorder.${S.sample ? '<br><br>Sample events and tasks are filled in to show how it works. Clear them in Settings.' : ''}</p></aside>
      <main class="board${cs.length < 2 ? ' one' : ''}">${banners.join('')}${board}</main>
    </div>
    ${S.mode==='work' ? `<button class="hours-tab" data-a="hours">Hours summary</button>${S.hoursOpen ? vHours() : ''}` : ''}`;
}
function card(k, main){
  const drag = main ? '' : `draggable="true" data-card="${k}"`;
  const grip = main ? '' : `<span class="grip" title="Drag to reorder" aria-hidden="true">⋮⋮</span>`;
  const body = {calendar:cCalendar,schedule:cSchedule,todo:cTodo,projects:cProjects,timer:cTimer,music:cMusic,apps:cApps}[k](main);
  return `<section class="card" id="card-${k}" ${drag}>${body.replace('<!--grip-->', grip)}</section>`;
}
function cCalendar(main){
  const [y, m] = S.month.split('-').map(Number);
  const first = new Date(y, m-1, 1), start = addDays(ymd(first), -first.getDay());
  const t = today(), sprites = S.skin === 'meadow' ? sprite(false) + sprite(true) : '';
  let cells = DOW.map(d => `<div class="dow">${d}</div>`).join('');
  for (let i = 0; i < 42; i++){
    const d = addDays(start, i), evs = eventsOn(d), inMonth = pd(d).getMonth() === m-1;
    if (i >= 35 && !inMonth) break;
    cells += `<div class="day${inMonth?'':' out'}${d===t?' today':''}${d===S.sel?' sel':''}" data-a="selDay" data-k="${d}" role="button" tabindex="0" aria-label="${d}">
      <span class="n">${pd(d).getDate()}</span>
      ${evs.slice(0,2).map(e => `<button class="chip" style="--c:${cat(e.cat).color}" data-a="editEv" data-k="${e.id}" title="${esc(e.title)}">${esc(e.title)}</button>`).join('')}
      ${evs.length > 2 ? `<span class="more-n">+${evs.length-2} more</span>` : ''}</div>`;
  }
  return `<div class="card-h"><!--grip--><div class="month"><button class="icon" data-a="month" data-k="-1" aria-label="Previous month">${I.left}</button><h2>${MONTHS[m-1]} ${y}</h2><button class="icon" data-a="month" data-k="1" aria-label="Next month">${I.right}</button></div>
    ${sprites ? `<div class="sprites">${sprites}</div>` : ''}
    <button class="btn sm ghost" data-a="moreTime">More</button>
    <button class="plus" data-a="newEv" aria-label="Add event">+</button></div>
    <div class="cal">${cells}</div>`;
}
const PX = 0.75, DAY0 = 6*60, DAY1 = 23*60;
function cSchedule(){
  const sel = S.sel, mon = addDays(sel, -((pd(sel).getDay()+6)%7));
  const week = Array.from({length:7}, (_, i) => addDays(mon, i)).map(d => `<button class="${d===sel?'on':''}" data-a="selDay" data-k="${d}">${DOW[pd(d).getDay()]}<br>${pd(d).getDate()}</button>`).join('');
  let hrs = '';
  for (let h = DAY0; h <= DAY1; h += 60) hrs += `<div class="hr" style="top:${(h-DAY0)*PX}px">${fmtT(h).replace(':00','')}</div>`;
  const pos = (s, d) => `top:${(Math.max(s,DAY0)-DAY0)*PX}px;height:${Math.max(d*PX,18)}px`;
  let items = '';
  for (const e of eventsOn(sel)){
    const s = toMin(e.time), c = cat(e.cat).color;
    if (e.commute) items += `<div class="blk pad" style="--c:${c};${pos(s-e.commute, e.commute)}">Commute ${e.commute}m</div>`;
    if (S.mode==='work' && e.prep) items += `<div class="blk pad" style="--c:${c};${pos(s-e.prep-(e.commute||0), e.prep)}">Prep ${e.prep}m</div>`;
    if (S.mode==='work' && S.settings.buffer) items += `<div class="blk pad" style="--c:${c};${pos(s+e.dur, S.settings.buffer)}">Buffer ${S.settings.buffer}m</div>`;
    items += `<button class="blk" style="--c:${c};${pos(s, e.dur)}" data-a="editEv" data-k="${e.id}"><b>${esc(e.title)}</b> <small>${fmtT(s)}</small></button>`;
  }
  for (const b of blocksOn(sel)) items += `<button class="blk gen" style="--c:${cat(b.cat).color};${pos(b.start, b.dur)}" data-a="editBlk" data-k="${b.id}"><b>${esc(b.title)}</b> <small>${fmtT(b.start)} · ${b.dur}m</small></button>`;
  const work = S.mode === 'work', acts = work ? S.wactivities : S.activities;
  const catOpts = sel => S.categories.map(c => `<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(c.name)}</option>`).join('');
  const rows = acts.map((a, i) => `<div class="act">
      <label class="f">Activity<input id="ac-n-${i}" data-c="act" data-i="${i}" data-k="name" value="${esc(a.name)}"></label>
      <label class="f">Hrs/wk<input id="ac-h-${i}" type="number" min="0" step="0.5" data-c="act" data-i="${i}" data-k="hours" value="${a.hours}"></label>
      <label class="f">Category<select id="ac-c-${i}" data-c="act" data-i="${i}" data-k="cat">${catOpts(a.cat)}</select></label>
      ${work ? `<label class="f">Priority<select id="ac-w-${i}" data-c="act" data-i="${i}" data-k="weight">${['high','med','low'].map(p => `<option ${a.weight===p?'selected':''} value="${p}">${p==='med'?'Medium':p[0].toUpperCase()+p.slice(1)}</option>`).join('')}</select></label>`
             : `<label class="f">Grade %<input id="ac-w-${i}" type="number" min="0" max="100" data-c="act" data-i="${i}" data-k="weight" value="${a.weight}"></label>`}
      <button class="icon" data-a="delAct" data-k="${i}" aria-label="Remove activity">${I.x}</button></div>`).join('');
  return `<div class="card-h"><!--grip--><h2>Schedule · ${pd(sel).toLocaleDateString(undefined,{weekday:'long',month:'short',day:'numeric'})}</h2>
      <button class="btn sm ghost" data-a="moreTime">More</button><button class="plus" data-a="newBlk" aria-label="Add to schedule">+</button></div>
    <div class="week">${week}</div>
    <div class="tlwrap" id="tlwrap"><div class="tl" style="height:${(DAY1-DAY0)*PX+20}px">${hrs}${items}</div></div>
    <p class="muted" style="margin:8px 0 0">Solid boxes come from your calendar. Dashed boxes are your weekly plan. Click any box to change it.</p>
    <details class="prompt" ${S.blocks.some(b=>b.mode===S.mode)?'':'open'}><summary>Plan my week</summary>
      <p class="muted" style="margin:6px 0 0">Add your events to the calendar first, then list what you need time for each week. ${work ? 'Higher priority gets the best slots. Meetings keep a ' + S.settings.buffer + '-minute buffer.' : 'Classes worth more of your grade get extra time.'}</p>
      <div class="acts">${rows}</div>
      <div class="row"><button class="btn sm ghost" data-a="addAct">Add activity</button><button class="btn sm" data-a="generate">Make my weekly schedule</button></div>
    </details>`;
}
function cTodo(){
  const crit = S.mode === 'work' ? critical() : [];
  const f = S.todoFilter, catsUsed = S.categories;
  const list = myTodos().filter(t => f === 'all' || t.cat === f)
    .sort((a,b) => (a.done - b.done) || (blocked(a) - blocked(b)) || String(effDate(a)||'9').localeCompare(String(effDate(b)||'9')));
  const sprites = S.skin === 'meadow';
  const items = list.map(t => {
    const bl = blocked(t), dep = t.after && S.todos.find(x => x.id === t.after), ed = effDate(t), isCrit = crit.includes(t);
    return `<li class="${t.done?'done':''} ${isCrit?'crit':''}">
      <input type="checkbox" id="td-${t.id}" data-c="todo" data-k="${t.id}" ${t.done?'checked':''} ${bl?'disabled':''} aria-label="Done">
      <div class="t"><span>${esc(t.text)}</span>
        <div class="row" style="gap:6px;margin-top:2px"><span class="tag"><span class="dot" style="--c:${cat(t.cat).color}"></span> ${esc(cat(t.cat).name)}</span>
        ${ed ? `<span class="tag">${ed !== t.date ? 'Moved to ' : ''}${pd(ed).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span>` : ''}
        ${bl ? `<span class="tag">Waits for: ${esc(dep.text)}</span>` : ''}${isCrit ? `<span class="tag">Critical today</span>` : ''}</div></div>
      <button class="icon" data-a="delTodo" data-k="${t.id}" aria-label="Delete task">${I.x}</button></li>`;
  }).join('') || `<li class="muted">Nothing here yet. Add your first task below.</li>`;
  const deps = myTodos().filter(t => !t.done).map(t => `<option value="${t.id}">${esc(t.text)}</option>`).join('');
  return `<div class="card-h"><!--grip-->${sprites ? sprite(false) : ''}<h2>To-do list</h2>${sprites ? sprite(true) : ''}<button class="btn sm ghost" data-a="newCat">New category</button></div>
    ${crit.length ? `<div class="chain"><b>Today’s critical chain:</b> ${crit.map(t => esc(t.text)).join(' → ')}</div>` : ''}
    <div class="cats"><button class="cat ${f==='all'?'on':''}" data-a="filter" data-k="all">All</button>${catsUsed.map(c => `<button class="cat ${f===c.id?'on':''}" data-a="filter" data-k="${c.id}"><span class="dot" style="--c:${c.color}"></span>${esc(c.name)}</button>`).join('')}</div>
    <ul class="todos">${items}</ul>
    <form class="addrow ${S.mode==='work'?'work':''}" data-f="todo">
      <input id="td-new" name="text" placeholder="Add a task" required aria-label="New task">
      <select id="td-cat" name="cat" aria-label="Category">${S.categories.map(c => `<option value="${c.id}" ${(S.mode==='work'?'work':'school')===c.id?'selected':''}>${esc(c.name)}</option>`).join('')}</select>
      ${S.mode==='work' ? `<select id="td-after" name="after" aria-label="Do after"><option value="">No dependency</option>${deps}</select>` : ''}
      <button class="btn sm">Add</button></form>`;
}
function cProjects(){
  const ps = S.projects;
  const list = ps.map(p => {
    const steps = S.todos.filter(t => t.projectId === p.id);
    const done = steps.filter(s => s.done).length, pct = steps.length ? Math.round(done/steps.length*100) : 0;
    return `<div style="margin-top:14px"><div class="row"><b style="flex:1">${esc(p.goal)}</b><span class="muted">Due ${pd(p.due).toLocaleDateString(undefined,{month:'short',day:'numeric'})} · ${pct}%</span><button class="icon" data-a="delProj" data-k="${p.id}" aria-label="Delete project">${I.x}</button></div>
      <div class="prog" aria-label="${pct}% done"><i style="width:${pct}%"></i></div>
      <ol class="steps">${steps.map(s => `<li><input type="checkbox" id="st-${s.id}" data-c="todo" data-k="${s.id}" ${s.done?'checked':''} ${blocked(s)?'disabled':''} aria-label="Done">
        ${S.editing === s.id ? `<form data-f="rename" data-k="${s.id}" style="flex:1"><input id="rn-${s.id}" name="name" value="${esc(s.text)}" autofocus></form>` : `<button class="nm" data-a="rename" data-k="${s.id}" title="Click to rename">${esc(s.text)}</button>`}
        ${s.milestone ? `<span class="tag" title="Milestone">Milestone</span>` : ''}<span class="tag">${pd(effDate(s)).toLocaleDateString(undefined,{month:'short',day:'numeric'})}</span></li>`).join('')}</ol></div>`;
  }).join('');
  return `<div class="card-h"><!--grip--><h2>Project tracker</h2></div>
    <form data-f="project" class="grid2" style="align-items:end">
      <label class="f" style="grid-column:1/-1">Project goal<input id="pj-goal" name="goal" required placeholder="Launch the spring newsletter"></label>
      <label class="f">Due date<input id="pj-due" name="due" type="date" required value="${addDays(today(),14)}"></label>
      <button class="btn">Break into steps</button></form>
    <p class="muted" style="margin:8px 0 0">Steps go on your to-do list under Work, each waits for the one before it, and milestones land on your calendar. Click a step to rename it.</p>
    ${list || ''}`;
}
function cTimer(){
  const pct = T.total ? (T.total - T.left)/T.total : 0, C = 2*Math.PI*88;
  const scene = SCENES[S.skin] || SCENES.sage;
  const work = S.mode === 'work';
  return `<div class="card-h"><!--grip--><h2>Timer</h2></div>
    <div class="timer"><div class="scene">${scene}</div>
      <div class="ringbox"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="none" stroke="var(--bg2)" stroke-width="12"/><circle id="tt-ring" cx="100" cy="100" r="88" fill="none" stroke="var(--dark)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-pct)}"/></svg>
        <div class="ringin"><span class="phase" id="tt-phase">${T.phase==='study'?'Study':'Break'}</span><span class="ttime" id="tt-time">${pad(Math.floor(T.left/60))}:${pad(T.left%60)}</span>
        <button class="pp" id="tt-pp" data-a="pp" aria-label="${T.run?'Pause':'Start'}">${T.run?I.pause:I.play}</button></div></div>
      ${S.editing === 'quote' ? `<form class="quote" data-f="quote"><input id="tt-quote" name="q" value="${esc(S.timer.quote)}" autofocus aria-label="Your quote"></form>` : `<button class="quote" data-a="editQuote" title="Click to change your quote">“${esc(S.timer.quote)}”</button>`}
    </div>
    ${work ? `<div class="grid2" style="margin-top:12px"><label class="f">What are you working on?<input id="tt-task" data-c="tset" data-k="task" value="${esc(S.timer.task)}" placeholder="Draft Q1 report"></label><label class="f">Estimated minutes<input id="tt-est" type="number" min="5" step="5" data-c="tset" data-k="est" value="${S.timer.est}"></label></div>` : ''}
    <div class="tset">
      <label class="f">Study (min)<input id="tt-study" type="number" min="1" max="180" data-c="tset" data-k="study" value="${S.timer.study}"></label>
      <label class="f">Break (min)<input id="tt-brk" type="number" min="1" max="60" data-c="tset" data-k="brk" value="${S.timer.brk}"></label>
      <label class="f">Alarm<select id="tt-sound" data-c="tset" data-k="sound">${['chime','bell','soft'].map(s => `<option ${S.timer.sound===s?'selected':''} value="${s}">${s[0].toUpperCase()+s.slice(1)}</option>`).join('')}</select></label>
    </div>
    <div class="row" style="margin-top:10px"><button class="btn sm ghost" data-a="resetT">Reset</button><button class="btn sm ghost" data-a="testSound">Test alarm</button>${work ? `<button class="btn sm ghost" data-a="logSession">Log this session</button>` : ''}</div>`;
}
function cMusic(){
  return `<div class="card-h"><!--grip--><h2>Music</h2></div>
    <p style="margin:0 0 6px">Focus sounds</p>
    <div class="sounds">${['rain','brown','ocean'].map(k => `<button class="btn sm ${Snd.kind===k?'':'ghost'}" data-a="sound" data-k="${k}">${{rain:'Rain',brown:'Brown noise',ocean:'Ocean waves'}[k]}${Snd.kind===k?' (playing)':''}</button>`).join('')}${Snd.kind ? `<button class="btn sm" data-a="sound" data-k="stop">Stop</button>` : ''}</div>
    <label class="f">Volume<input id="mu-vol" type="range" min="0" max="1" step="0.05" value="${Snd.vol}" data-c="vol" style="padding:0"></label>
    <div class="app" style="margin-top:12px"><b>Spotify</b><span class="muted">Playing your own playlists right inside TimeLeap needs the full app’s Spotify connection.</span><a class="btn sm" href="https://open.spotify.com" target="_blank" rel="noopener">Open Spotify</a></div>`;
}
function cApps(){
  const apps = S.mode === 'work'
    ? [['Microsoft 365','https://www.office.com'],['Microsoft Teams','https://teams.microsoft.com'],['Google Calendar / Workspace','https://calendar.google.com'],['Email (Outlook)','https://outlook.office.com'],['Email (Gmail)','https://mail.google.com']]
    : [['Canvas','https://canvas.instructure.com'],['Google Classroom','https://classroom.google.com']];
  return `<div class="card-h"><!--grip--><h2>Connected apps</h2></div>
    <div class="apps">${apps.map(([n,u]) => `<div class="app"><b>${n}</b><a class="btn sm ghost" href="${u}" target="_blank" rel="noopener">Open ${n.split(' (')[0]}</a></div>`).join('')}
      <div class="app"><b>Import a calendar feed</b><span class="muted">${S.mode==='work' ? 'Export an .ics file from Outlook or Google Calendar' : 'In Canvas, open Calendar → Calendar Feed and download the .ics file'}, then add it here. Every event lands on your TimeLeap calendar.</span>
        <label class="btn sm" for="ics">Choose .ics file</label><input id="ics" type="file" accept=".ics,text/calendar" data-c="ics" style="display:none"></div></div>
    <p class="muted">Live two-way syncing with these apps, and inbox scanning for meeting invites, come with the full TimeLeap build.</p>`;
}
function vHours(){
  const agg = {};
  for (const s of S.sessions){ const a = agg[s.task] ||= {est:0,actual:0}; a.est += s.est; a.actual += s.actual; }
  const rows = Object.entries(agg), max = Math.max(1, ...rows.flatMap(([,v]) => [v.est, v.actual]));
  return `<aside class="hours" aria-label="Hours summary"><div class="row"><h2 style="margin:0;flex:1">Hours summary</h2><button class="icon" data-a="hours" aria-label="Close">${I.x}</button></div>
    <p class="muted">Estimated vs actual time from your focus timer.</p>
    <div class="row muted"><span><span class="dot" style="--c:var(--mid)"></span> Estimated</span><span><span class="dot" style="--c:var(--dark)"></span> Actual</span></div>
    <div class="bars">${rows.map(([k,v]) => `<div class="bar"><b>${esc(k)}</b><div class="b" style="width:${v.est/max*100}%"></div><div class="b act" style="width:${v.actual/max*100}%"></div><span class="muted">${(v.est/60).toFixed(1)}h planned · ${(v.actual/60).toFixed(1)}h actual</span></div>`).join('') || '<p class="muted">Run the timer in Work mode to start tracking.</p>'}</div></aside>`;
}
function vSettings(){
  const st = S.settings, r = st.remind;
  return `<div class="set-top"><button class="icon logo-btn" data-a="home" aria-label="TimeLeap home">${logo()}</button><button class="btn sm" data-a="go" data-k="dash">${I.back} Back to dashboard</button></div>
  <main class="settings"><h1>Settings</h1>
    <button class="big-link" data-a="go" data-k="themes">Themes and customization <span aria-hidden="true">›</span></button>
    <section class="sec"><h2>Reminders</h2>
      <div class="row seg"><span>Reminders come before:</span><button class="${r===15?'on':''}" data-a="remindAt" data-k="15">15 min</button><button class="${r===30?'on':''}" data-a="remindAt" data-k="30">30 min</button><button class="${r==='custom'?'on':''}" data-a="remindAt" data-k="custom">Custom</button>
        <input id="st-custom" type="number" min="1" max="1440" style="width:90px" data-c="custom" value="${st.custom}" aria-label="Custom minutes"> <span>min</span></div>
      <div class="sw"><span>Off</span><button class="switch ${st.notif?'on':''}" data-a="sw" data-k="notif" role="switch" aria-checked="${st.notif}" aria-label="Notifications"></button><span>On</span><b style="margin-left:6px">Notifications</b></div>
      <p class="muted" style="margin:0">Reminders pop up inside TimeLeap while it’s open.</p></section>
    <section class="sec"><h2>Work</h2>
      <label class="f" style="max-width:260px">Meeting buffer time (minutes)<input id="st-buffer" type="number" min="0" max="120" data-c="buffer" value="${st.buffer}"></label>
      <div class="sw"><b style="margin-right:6px">Focus mode</b><span>Off</span><button class="switch ${st.focus?'on':''}" data-a="sw" data-k="focus" role="switch" aria-checked="${st.focus}" aria-label="Focus mode"></button><span>On</span></div></section>
    <section class="sec"><h2>Your data</h2>
      <p class="muted" style="margin:0">${S.user?.email ? `Signed in as ${esc(S.user.email)}. Everything you add is saved to your account.` : 'You’re not signed in, so nothing is saved yet.'}</p>
      <div class="row"><button class="btn sm ghost" data-a="clearSample">Clear all my events and tasks</button><button class="btn sm ghost" data-a="signout">Sign out</button></div></section>
  </main>`;
}
function vThemes(){
  const T5 = [['midnight','Midnight Forest','Dark mode'],['cloudy','Cloudy Sky','Light mode'],['meadow','Cozy Meadow',''],['arcade','Retro Arcade','']];
  return `<div class="set-top"><button class="icon logo-btn" data-a="home" aria-label="TimeLeap home">${logo()}</button></div>
  <main class="settings"><div class="row" style="margin-bottom:12px"><button class="btn sm" data-a="go" data-k="settings">${I.back} Back</button><h1 style="margin:0">Themes and customization</h1></div>
    <section class="sec"><h2>Pick any color</h2>
      <div class="row"><input type="color" id="th-color" data-c="color" value="${hslHex(S.hue)}" aria-label="Color picker"><input type="range" class="hue" id="th-hue" min="0" max="359" value="${S.hue}" data-c="hue" aria-label="Hue" style="flex:1"></div>
      <p class="muted" style="margin:0">The whole site re-shades in calm tones of the color you choose.</p></section>
    <section class="sec"><h2>Themes</h2><div class="themes">
      ${T5.map(([k,n,s]) => `<button class="theme ${S.skin===k?'on':''}" data-a="skin" data-k="${k}">${SCENES[k]}<b>${n}</b>${s?`<span class="muted">${s}</span>`:''}</button>`).join('')}
    </div></section>
    <section class="sec"><button class="theme ${S.skin==='sage'?'on':''}" data-a="skin" data-k="sage" style="max-width:220px">${SCENES.sage}<b>TimeLeap Sage (default)</b></button></section>
  </main>`;
}
function hslHex(h){ const s=.42,l=.55,a=s*Math.min(l,1-l),f=n=>{const k=(n+h/30)%12;return Math.round(255*(l-a*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')};return `#${f(0)}${f(8)}${f(4)}`; }
function hexHue(hex){ const r=parseInt(hex.slice(1,3),16)/255,g=parseInt(hex.slice(3,5),16)/255,b=parseInt(hex.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn; if(!d) return S.hue; let h = mx===r ? ((g-b)/d)%6 : mx===g ? (b-r)/d+2 : (r-g)/d+4; return Math.round((h*60+360)%360); }

/* ---------------- render ---------------- */
function render(){
  applySkin();
  const v = {landing:vLanding, auth:vAuth, dash:vDash, settings:vSettings, themes:vThemes}[S.view] || vLanding;
  const tl = $('#tlwrap'), keep = tl ? tl.scrollTop : null;
  $('#app').innerHTML = v() + `<button class="fab" data-a="fb">Feedback</button>`;
  const ntl = $('#tlwrap'); if (ntl) ntl.scrollTop = keep ?? (8*60-DAY0)*PX;
  const af = document.querySelector('[autofocus]'); if (af){ af.focus(); af.select?.(); }
  save();
}
function toast(msg){ const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg; $('#toasts').append(el); setTimeout(() => el.remove(), 3800); }
function modal(html, light){ $('#modal').innerHTML = `<div class="scrim" data-a="closeScrim"><div class="modal${light?' light':''}" role="dialog" aria-modal="true"><button class="icon x" data-a="close" aria-label="Close">${I.x}</button>${html}</div></div>`; $('#modal input,#modal select,#modal textarea')?.focus(); }
const closeModal = () => { $('#modal').innerHTML = ''; };

/* feedback */
function fbRender(){
  if (fb.step === 1) modal(`<h2>How was your experience?</h2><div class="row"><button class="choice ${fb.r==='good'?'on':''}" data-a="fbr" data-k="good">Good</button><button class="choice ${fb.r==='bad'?'on':''}" data-a="fbr" data-k="bad">Bad</button></div><button class="btn" data-a="fbNext" ${fb.r?'':'disabled'}>Next</button>`);
  else if (fb.step === 2) modal(`<h2>What is some feedback you have for us?</h2><textarea id="fb-text" rows="6" placeholder="Tell us anything">${esc(fb.text||'')}</textarea><button class="btn" data-a="fbSend">Submit</button>`);
  else modal(`<p style="font-size:1.5em;font-style:italic;text-align:center;margin:18px 0 6px">Thank you so much for your feedback!</p><p style="text-align:center;margin:0 0 8px">It helps us make TimeLeap better for you.</p>`);
}

/* event + block modals */
function catField(id, sel){
  return `<label class="f">Category<select id="${id}" name="cat" data-c="catSel">${S.categories.map(c => `<option value="${c.id}" ${c.id===sel?'selected':''}>${esc(c.name)}</option>`).join('')}<option value="__new">New category…</option></select></label>
    <div class="grid2" id="newcat" hidden><label class="f">New category name<input id="${id}-name" name="catName"></label><label class="f">Color<input type="color" id="${id}-color" name="catColor" value="${COLORS[S.categories.length % COLORS.length]}"></label></div>`;
}
function evModal(ev){
  const e = ev || {title:'',date:S.sel,time:'15:00',dur:60,cat:S.mode==='work'?'work':'school',repeat:'once',commute:0,cal:S.mode==='work'?'work':'personal',priority:'med',prep:0,place:''};
  const todos = ev ? S.todos.filter(t => t.cat === e.cat && !t.done) : [];
  modal(`<h2>${ev ? 'Edit event' : 'Add an event'}</h2>
    <form data-f="ev" data-k="${ev?ev.id:''}" style="display:flex;flex-direction:column;gap:10px">
      <label class="f">What is it?<input id="ev-title" name="title" required value="${esc(e.title)}"></label>
      <div class="grid2"><label class="f">Date<input id="ev-date" name="date" type="date" required value="${e.date}"></label><label class="f">Time<input id="ev-time" name="time" type="time" required value="${e.time}"></label></div>
      <div class="grid2"><label class="f">Duration (min)<input id="ev-dur" name="dur" type="number" min="5" step="5" value="${e.dur}"></label>
        <label class="f">Repeats<select id="ev-rep" name="repeat">${[['once','One time'],['daily','Daily'],['weekly','Weekly'],['monthly','Monthly']].map(([v,l]) => `<option value="${v}" ${e.repeat===v?'selected':''}>${l}</option>`).join('')}</select></label></div>
      ${catField('ev-cat', e.cat)}
      <div class="grid2"><label class="f">Location<input id="ev-place" name="place" value="${esc(e.place||'')}" placeholder="Room 204"></label><label class="f">Commute (min)<input id="ev-com" name="commute" type="number" min="0" step="5" value="${e.commute||0}"></label></div>
      ${S.mode==='work' ? `<div class="grid2"><label class="f">Priority<select id="ev-pri" name="priority">${['high','med','low'].map(p => `<option value="${p}" ${e.priority===p?'selected':''}>${p==='med'?'Medium':p[0].toUpperCase()+p.slice(1)}</option>`).join('')}</select></label><label class="f">Meeting prep (min)<input id="ev-prep" name="prep" type="number" min="0" step="5" value="${e.prep||0}"></label></div>
        <label class="f">Calendar<select id="ev-cal" name="cal"><option value="work" ${e.cal==='work'?'selected':''}>Work</option><option value="personal" ${e.cal!=='work'?'selected':''}>Personal</option></select></label>` : ''}
      ${todos.length ? `<div><b>To do for ${esc(cat(e.cat).name)}:</b><ul style="margin:4px 0 0;padding-left:20px">${todos.map(t => `<li>${esc(t.text)}</li>`).join('')}</ul></div>` : ''}
      <div class="row"><button class="btn">Save</button>${ev ? `<button type="button" class="btn ghost" data-a="delEv" data-k="${ev.id}">Delete</button>` : ''}</div>
    </form>`);
}
function blkModal(b){
  const x = b || {title:'',start:16*60,dur:60,cat:S.mode==='work'?'work':'school'};
  modal(`<h2>${b ? 'Edit this block' : 'Add to your week'}</h2>
    <form data-f="blk" data-k="${b?b.id:''}" style="display:flex;flex-direction:column;gap:10px">
      <label class="f">What is it?<input id="bk-title" name="title" required value="${esc(x.title)}"></label>
      <div class="grid2"><label class="f">Start time<input id="bk-time" name="time" type="time" value="${toHM(x.start)}"></label><label class="f">Duration (min)<input id="bk-dur" name="dur" type="number" min="5" step="5" value="${x.dur}"></label></div>
      ${catField('bk-cat', x.cat)}
      <p class="muted" style="margin:0">Repeats every ${DOW[pd(S.sel).getDay()]}.</p>
      <div class="row"><button class="btn">Save</button>${b ? `<button type="button" class="btn ghost" data-a="delBlk" data-k="${b.id}">Delete</button>` : ''}</div></form>`, true);
}
function readCat(fd){
  let c = fd.get('cat');
  if (c === '__new'){ const name = (fd.get('catName')||'').trim() || 'New category'; c = uid(); S.categories.push({id:c, name, color:fd.get('catColor') || COLORS[0]}); }
  return c;
}

/* schedule generator */
function busyOn(date, skipId){
  const out = [];
  for (const e of eventsOn(date)){ const s = toMin(e.time); out.push([s - (e.commute||0) - (S.mode==='work'?(e.prep||0):0), s + e.dur + (S.mode==='work'?S.settings.buffer:0)]); }
  for (const b of blocksOn(date)) if (b.id !== skipId) out.push([b.start, b.start + b.dur + 10]);
  return out;
}
function freeSlot(date, len, from, to){
  const busy = busyOn(date);
  for (let s = from; s + len <= to; s += 15) if (!busy.some(([a,b]) => s < b && s + len > a)) return s;
  return null;
}
function generateLocal(){
  const work = S.mode === 'work';
  S.blocks = S.blocks.filter(b => !(b.mode === S.mode && b.gen));
  const acts = (work ? S.wactivities : S.activities).filter(a => a.name && +a.hours > 0);
  const rank = {high:3, med:2, low:1};
  acts.sort((a,b) => work ? rank[b.weight] - rank[a.weight] : (+b.weight||0) - (+a.weight||0));
  const mon = addDays(S.sel, -((pd(S.sel).getDay()+6)%7));
  let placed = 0, missed = 0;
  acts.forEach((a, ai) => {
    let mins = Math.round(+a.hours*60 + (work ? 0 : (+a.hours*60)*((+a.weight||0)/100)*0.5));
    mins = Math.ceil(mins/15)*15;
    let day = ai, guard = 0;
    while (mins > 0 && guard++ < 40){
      const d = addDays(mon, day % 7), dow = pd(d).getDay(), weekend = dow===0 || dow===6;
      const [from, to] = work ? (weekend ? [0,0] : [9*60, 17*60]) : (weekend ? [10*60, 18*60] : [15*60, 21*60]);
      const len = Math.min(mins, 60);
      const s = to > from ? (freeSlot(d, len, from, to) ?? (len > 30 ? freeSlot(d, 30, from, to) : null)) : null;
      if (s !== null){ const L = freeSlot(d, len, from, to) === s ? len : 30; S.blocks.push({id:uid(), title:a.name, dow, start:s, dur:L, cat:a.cat, mode:S.mode, gen:true}); mins -= L; placed++; }
      day++;
    }
    if (mins > 0) missed += mins;
  });
  render();
  toast(placed ? `Your week is planned: ${placed} blocks added.${missed ? ` ${Math.round(missed/60*10)/10}h didn’t fit.` : ''}` : 'Add an activity with some hours first.');
}
function moreTime(){
  const items = [...eventsOn(S.sel).map(e => ({k:'e:'+e.id, t:`${e.title} · ${fmtT(toMin(e.time))}`})), ...blocksOn(S.sel).map(b => ({k:'b:'+b.id, t:`${b.title} · ${fmtT(b.start)}`}))];
  if (!items.length) return toast('Nothing on this day yet. Pick a day with events first.');
  modal(`<h2>Need more time?</h2><form data-f="more" style="display:flex;flex-direction:column;gap:10px">
    <label class="f">Which one?<select id="mt-item" name="item">${items.map(i => `<option value="${i.k}">${esc(i.t)}</option>`).join('')}</select></label>
    <label class="f">How much more?<select id="mt-add" name="add"><option value="15">15 minutes</option><option value="30" selected>30 minutes</option><option value="60">1 hour</option></select></label>
    <button class="btn">Remake my schedule</button></form>`);
}
function extend(key, add){
  const [kind, id] = key.split(':');
  let end, dow = pd(S.sel).getDay();
  if (kind === 'e'){ const e = S.events.find(x => x.id === id); e.dur += add; end = toMin(e.time) + e.dur; }
  else { const b = S.blocks.find(x => x.id === id); b.dur += add; end = b.start + b.dur; }
  let cursor = end + 10;
  for (const b of blocksOn(S.sel)) if (b.id !== id && b.start < cursor && b.start + b.dur > end - add){ b.start = cursor; cursor = b.start + b.dur + 10; }
  render(); toast('Schedule remade with the extra time.');
}

/* projects */
function breakdown(goal, due, aiSteps){
  const g = goal.replace(/\.$/, '');
  const names = aiSteps ? aiSteps.map(x => x.name) : [`Define the scope and what “done” means for ${g}`, 'Gather research, materials and inputs', 'Make a first draft', 'Get feedback from the people involved', 'Revise based on feedback', `Final check and deliver ${g}`];
  const span = Math.max(names.length, Math.round((pd(due) - pd(today()))/86400000));
  const p = {id:uid(), goal, due};
  let prev = null;
  names.forEach((n, i) => {
    const ad = aiSteps?.[i]?.date, date = ad && ad >= today() && ad <= due ? ad : addDays(today(), Math.round((i+1) * span / names.length));
    const t = {id:uid(), text:n, cat:'work', done:false, mode:'work', date, after:prev, projectId:p.id, milestone: aiSteps ? !!aiSteps[i].milestone : (i===2 || i===names.length-1)};
    S.todos.push(t); prev = t.id;
    if (t.milestone) S.events.push({id:uid(), title:'Milestone: '+n, date, time:'09:00', dur:30, cat:'work', repeat:'once', commute:0, cal:'work', priority:'high', todoId:t.id});
  });
  S.projects.push(p);
}

/* timer */
const fmtLeft = () => `${pad(Math.floor(T.left/60))}:${pad(T.left%60)}`;
function paintTimer(){
  const C = 2*Math.PI*88, pct = T.total ? (T.total-T.left)/T.total : 0;
  const tm = $('#tt-time'), rg = $('#tt-ring'), ph = $('#tt-phase'), pp = $('#tt-pp');
  if (tm) tm.textContent = fmtLeft();
  if (rg) rg.setAttribute('stroke-dashoffset', C*(1-pct));
  if (ph) ph.textContent = T.phase === 'study' ? 'Study' : 'Break';
  if (pp){ pp.innerHTML = T.run ? I.pause : I.play; pp.setAttribute('aria-label', T.run ? 'Pause' : 'Start'); }
}
function tick(){
  if (--T.left <= 0){
    chime(S.timer.sound);
    if (T.phase === 'study'){ if (S.mode === 'work') logSession(true); T.phase = 'break'; T.total = T.left = S.timer.brk*60; toast('Study time is up. Take a break.'); }
    else { T.phase = 'study'; T.total = T.left = S.timer.study*60; toast('Break is over. Back to it.'); }
  }
  paintTimer();
}
function logSession(auto){
  if (T.phase !== 'study') return;
  const actual = Math.round((T.total - T.left)/60) || (auto ? Math.round(T.total/60) : 0);
  if (!actual) return toast('Run the timer for at least a minute first.');
  S.sessions.push({task:S.timer.task.trim() || 'Focus time', est:+S.timer.est || 0, actual});
  save(); if (!auto){ toast(`Logged ${actual} min. See it in Hours summary.`); }
}
let AC;
function ac(){ AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; }
function chime(kind){
  try {
    const c = ac(), notes = kind==='bell' ? [880,660,880] : kind==='soft' ? [392,523] : [784,988,1175];
    notes.forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i*0.28;
      o.type = kind==='bell' ? 'triangle' : 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t+0.02); g.gain.exponentialRampToValueAtTime(0.0001, t+(kind==='bell'?1.1:0.7));
      o.connect(g).connect(c.destination); o.start(t); o.stop(t+1.2); });
  } catch {}
}
const Snd = {kind:null, src:null, gain:null, vol:0.5, extra:[]};
function playSound(kind){
  stopSound(); if (kind === 'stop') return;
  try {
    const c = ac(), len = c.sampleRate*4, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++){ const w = Math.random()*2-1; if (kind !== 'rain'){ last = (last + 0.02*w)/1.02; d[i] = last*3.5; } else d[i] = w*0.4; }
    const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    const g = c.createGain(); g.gain.value = Snd.vol*(kind==='ocean'?0.7:0.6);
    let node = src;
    const f = c.createBiquadFilter(); f.type = kind==='rain' ? 'highpass' : 'lowpass'; f.frequency.value = kind==='rain' ? 1200 : kind==='ocean' ? 600 : 900; node.connect(f); node = f;
    if (kind === 'ocean'){ const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = 0.12; lg.gain.value = Snd.vol*0.5; l.connect(lg).connect(g.gain); l.start(); Snd.extra.push(l); }
    node.connect(g).connect(c.destination); src.start();
    Object.assign(Snd, {kind, src, gain:g});
  } catch { toast('Sound couldn’t start in this browser.'); }
}
function stopSound(){ try { Snd.src?.stop(); Snd.extra.forEach(x => x.stop()); } catch {} Object.assign(Snd, {kind:null, src:null, gain:null, extra:[]}); }

/* reminders */
const reminded = new Set();
setInterval(() => {
  if (!S.settings.notif || !S.settings.asked || S.settings.declined || S.view !== 'dash') return;
  const lead = S.settings.remind === 'custom' ? +S.settings.custom : +S.settings.remind, now = new Date(), nm = now.getHours()*60 + now.getMinutes(), d = today();
  for (const e of eventsOn(d)){ const s = toMin(e.time) - (e.commute||0), key = d+e.id;
    if (!reminded.has(key) && nm >= s - lead && nm < s){ reminded.add(key); toast(`Coming up at ${fmtT(toMin(e.time))}: ${e.title}${e.commute ? ` (leave ${e.commute} min early)` : ''}`); } }
}, 30000);

/* ICS import */
function parseICS(text){
  const lines = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/), out = []; let cur = null;
  const dt = v => { const m = v.match(/(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2}))?/); if (!m) return null;
    let d = m[4] ? new Date(+m[1], m[2]-1, +m[3], +m[4], +m[5]) : new Date(+m[1], m[2]-1, +m[3], 8, 0);
    if (/Z$/.test(v) && m[4]) d = new Date(Date.UTC(+m[1], m[2]-1, +m[3], +m[4], +m[5])); return {d, allDay:!m[4]}; };
  for (const l of lines){
    if (l === 'BEGIN:VEVENT') cur = {};
    else if (l === 'END:VEVENT'){ if (cur?.start) out.push(cur); cur = null; }
    else if (cur){ const i = l.indexOf(':'), k = l.slice(0, i).split(';')[0], v = l.slice(i+1);
      if (k === 'SUMMARY') cur.title = v.replace(/\\,/g, ',').replace(/\\n/g, ' ');
      if (k === 'DTSTART') cur.start = dt(v); if (k === 'DTEND') cur.end = dt(v); }
  }
  return out.slice(0, 600).map(e => ({id:uid(), title:e.title || 'Imported event', date:ymd(e.start.d), time:toHM(e.start.d.getHours()*60 + e.start.d.getMinutes()),
    dur: e.end && !e.start.allDay ? Math.max(15, Math.round((e.end.d - e.start.d)/60000)) : 30, cat:S.mode==='work'?'work':'school', repeat:'once', commute:0, cal:S.mode==='work'?'work':'personal'}));
}

/* ---------------- actions ---------------- */
const A = {
  home(){ S.view = 'landing'; render(); },
  navAuth(t){ S.authView = t.dataset.k; S.view = 'auth'; render(); window.scrollTo(0, 0); },
  scrollHow(t, e){ e.preventDefault(); document.getElementById('how')?.scrollIntoView({behavior:'smooth'}); },
  pickMode(t){ S.mode = t.dataset.k; S.view = S.user ? 'dash' : 'auth'; S.authView = 'choose'; render(); },
  authView(t){ S.authView = t.dataset.k; render(); },
  forgot(){ modal(`<h2>Reset your password</h2><form data-f="forgot" style="display:flex;flex-direction:column;gap:10px"><label class="f">Email address<input id="fp-email" name="email" type="email" required autocomplete="email"></label><button class="btn">Email me a reset link</button><p class="notice" id="fp-msg" role="status"></p></form>`); },
  go(t){ S.view = t.dataset.k; render(); window.scrollTo(0, 0); },
  mode(t){ S.mode = t.dataset.k; S.solo = null; S.todoFilter = 'all'; render(); },
  pick(t){ const k = t.dataset.k; if (!S.feat[k]){ S.feat[k] = true; S.solo = null; render(); } $('#card-'+k)?.scrollIntoView({behavior:'smooth', block:'nearest'}); },
  unsolo(){ S.solo = null; render(); },
  focusOff(){ S.settings.focus = false; render(); },
  remind(t){ S.settings.asked = true; S.settings.declined = t.dataset.k !== 'yes'; render(); toast(t.dataset.k === 'yes' ? 'Reminders are on. Change the timing in Settings.' : 'No reminders. You can turn them on in Settings.'); },
  month(t){ const [y, m] = S.month.split('-').map(Number), d = new Date(y, m-1+(+t.dataset.k), 1); S.month = ymd(d).slice(0, 7); render(); },
  selDay(t, e){ if (e.target.closest('.chip')) return; S.sel = t.dataset.k; if (S.sel.slice(0,7) !== S.month) S.month = S.sel.slice(0,7); render(); },
  newEv(){ evModal(null); },
  editEv(t, e){ e.stopPropagation(); evModal(S.events.find(x => x.id === t.dataset.k)); },
  delEv(t){ S.events = S.events.filter(x => x.id !== t.dataset.k); closeModal(); render(); toast('Event deleted.'); },
  newBlk(){ blkModal(null); },
  editBlk(t){ blkModal(S.blocks.find(x => x.id === t.dataset.k)); },
  delBlk(t){ S.blocks = S.blocks.filter(x => x.id !== t.dataset.k); closeModal(); render(); },
  moreTime, generate(t){ generate(t); },
  addAct(){ (S.mode==='work' ? S.wactivities : S.activities).push({name:'', hours:2, cat:S.mode==='work'?'work':'school', weight:S.mode==='work'?'med':20}); render(); },
  delAct(t){ (S.mode==='work' ? S.wactivities : S.activities).splice(+t.dataset.k, 1); render(); },
  filter(t){ S.todoFilter = t.dataset.k; render(); },
  delTodo(t){ const id = t.dataset.k; S.todos = S.todos.filter(x => x.id !== id); S.todos.forEach(x => { if (x.after === id) x.after = null; }); S.events = S.events.filter(e => e.todoId !== id); render(); },
  newCat(){ modal(`<h2>New category</h2><form data-f="cat" style="display:flex;flex-direction:column;gap:10px"><label class="f">Name<input id="nc-name" name="name" required placeholder="Chemistry"></label><label class="f">Color<input type="color" id="nc-color" name="color" value="${COLORS[S.categories.length % COLORS.length]}"></label><p class="muted" style="margin:0">Use the same category on calendar events and they stay matched.</p><button class="btn">Add category</button></form>`); },
  delProj(t){ const id = t.dataset.k, ids = S.todos.filter(x => x.projectId === id).map(x => x.id); S.projects = S.projects.filter(p => p.id !== id); S.todos = S.todos.filter(x => x.projectId !== id); S.events = S.events.filter(e => !ids.includes(e.todoId)); render(); },
  rename(t){ S.editing = t.dataset.k; render(); },
  editQuote(){ S.editing = 'quote'; render(); },
  pp(){ ac(); if (T.run){ clearInterval(T.id); T.run = false; } else { T.run = true; T.id = setInterval(tick, 1000); } paintTimer(); },
  resetT(){ clearInterval(T.id); T.run = false; T.phase = 'study'; T.total = T.left = S.timer.study*60; paintTimer(); },
  testSound(){ chime(S.timer.sound); },
  logSession(){ logSession(false); },
  hours(){ S.hoursOpen = !S.hoursOpen; render(); },
  sound(t){ playSound(t.dataset.k); render(); },
  remindAt(t){ const k = t.dataset.k; S.settings.remind = k === 'custom' ? 'custom' : +k; render(); },
  sw(t){ const k = t.dataset.k; S.settings[k] = !S.settings[k]; if (k === 'notif' && S.settings[k]){ S.settings.asked = true; S.settings.declined = false; } render(); },
  skin(t){ S.skin = t.dataset.k; render(); },
  clearSample(){ const s = seed(); S.events = []; S.todos = []; S.blocks = []; S.projects = []; S.sessions = []; S.sample = false; S.activities = s.activities.map(a => ({...a, name:''})).slice(0,1); S.wactivities = [{name:'',hours:2,cat:'work',weight:'med'}]; render(); toast('Cleared.'); },
  async signout(){ clearTimeout(saveTimer); await pushState(); if (supabase) await supabase.auth.signOut(); session = null; const keep = {skin:S.skin, hue:S.hue}; S = Object.assign(blank(), keep); S.view = 'landing'; render(); toast('Signed out.'); },
  fb(){ fb = {step:1, r:null, text:''}; fbRender(); },
  fbr(t){ fb.r = t.dataset.k; fbRender(); },
  fbNext(){ if (fb.r){ fb.step = 2; fbRender(); } },
  async fbSend(t){ fb.text = $('#fb-text')?.value || ''; t.disabled = true; t.textContent = 'Sending...';
    try { const r = await fetch('/api/feedback', {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({rating:fb.r, comments:fb.text})}); if (!r.ok) throw 0; fb.step = 3; fbRender(); }
    catch { t.disabled = false; t.textContent = 'Submit'; toast('We couldn’t send that. Check your connection and try again.'); } },
  close: closeModal,
  closeScrim(t, e){ if (e.target === t) closeModal(); }
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]'); if (!t) return;
  if (S.editing && !t.closest('form[data-f="rename"],form[data-f="quote"]') && t.dataset.a !== 'rename' && t.dataset.a !== 'editQuote'){ S.editing = null; }
  A[t.dataset.a]?.(t, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape'){ if ($('#modal').innerHTML) closeModal(); else if (S.editing){ S.editing = null; render(); } }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.day')){ e.preventDefault(); A.selDay(e.target, e); }
});
document.addEventListener('dblclick', e => {
  const t = e.target.closest('[data-solo]'); if (!t) return;
  const k = t.dataset.solo; S.feat[k] = true; S.solo = S.solo === k ? null : k; render();
});
document.addEventListener('change', e => {
  const t = e.target, c = t.dataset.c; if (!c) return;
  if (c === 'feat'){ S.feat[t.dataset.k] = t.checked; S.solo = null; render(); }
  else if (c === 'cal'){ S.cals[t.dataset.k] = t.checked; render(); }
  else if (c === 'todo'){ const td = S.todos.find(x => x.id === t.dataset.k); td.done = t.checked; render(); if (t.checked) toast('Nice work!'); }
  else if (c === 'act'){ const arr = S.mode==='work' ? S.wactivities : S.activities, a = arr[+t.dataset.i]; a[t.dataset.k] = t.type === 'number' ? +t.value : t.value; save(); }
  else if (c === 'tset'){ const k = t.dataset.k; S.timer[k] = t.type === 'number' ? Math.max(1, +t.value || 1) : t.value; if ((k === 'study' && T.phase === 'study') || (k === 'brk' && T.phase === 'break')) if (!T.run){ T.total = T.left = (k==='study'?S.timer.study:S.timer.brk)*60; paintTimer(); } save(); }
  else if (c === 'custom'){ S.settings.custom = Math.max(1, +t.value || 1); S.settings.remind = 'custom'; render(); }
  else if (c === 'buffer'){ S.settings.buffer = Math.max(0, +t.value || 0); save(); }
  else if (c === 'color'){ S.hue = hexHue(t.value); S.skin = 'custom'; render(); }
  else if (c === 'catSel'){ const nc = t.closest('form').querySelector('#newcat'); if (nc) nc.hidden = t.value !== '__new'; }
  else if (c === 'ics'){ const f = t.files?.[0]; if (!f) return; f.text().then(txt => { const evs = parseICS(txt); S.events.push(...evs); render(); toast(evs.length ? `Added ${evs.length} events to your calendar.` : 'No events found in that file.'); }); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.c === 'hue'){ S.hue = +t.value; S.skin = 'custom'; applySkin(); }
  if (t.dataset.c === 'vol'){ Snd.vol = +t.value; if (Snd.gain) Snd.gain.gain.value = Snd.vol*0.6; }
  if (t.id === 'fb-text' && fb) fb.text = t.value;
});
document.addEventListener('submit', e => {
  const f = e.target, k = f.dataset.f; if (!k) return; e.preventDefault();
  const fd = new FormData(f);
  if (k === 'signup' || k === 'login'){ doAuth(k, f, fd); return; }
  if (k === 'forgot'){ doForgot(fd); return; }
  if (k === 'newpass'){ doNewPass(fd); return; }
  else if (k === 'ev'){
    const id = f.dataset.k, data = {title:fd.get('title').trim(), date:fd.get('date'), time:fd.get('time'), dur:Math.max(5, +fd.get('dur') || 60), repeat:fd.get('repeat'), cat:readCat(fd), commute:+fd.get('commute') || 0, place:fd.get('place') || ''};
    if (S.mode === 'work') Object.assign(data, {priority:fd.get('priority'), prep:+fd.get('prep') || 0, cal:fd.get('cal')});
    if (id) Object.assign(S.events.find(x => x.id === id), data); else S.events.push({id:uid(), cal:S.mode==='work'?'work':'personal', ...data});
    S.sel = data.date; S.month = data.date.slice(0, 7); closeModal(); render(); toast(id ? 'Event updated. Your schedule matches.' : 'Event added to your calendar and schedule.');
  }
  else if (k === 'blk'){
    const id = f.dataset.k, data = {title:fd.get('title').trim(), start:toMin(fd.get('time')), dur:Math.max(5, +fd.get('dur') || 60), cat:readCat(fd)};
    if (id) Object.assign(S.blocks.find(x => x.id === id), data); else S.blocks.push({id:uid(), dow:pd(S.sel).getDay(), mode:S.mode, gen:false, ...data});
    closeModal(); render();
  }
  else if (k === 'more'){ closeModal(); extend(fd.get('item'), +fd.get('add')); }
  else if (k === 'todo'){ S.todos.push({id:uid(), text:fd.get('text').trim(), cat:fd.get('cat'), done:false, mode:S.mode, after:fd.get('after') || null, date:fd.get('after') ? today() : undefined}); render(); $('#td-new')?.focus(); }
  else if (k === 'cat'){ S.categories.push({id:uid(), name:fd.get('name').trim(), color:fd.get('color')}); closeModal(); render(); }
  else if (k === 'project'){ aiSteps(f, fd.get('goal').trim(), fd.get('due')); }
  else if (k === 'rename'){ const t = S.todos.find(x => x.id === f.dataset.k), v = fd.get('name').trim(); if (v){ t.text = v; S.events.filter(e => e.todoId === t.id).forEach(e => e.title = 'Milestone: ' + v); } S.editing = null; render(); }
  else if (k === 'quote'){ const v = fd.get('q').trim(); if (v) S.timer.quote = v; S.editing = null; render(); }
});
/* drag to reorder side cards */
let dragK = null;
document.addEventListener('dragstart', e => { const c = e.target.closest?.('[data-card]'); if (!c) return; dragK = c.dataset.card; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragK); } catch {} });
document.addEventListener('dragover', e => { const c = e.target.closest?.('[data-card]'); if (!c || !dragK) return; e.preventDefault(); document.querySelectorAll('.over').forEach(x => x.classList.remove('over')); if (c.dataset.card !== dragK) c.classList.add('over'); });
document.addEventListener('drop', e => { const c = e.target.closest?.('[data-card]'); if (!c || !dragK) return; e.preventDefault(); const to = c.dataset.card; const o = S.order.filter(x => x !== dragK); o.splice(o.indexOf(to), 0, dragK); S.order = o; dragK = null; render(); });
document.addEventListener('dragend', () => { dragK = null; document.querySelectorAll('.dragging,.over').forEach(x => x.classList.remove('dragging','over')); });

/* ---------------- accounts (Supabase email + password) ---------------- */
const authMsg = (text, err) => { const m = $('#auth-msg'); if (m){ m.textContent = text; m.className = 'notice' + (err ? ' err' : ''); } };
async function doAuth(kind, form, fd){
  const email = String(fd.get('email')).trim(), password = String(fd.get('password'));
  if (!supabase){ S.user = {name: fd.get('name') || '', email}; S.view = 'dash'; render(); toast('Preview mode: accounts aren’t connected yet, so nothing is saved. See the README.'); return; }
  const btn = form.querySelector('.btn'); btn.disabled = true; authMsg(kind === 'signup' ? 'Creating your account...' : 'Logging in...');
  try {
    if (kind === 'signup'){
      const { data, error } = await supabase.auth.signUp({ email, password, options:{ data:{ full_name:String(fd.get('name')).trim() }, emailRedirectTo: location.origin } });
      if (error) throw error;
      if (!data.session){ authMsg('Almost done! Check your email and click the link to confirm your account, then log in.'); btn.disabled = false; return; }
      await loadUser(data.session);
    } else {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await loadUser(data.session);
      const nm = String(fd.get('name') || '').trim();
      if (nm && nm !== S.user.name){ S.user.name = nm; supabase.auth.updateUser({ data:{ full_name:nm } }); }
    }
    S.view = 'dash'; render();
    toast(kind === 'signup' ? `Welcome to TimeLeap${S.user.name ? ', ' + S.user.name.split(' ')[0] : ''}!` : 'Welcome back!');
  } catch (e) {
    btn.disabled = false;
    const m = String(e?.message || '');
    authMsg(/invalid login/i.test(m) ? 'That email and password don’t match. Try again or reset your password.'
      : /not confirmed/i.test(m) ? 'Please confirm your email first. Check your inbox for the link.'
      : /already registered/i.test(m) ? 'That email already has an account. Log in instead.'
      : m || 'Something went wrong. Please try again.', true);
  }
}
async function doForgot(fd){
  const msg = $('#fp-msg');
  if (!supabase){ msg.textContent = 'Accounts aren’t connected yet.'; return; }
  const { error } = await supabase.auth.resetPasswordForEmail(String(fd.get('email')).trim(), { redirectTo: location.origin });
  msg.textContent = error ? error.message : 'If that email has an account, a reset link is on its way.';
}
async function doNewPass(fd){
  const { error } = await supabase.auth.updateUser({ password: String(fd.get('password')) });
  if (error) { $('#np-msg').textContent = error.message; return; }
  closeModal(); toast('Password updated.');
}

/* ---------------- AI (server route calls Claude) ---------------- */
async function askAI(payload){
  if (!session) throw new Error('not signed in');
  const r = await fetch('/api/ai', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + session.access_token }, body: JSON.stringify(payload) });
  if (!r.ok) throw new Error('ai ' + r.status);
  return r.json();
}
async function generate(btn){
  const work = S.mode === 'work';
  const acts = (work ? S.wactivities : S.activities).filter(a => a.name && +a.hours > 0);
  if (!acts.length) return toast('Add an activity with some hours first.');
  const mon = addDays(S.sel, -((pd(S.sel).getDay()+6)%7));
  if (btn){ btn.disabled = true; btn.textContent = 'Planning your week...'; }
  try {
    const old = S.blocks; S.blocks = S.blocks.filter(b => !(b.mode === S.mode && b.gen));
    const busy = [];
    for (let i = 0; i < 7; i++){ const d = addDays(mon, i); for (const e of eventsOn(d)){ const s = toMin(e.time); busy.push({day:DOW[pd(d).getDay()], start:toHM(Math.max(0, s-(e.commute||0)-(work?(e.prep||0):0))), end:toHM(Math.min(1439, s+e.dur)), title:e.title}); } for (const b of blocksOn(d)) busy.push({day:DOW[b.dow], start:toHM(b.start), end:toHM(b.start+b.dur), title:b.title}); }
    const res = await askAI({ task:'plan', mode:S.mode, buffer:S.settings.buffer, busy,
      activities: acts.map(a => ({name:a.name, hours:+a.hours, category:cat(a.cat).name, [work?'priority':'gradeWeightPercent']: a.weight})) });
    let placed = 0;
    for (const b of (res.blocks || []).slice(0, 80)){
      const dow = DOW.indexOf(String(b.day).slice(0,3)); if (dow < 0) continue;
      const start = toMin(b.start), dur = Math.min(180, Math.max(15, Math.round((+b.minutes || 60)/15)*15));
      const d = addDays(mon, (dow+6)%7);
      if (busyOn(d).some(([a, z]) => start < z && start + dur > a)) continue;
      const act = acts.find(a => a.name === b.title) || acts.find(a => cat(a.cat).name === b.category);
      S.blocks.push({id:uid(), title:String(b.title || act?.name || 'Study').slice(0, 80), dow, start, dur, cat: act ? act.cat : (work ? 'work' : 'school'), mode:S.mode, gen:true});
      placed++;
    }
    if (!placed){ S.blocks = old; throw new Error('empty plan'); }
    render(); toast(`Your week is planned: ${placed} blocks added.`);
  } catch {
    generateLocal();
  }
}
async function aiSteps(form, goal, due){
  const btn = form.querySelector('.btn'); btn.disabled = true; btn.textContent = 'Breaking it down...';
  let steps = null;
  try { const res = await askAI({ task:'steps', goal, due, today: today() }); if (Array.isArray(res.steps) && res.steps.length) steps = res.steps.slice(0, 10).map(x => ({name:String(x.name).slice(0, 120), date:String(x.date || ''), milestone:!!x.milestone})); } catch {}
  breakdown(goal, due, steps); render();
  toast(steps ? 'Project broken into steps, added to your to-do list and calendar.' : 'Steps added using the standard template. AI planning isn’t available right now.');
}

/* boot */
T.total = T.left = S.timer.study*60;
render();
if (supabase){
  supabase.auth.onAuthStateChange((event, sess) => {
    if (event === 'PASSWORD_RECOVERY') modal(`<h2>Choose a new password</h2><form data-f="newpass" style="display:flex;flex-direction:column;gap:10px"><label class="f">New password<input id="np-pass" name="password" type="password" minlength="8" required autocomplete="new-password"></label><button class="btn">Save password</button><p class="notice" id="np-msg" role="status"></p></form>`);
    if (event === 'SIGNED_OUT') session = null;
    if (sess) session = sess;
  });
  supabase.auth.getSession().then(async ({ data }) => { if (data.session){ await loadUser(data.session); render(); } });
}

}
