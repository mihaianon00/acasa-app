import { Depozit, EroareCheie, EroareLoc } from './sync.js';
import { qrSvg } from './qr.js';
import { ziCurenta, masaUrmatoare } from './zile.js';

const VERSIUNE = 3;

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const PROPRIETAR = local ? 'proba' : location.hostname.split('.')[0];
const LOC = 'acasa-date', API = local ? location.origin + '/api' : 'https://api.github.com';
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), instalat = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const $ = s => document.querySelector(s), ecran = $('#ecran');
const e = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mem = (() => { try { localStorage.setItem('acasa:proba', '1'); localStorage.removeItem('acasa:proba'); return localStorage } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) } } })();

// --- zile
const ZILE = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
const LUNI = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const cheieZi = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dinCheie = s => { const [a, l, z] = s.split('-').map(Number); return new Date(a, l - 1, z) };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nrZi = d => (d.getDay() + 6) % 7, luni = d => plus(d, -nrZi(d));
const intre = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const scurt = d => `${d.getDate()} ${LUNI[d.getMonth()]}`;
const cifra = n => String(n).replace('.', ',');

// --- stare
let dep = null, plan = null, eu = mem.getItem('acasa:eu'), pagina = 'azi', zi = 0, sapt = null, ziuaVazuta = '';
const azi0 = () => ziCurenta(new Date(), plan?.ziua);                 // „azi” al vostru, nu al calendarului
const start = () => dinCheie(dep.ia('comun', 'start') || plan.start);
const saptNr = d => Math.floor(intre(start(), d) / 7) + 1;           // 1 = prima săptămână
const meniuNr = d => (((saptNr(d) - 1) % 2) + 2) % 2;                 // 0 sau 1
const altul = () => eu === 'el' ? 'ea' : 'el';

const semn = {
  azi: '<path d="M4 11h16M8 3v4m8-4v4M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zm4 10 2 2 4-4"/>',
  cos: '<path d="M3 8h18l-2 11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM8 8l3-5m5 5-3-5M9 12v4m6-4v4"/>',
  talie: '<path d="M4 4v15a1 1 0 0 0 1 1h15M8 9l4 3 3-1 5 5"/>',
  st: '<path d="m15 5-7 7 7 7"/>', dr: '<path d="m9 5 7 7-7 7"/>',
  roata: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
};
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${semn[n]}</svg>`;
const bifa = (id, on, stanga, dreapta = '', cls = '') => `<button class="bif ${cls}" data-b="${e(id)}" aria-pressed="${!!on}"><i></i><span>${stanga}</span>${dreapta ? `<em>${e(dreapta)}</em>` : ''}</button>`;

// --- ecranul Azi
function miscarea(p, d) { const m = plan.persoane[p].miscare[nrZi(d)]; return m.din && saptNr(d) < m.din ? m.pana : m.t }
function azi() {
  const acum = new Date(), d = plus(azi0(), zi), k = cheieZi(d), p = plan.persoane[eu], z = plan.meniu[meniuNr(d)][nrZi(d)], maine = plan.meniu[meniuNr(plus(d, 1))][nrZi(plus(d, 1))];
  const on = p.bife.map((_, i) => dep.ia(eu, `b|${k}|${i}`)), nr = on.filter(Boolean).length;
  const urm = zi === 0 ? masaUrmatoare(p.ore, acum, plan.ziua) : -1, n = saptNr(d);
  const tarziu = zi === 0 && cheieZi(acum) !== k; // a trecut miezul nopții, dar ziua voastră nu s-a terminat
  const lista = l => `<ul>${l.map(x => `<li>${e(x)}</li>`).join('')}</ul>`;
  return `<header class="sus"><div class="lat">
    <div class="rand"><h1>${ZILE[nrZi(d)]}</h1><button class="rot" data-zi="-1" aria-label="Ziua dinainte">${svg('st')}</button><button class="rot" data-zi="1" aria-label="Ziua următoare">${svg('dr')}</button><button class="rot" data-mergi="setari" aria-label="Setări">${svg('roata')}</button></div>
    <p>${scurt(d)}${n > 0 ? `, săptămâna ${n}` : ''}${z.forta ? ', zi de forță' : ''}${tarziu ? `. Ziua ține până la ${plan.ziua}:00` : ''}${zi ? ` <button class="azi" data-zi="0">Înapoi la azi</button>` : ''}</p>
    ${zi <= 0 ? `<div class="pasi" role="img" aria-label="${nr} din ${on.length} bifate">${on.map((_, i) => `<i class="${i < nr ? 'a' : ''}"></i>`).join('')}</div>` : ''}
  </div></header>
  <div class="ordine"><div class="lat"><b>Întâi legumele</b>, apoi carnea, ouăle sau brânza, la urmă cartoful, orezul sau fructul.</div></div>
  <main class="lat">
    ${z.mese.map((m, i) => `<section class="masa ${i === urm ? 'acum' : ''}"><div class="cap"><span class="ora">${p.ore[i]}</span><div><h3>${e(m[eu].nume)}</h3><span class="fel">${e(m.masa)}</span></div></div>
      <div class="por">${lista(m[eu].portie)}${m[eu].carb ? `<p class="carb">${m[eu].carb} g carbohidrați</p>` : ''}
      <details data-d="${k}-${i}"><summary>Cum se face și porția ${eu === 'el' ? 'ei' : 'lui'}</summary><p>${e(m.cum)}</p><p style="margin-top:8px"><b>${e(plan.persoane[altul()].nume)}${m.el.nume !== m.ea.nume ? `: ${e(m[altul()].nume.toLowerCase())}` : ''}</b></p>${lista(m[altul()].portie)}</details></div></section>`).join('')}
    ${maine.carne.length ? `<h2>${tarziu ? 'Mută acum' : e(plan.frig || 'Diseară, mută')} în frigider pentru ${zi ? 'ziua următoare' : 'mâine'}</h2><p>${maine.carne.map(e).join(', ')}</p>` : ''}
    <h2>${zi > 0 ? 'De făcut' : `Bifează ce ai făcut (${nr} din ${on.length})`}</h2>
    ${p.bife.map((t, i) => { const x = t === '{miscare}' ? `<b>Mișcarea zilei:</b> ${e(miscarea(eu, d))}` : e(t); return zi > 0 ? `<p style="padding:8px 0">${x}</p>` : bifa(`b|${k}|${i}`, on[i], x) }).join('')}
    <h2>De ținut minte</h2><ul class="note">${p.note.map(x => `<li>${e(x)}</li>`).join('')}</ul>
  </main>`;
}

// --- ecranul Cumpărături
function lucruri(l) { // toate, cu cheia fiecăruia
  const k = cheieZi(l), r = [];
  plan.cumparaturi[meniuNr(l)].forEach((s, i) => s.grupe.forEach(g => g.lucruri.forEach(([n]) => r.push(`c|${k}|${i}|${n}`))));
  return r;
}
const adaugate = () => Object.entries(dep.doc('comun').d).filter(([k, x]) => k.startsWith('x|') && x.v).sort((a, b) => a[0] < b[0] ? -1 : 1);
function cumparaturi() {
  if (sapt === null) sapt = nrZi(azi0()) === 6 ? 1 : 0; // duminica se cumpără pentru săptămâna care vine
  return `<header class="sus"><div class="lat"><div class="rand"><h1>Cumpărături</h1></div><p id="numar"></p></div></header>
  <main class="lat"><div class="seg">${['Săptămâna asta', 'Săptămâna viitoare'].map((t, i) => `<button data-sapt="${i}" aria-pressed="${sapt === i}">${t}</button>`).join('')}</div>
  <form id="adauga"><input class="camp" id="nou" maxlength="80" placeholder="Adaugă ceva" aria-label="Adaugă ceva pe listă" autocomplete="off" enterkeyhint="done"><button class="plin">Adaugă</button></form>
  <div id="lista"></div></main>`;
}
function listaCump() {
  const l = plus(luni(azi0()), sapt * 7), k = cheieZi(l), c = plan.cumparaturi[meniuNr(l)], tot = lucruri(l), ad = adaugate();
  const luate = tot.filter(x => dep.ia('comun', x)).length + ad.filter(([, x]) => x.v.ok).length;
  $('#numar').textContent = `${scurt(l)} – ${scurt(plus(l, 6))}: ${luate} din ${tot.length + ad.length} luate`;
  $('#lista').innerHTML = (ad.length ? `<h2>Adăugate de voi</h2>${ad.map(([id, x]) => `<div style="display:flex;align-items:center">${bifa(id, x.v.ok, e(x.v.n), '', 'cump')}<button class="sterg" data-scoate="${e(id)}" aria-label="Scoate ${e(x.v.n)}">Scoate</button></div>`).join('')}` : '')
    + c.map((s, i) => `<h2>${e(s.titlu)}</h2>${s.cand ? `<p class="slab">${e(s.cand)}</p>` : ''}${s.grupe.map(g => (g.titlu ? `<h3 class="gr">${e(g.titlu)}</h3>` : '') + g.lucruri.map(([n, q]) => bifa(`c|${k}|${i}|${n}`, dep.ia('comun', `c|${k}|${i}|${n}`), e(n), q, 'cump')).join('')).join('')}`).join('')
    + `<h2>În cămară, o singură dată</h2>${plan.camara.map(n => bifa(`p|${n}`, dep.ia('comun', `p|${n}`), e(n), '', 'cump')).join('')}
    <details data-d="schimb"><summary>Ce puneți dacă lipsește ceva</summary><table>${plan.schimburi.map(([a, b]) => `<tr><td>${e(a)}</td><td>${e(b)}</td></tr>`).join('')}</table></details>`;
}

// --- ecranul Talia
const masuri = () => Object.entries(dep.doc(eu).d).filter(([k, x]) => k.startsWith('t|') && typeof x.v === 'number').map(([k, x]) => [k.slice(2), x.v]).sort((a, b) => a[0] < b[0] ? -1 : 1);
function talia() {
  return `<header class="sus"><div class="lat"><div class="rand"><h1>Talia</h1></div><p>O dată pe săptămână, duminică la trezire, la nivelul buricului.</p></div></header>
  <main class="lat"><div id="cifre"></div>
  <form id="masoara"><label class="et">Centimetri<input class="camp" id="cm" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="de exemplu 92,5"></label><label class="et">Ziua<input class="camp" id="cand" type="date" value="${cheieZi(azi0())}" max="${cheieZi(new Date())}"></label><button class="plin" style="flex:1 1 100%">Salvează</button></form>
  <p class="gres" id="grescm" role="alert"></p><div id="istoric"></div></main>`;
}
function cifre() {
  const m = masuri(), u = m.at(-1), p = m[0], dif = m.length > 1 ? Math.round((u[1] - p[1]) * 10) / 10 : 0;
  $('#cifre').innerHTML = !m.length ? '<p style="margin-top:22px">Pune prima măsurătoare. De la a doua apare graficul.</p>'
    : `<p class="cifra">${cifra(u[1])} <small>cm, ${scurt(dinCheie(u[0]))}</small></p>${m.length > 1 ? `<p style="margin-top:8px">${dif < 0 ? `Cu ${cifra(-dif)} cm mai puțin` : dif > 0 ? `Cu ${cifra(dif)} cm mai mult` : 'La fel ca'} ${dif ? 'decât' : ''} la început (${scurt(dinCheie(p[0]))}).</p>` : ''}${m.length > 1 ? '<svg class="graf" id="graf" role="img" aria-label="Graficul taliei"></svg>' : ''}`;
  $('#istoric').innerHTML = m.length ? `<h2>Măsurători</h2><ul class="ist">${[...m].reverse().map(([k, v]) => `<li><span>${scurt(dinCheie(k))}</span><b>${cifra(v)} cm</b><button class="sterg" data-sterge="t|${k}" aria-label="Șterge măsurătoarea din ${scurt(dinCheie(k))}">Șterge</button></li>`).join('')}</ul>` : '';
  deseneaza(m);
}
function deseneaza(m) {
  const g = $('#graf'); if (!g) return;
  const W = g.clientWidth, H = g.clientHeight, v = m.map(x => x[1]), a = Math.floor(Math.min(...v) - 1), b = Math.ceil(Math.max(...v) + 1), z0 = dinCheie(m[0][0]), zile = Math.max(1, intre(z0, dinCheie(m.at(-1)[0])));
  const x = k => 38 + (W - 54) * intre(z0, dinCheie(k)) / zile, y = c => 12 + (H - 44) * (b - c) / (b - a), pas = Math.max(1, Math.ceil((b - a) / 4));
  let s = ''; for (let c = a; c <= b; c += pas) s += `<line class="l" x1="38" x2="${W}" y1="${y(c)}" y2="${y(c)}"/><text x="0" y="${y(c) + 4}">${c}</text>`;
  s += `<path class="t" d="M${m.map(([k, c]) => `${x(k).toFixed(1)} ${y(c).toFixed(1)}`).join('L')}"/>${m.map(([k, c]) => `<circle cx="${x(k).toFixed(1)}" cy="${y(c).toFixed(1)}" r="5"/>`).join('')}`;
  s += `<text x="38" y="${H - 6}">${scurt(z0)}</text><text x="${W}" y="${H - 6}" text-anchor="end">${scurt(dinCheie(m.at(-1)[0]))}</text>`;
  g.innerHTML = s;
}

// --- Setări
let aratQr = false;
const legatura = () => `${local ? location.origin + '/' : location.origin + location.pathname}#k=${dep.cheie}`;
function setari() {
  const s = start();
  return `<header class="sus"><div class="lat"><div class="rand"><h1>Setări</h1><button class="rot" data-mergi="azi" aria-label="Închide">${svg('x')}</button></div></div></header>
  <main class="lat"><h2>Cine folosește telefonul acesta</h2><div class="seg">${['el', 'ea'].map(p => `<button data-eu="${p}" aria-pressed="${eu === p}">${e(plan.persoane[p].nume)}</button>`).join('')}</div>
  <h2>Când începe prima săptămână</h2><p>Luni, ${scurt(s)} ${s.getFullYear()}. Se schimbă pe ambele telefoane.</p>
  <button class="gol" data-start="7">Mută cu o săptămână mai târziu</button><button class="gol" data-start="-7">Mută cu o săptămână mai devreme</button>
  <h2>Pune aplicația pe alt telefon</h2><p>Deschide camera pe celălalt telefon și îndreapt-o spre cod. Codul conține cheia, deci nu îl arăta altcuiva și nu îi face poză.</p>
  ${aratQr ? `<div class="qr">${qrSvg(legatura())}</div><button class="gol" data-qr="0">Ascunde codul</button>` : '<button class="plin" data-qr="1">Arată codul</button>'}
  <h2>Telefonul acesta</h2><p id="ultima"></p><p class="slab">Versiunea ${VERSIUNE}</p><button class="gol" data-iesi="1">Scoate cheia din telefonul acesta</button></main>`;
}

// --- desenat
const PAG = { azi, cumparaturi, talia, setari };
function deschise(f) { // păstrează ce era desfăcut
  const d = new Set([...document.querySelectorAll('details[open]')].map(x => x.dataset.d)); f();
  document.querySelectorAll('details').forEach(x => { if (d.has(x.dataset.d)) x.open = true });
}
function parti() { if (pagina === 'cumparaturi') listaCump(); if (pagina === 'talia') cifre(); if (pagina === 'setari') $('#ultima').textContent = textUltima() }
function deseneazaTot(sus) {
  ziuaVazuta = cheieZi(azi0());
  deschise(() => {
    ecran.innerHTML = PAG[pagina]() + `<div class="stare" role="status"></div><nav class="jos"><div>${[['azi', 'azi', 'Azi'], ['cumparaturi', 'cos', 'Cumpărături'], ['talia', 'talie', 'Talia']].map(([p, s, t]) => `<button data-mergi="${p}" ${pagina === p ? 'aria-current="page"' : ''}>${svg(s)}${t}</button>`).join('')}</div></nav>`;
    parti();
  });
  arataStare(); if (sus) scrollTo(0, 0);
}
function improspateaza() { // fără să strice ce scrii
  if (pagina === 'azi') deseneazaTot(); else if (pagina !== 'setari') deschise(parti); else parti();
}

// --- salvat și adus
let stare = '', ultima = Number(mem.getItem('acasa:ultima')) || 0, merge = false, iar = false, ceas = 0;
const textUltima = () => ultima ? `Ultima legătură cu locul privat: ${scurt(new Date(ultima))}, ${new Date(ultima).toTimeString().slice(0, 5)}.` : 'Încă nu s-a legat la locul privat.';
function arataStare() { const s = $('.stare'); if (s) s.textContent = stare }
function puneStare(s) { stare = s; arataStare() }
async function sinc() {
  if (!dep || !plan || !eu) return;
  if (merge) { iar = true; return }
  merge = true;
  try {
    do {
      iar = false; let nou = await dep.aduPlan();
      if (nou) plan = dep.plan();
      for (const n of [eu, 'comun', altul()]) if (n !== altul() || dep.doc(n).murdar) nou = await dep.sincDoc(n) || nou;
      if (nou) improspateaza();
    } while (iar);
    ultima = Date.now(); mem.setItem('acasa:ultima', ultima); puneStare('');
    if (pagina === 'setari') parti();
  } catch (x) {
    if (x instanceof EroareCheie) puneStare('Cheia nu mai e bună. Bifele rămân în telefon.');
    else if (x instanceof EroareLoc) puneStare('Cheia nu poate salva. Verifică drepturile ei.');
    else puneStare(dep.deTrimis() ? 'Fără legătură. Se trimite când revine.' : '');
  } finally { merge = false }
}
const curand = (ms = 600) => { clearTimeout(ceas); ceas = setTimeout(sinc, ms) };
function pune(doc, k, v) { dep.pune(doc, k, v); curand() }

function ziNoua() { if (cheieZi(azi0()) !== ziuaVazuta) { zi = 0; sapt = null; deseneazaTot() } }
document.addEventListener('visibilitychange', () => {
  if (!plan || !eu) return;
  if (document.hidden) { if (dep.deTrimis()) sinc(); return }
  ziNoua(); sinc();
});
addEventListener('online', () => sinc());
addEventListener('hashchange', () => { if (location.hash.startsWith('#k=')) location.reload() });
addEventListener('resize', () => { if (pagina === 'talia' && plan && eu) deseneaza(masuri()) });
setInterval(() => { if (document.hidden || !plan || !eu) return; if (pagina === 'azi') ziNoua(); sinc() }, 45000);

// --- atingeri
ecran.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.b) {
    const doc = d.b.startsWith('b|') ? eu : 'comun', v = b.getAttribute('aria-pressed') !== 'true';
    pune(doc, d.b, d.b.startsWith('x|') ? { ...dep.ia(doc, d.b), ok: v } : v ? 1 : 0);
    const loc = b.dataset.b; improspateaza(); document.querySelector(`[data-b="${CSS.escape(loc)}"]`)?.focus({ preventScroll: true });
  } else if (d.mergi) { pagina = d.mergi; aratQr = false; deseneazaTot(true) }
  else if (d.zi) { zi = d.zi === '0' ? 0 : zi + Number(d.zi); deseneazaTot(true) }
  else if (d.sapt) { sapt = Number(d.sapt); deseneazaTot() }
  else if (d.scoate) { pune('comun', d.scoate, null); parti() }
  else if (d.sterge) { pune(eu, d.sterge, null); parti() }
  else if (d.eu) { eu = d.eu; mem.setItem('acasa:eu', eu); deseneazaTot(); sinc() }
  else if (d.start) { pune('comun', 'start', cheieZi(plus(start(), Number(d.start)))); deseneazaTot() }
  else if (d.qr) { aratQr = d.qr === '1'; deseneazaTot(); if (aratQr) $('.qr').scrollIntoView({ block: 'center' }) }
  else if (d.iesi) { if (b.dataset.sigur) { for (const k of ['cheie', 'eu', 'plan', 'ultima', 'doc:el', 'doc:ea', 'doc:comun']) mem.removeItem('acasa:' + k); location.replace(location.pathname) } else { b.dataset.sigur = 1; b.textContent = dep.deTrimis() ? 'Ai bife netrimise, se pierd. Atinge iar ca să o scoți' : 'Sigur? Atinge încă o dată' } }
});
ecran.addEventListener('submit', ev => {
  ev.preventDefault();
  if (ev.target.id === 'adauga') {
    const n = $('#nou').value.trim(); if (!n) return;
    pune('comun', `x|${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`, { n, ok: false }); $('#nou').value = ''; parti();
  } else if (ev.target.id === 'masoara') {
    const v = Math.round(parseFloat($('#cm').value.replace(',', '.')) * 10) / 10, k = $('#cand').value;
    if (!(v >= 40 && v <= 200) || !k) { $('#grescm').textContent = 'Scrie centimetrii ca număr, de exemplu 92,5, și alege ziua.'; return }
    $('#grescm').textContent = ''; pune(eu, `t|${k}`, v); $('#cm').value = ''; $('#cm').blur(); parti();
  } else if (ev.target.id === 'cheia') incearca($('#k').value);
});

// --- intrarea
function intrare(mesaj = '') {
  ecran.innerHTML = `<div class="intra"><div class="lat"><h1>Acasă</h1><p>Pagina e goală până pui cheia. Cheia rămâne doar în telefonul acesta.</p>
  <form id="cheia"><input class="camp" id="k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cheia" aria-label="Cheia" style="flex:1 1 100%"><button class="plin" style="flex:1 1 100%">Deschide</button></form>
  <button class="gol" id="lipeste">Lipește cheia</button><p class="gres" role="alert">${e(mesaj)}</p></div></div>`;
  $('#lipeste').onclick = async () => { try { incearca(await navigator.clipboard.readText()) } catch { $('.gres').textContent = 'Ține apăsat în căsuță și alege Lipește.' } };
}
function peIphone(k) { // aplicația de pe ecranul iPhone-ului nu vede ce s-a salvat în Safari
  ecran.innerHTML = `<div class="intra"><div class="lat"><h1>Trei pași pe iPhone</h1><ol><li><b>Copiază cheia</b> cu butonul de jos.</li><li>Atinge butonul de distribuire din Safari, pătratul cu săgeată în sus. Dacă nu îl vezi, e în meniul cu trei puncte. Alege <b>Adaugă pe ecranul principal</b>.</li><li>Deschide <b>Acasă</b> de pe ecranul iPhone-ului și atinge <b>Lipește cheia</b>.</li></ol>
  <button class="plin" id="copie">Copiază cheia</button><button class="gol" id="aici">Folosește doar în Safari</button><p class="gres" role="status"></p></div></div>`;
  $('#copie').onclick = async () => { try { await navigator.clipboard.writeText(k); $('#copie').textContent = 'Copiată. Treci la pasul 2' } catch { $('.gres').textContent = 'Nu am putut copia. Atinge încă o dată.' } };
  $('#aici').onclick = () => incearca(k);
}
async function incearca(text) {
  const k = (String(text).match(/(?:#k=)?([A-Za-z0-9_]{20,})\s*$/) || [])[1];
  if (!k) return intrare('Asta nu arată ca o cheie. Copiaz-o din nou, întreagă.');
  const d = new Depozit({ api: API, owner: PROPRIETAR, repo: LOC, cheie: k, mem });
  const b = $('#cheia button, #aici'); if (b) { b.textContent = 'Se deschide…'; b.disabled = true }
  try { await d.aduPlan() } catch (x) {
    return intrare(x instanceof EroareCheie ? 'Cheia nu e bună sau a expirat.' : x instanceof EroareLoc ? 'Cheia nu are voie în locul cu date.' : 'Nu am legătură la internet. Încearcă din nou.');
  }
  mem.setItem('acasa:cheie', k); navigator.storage?.persist?.().catch(() => {}); porneste(d);
}
function alege() {
  ecran.innerHTML = `<div class="intra"><div class="lat"><h1>Al cui e telefonul?</h1><p>Poți schimba oricând din setări.</p>${['el', 'ea'].map(p => `<button class="plin" data-eu="${p}">${e(plan.persoane[p].nume)}</button>`).join('')}</div></div>`;
}
function porneste(d) { dep = d; plan = d.plan(); if (!plan) return intrare(); if (!eu) return alege(); deseneazaTot(true); sinc() }

{
  const h = location.hash.match(/^#k=([A-Za-z0-9_]+)$/), k = mem.getItem('acasa:cheie');
  if (h) history.replaceState(null, '', location.pathname);
  if (h && ios && !instalat) peIphone(h[1]);
  else if (h) incearca(h[1]);
  else if (k) porneste(new Depozit({ api: API, owner: PROPRIETAR, repo: LOC, cheie: k, mem }));
  else intrare();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
