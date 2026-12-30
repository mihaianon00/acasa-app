import { Depozit, EroareCheie, EroareLoc } from './sync.js';
import { qrSvg } from './qr.js';
import { ziCurenta, masaUrmatoare, litera } from './zile.js';
import { DESENE } from './desene.js';

const VERSIUNE = 9;

const local = ['localhost', '127.0.0.1'].includes(location.hostname);
const PROPRIETAR = local ? 'proba' : location.hostname.split('.')[0];
const LOC = 'acasa-date', API = local ? location.origin + '/api' : 'https://api.github.com';
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), instalat = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

const $ = s => document.querySelector(s), ecran = $('#ecran');
const e = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const mem = (() => { try { localStorage.setItem('acasa:proba', '1'); localStorage.removeItem('acasa:proba'); return localStorage } catch { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) } } })();

// --- zile
const ZILE = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];
const LITERE = 'LMMJVSD';
const LUNI = ['ianuarie', 'februarie', 'martie', 'aprilie', 'mai', 'iunie', 'iulie', 'august', 'septembrie', 'octombrie', 'noiembrie', 'decembrie'];
const cheieZi = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dinCheie = s => { const [a, l, z] = s.split('-').map(Number); return new Date(a, l - 1, z) };
const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const nrZi = d => (d.getDay() + 6) % 7, luni = d => plus(d, -nrZi(d));
const intre = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const scurt = d => `${d.getDate()} ${LUNI[d.getMonth()]}`;
const cifra = n => String(n).replace('.', ',');

// --- stare
let dep = null, plan = null, ghid = null, ghidCand = 0, eu = mem.getItem('acasa:eu'), pagina = 'azi', zi = 0, sapt = null, ziuaVazuta = '';
const azi0 = () => ziCurenta(new Date(), plan?.ziua);                 // „azi” al vostru, nu al calendarului
const start = () => dinCheie(dep.ia('comun', 'start') || plan.start);
const saptNr = d => Math.floor(intre(start(), d) / 7) + 1;           // 1 = prima săptămână
const meniuNr = d => (((saptNr(d) - 1) % 2) + 2) % 2;                 // 0 sau 1
const startA = () => dinCheie(dep.ia('comun', 'starta') || plan.antren?.start || plan.start);
const saptA = d => Math.floor(intre(startA(), d) / 7) + 1;            // săptămâna de antrenament
const altul = () => eu === 'el' ? 'ea' : 'el';

const semn = {
  azi: '<rect x="4" y="5" width="16" height="15.5" rx="4"/><path d="M8.5 3v4m7-4v4M8.7 13.4l2.4 2.4 4.4-4.6"/>',
  cos: '<path d="M4.2 9.5h15.6l-1.5 8.8a2.4 2.4 0 0 1-2.4 2H8.1a2.4 2.4 0 0 1-2.4-2zM8.4 9.5l2.8-5.6m4.4 5.6-2.8-5.6M10 13v3.6m4-3.6v3.6"/>',
  forta: '<path d="M3.6 10v4M7 6.8v10.4M17 6.8v10.4M20.4 10v4M7 12h10"/>',
  talie: '<path d="M4 17.5l5-5.2 3.6 3L20 7.5M15 7.5h5v5"/>',
  roata: '<path d="M4 8h8m5 0h3M4 16h3m5 0h8"/><circle cx="14.5" cy="8" r="2.4"/><circle cx="9.5" cy="16" r="2.4"/>',
  frig: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.6 12 7l2.5-2.4M9.5 19.4 12 17l2.5 2.4"/>',
  minte: '<path d="M9 18.5h6M10 21h4M12 3.2a6.2 6.2 0 0 0-3.7 11.2c.5.4.8.9.8 1.5h5.8c0-.6.3-1.1.8-1.5A6.2 6.2 0 0 0 12 3.2z"/>',
  carte: '<path d="M12 6.6C10.2 5.2 7.6 4.8 4 5v13.2c3.6-.2 6.2.2 8 1.6 1.8-1.4 4.4-1.8 8-1.6V5c-3.6-.2-6.2.2-8 1.6zM12 6.6v13.2"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11.2v5M12 7.9v.1"/>', cauta: '<circle cx="10.8" cy="10.8" r="6"/><path d="m15.4 15.4 4.4 4.4"/>',
  v_b: '<path d="m7 12.3 3.4 3.5 6.6-7.2"/>', v_m: '<path d="M7 12h10"/>', v_n: '<path d="m8 8 8 8M16 8l-8 8"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>', bif: '<path d="m6.8 12.4 3.5 3.6 7-7.4"/>',
};
const svg = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${semn[n]}</svg>`;
const inel = (n, din, r, gros) => { // inelul zilei, ca în Fitness
  const c = 2 * Math.PI * r, m = r + gros / 2, p = din ? n / din : 0;
  return `<svg class="inel${p === 1 ? ' plin5' : ''}" viewBox="0 0 ${2 * m} ${2 * m}" aria-hidden="true"><g fill="none" stroke-width="${gros}" transform="rotate(-90 ${m} ${m})"><circle class="f" cx="${m}" cy="${m}" r="${r}"/>${p ? `<circle class="p" cx="${m}" cy="${m}" r="${r}" stroke-linecap="round" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - p)).toFixed(2)}"/>` : ''}</g></svg>`;
};
const cap = (titlu, sub = '', dreapta = '', jos = '') => `<div class="bara" aria-hidden="true">${titlu}</div><header class="sus"><div class="lat"><div class="rand"><div class="tit">${sub}<h1>${titlu}</h1></div>${dreapta}</div>${jos}</div></header>`;
const segment = (nume, l) => `<div class="seg" role="group" aria-label="${nume}">${l.map(([atr, text, on]) => `<button ${atr} aria-pressed="${!!on}">${text}</button>`).join('')}</div>`;
const bifa = (id, on, stanga, dreapta = '', cls = '') => `<button class="bif ${cls}" data-b="${e(id)}" aria-pressed="${!!on}"><i>${svg('bif')}</i><span>${stanga}</span>${dreapta ? `<em>${e(dreapta)}</em>` : ''}</button>`;

// --- ecranul Azi
function miscarea(p, d) { const m = plan.persoane[p].miscare[nrZi(d)]; return m.din && saptA(d) < m.din ? m.pana : m.t }
const eForta = d => miscarea(eu, d) === 'Forță';
const ziForta = (d, pas) => { for (let i = pas; Math.abs(i) < 8; i += pas) if (eForta(plus(d, i))) return plus(d, i); return d }; // cea dinainte sau cea de după
const literaZi = x => litera(saptA(x), nrZi(x));
const inceput = k => Object.entries(dep.doc(eu).d).some(([c, x]) => c.startsWith(`g|${k}|`) && x.v?.ok);
function ziuaAB(d) { // ce ai ales tu; altfel ziua de forță de azi; altfel cea sărită sau următoarea
  const ales = dep.ia(eu, `z|${cheieZi(d)}`); if (ales) return ales;
  if (eForta(d)) return literaZi(d);
  const u = ziForta(d, -1); return u >= startA() && !inceput(cheieZi(u)) ? literaZi(u) : literaZi(ziForta(d, 1));
}

// --- antrenamentul
const cheieG = (k, id) => `g|${k}|${id}`;
function ultimaKg(k, id) { // ultima greutate notată înainte de ziua k
  let r = null; for (const [c, x] of Object.entries(dep.doc(eu).d)) { const [g, z, i] = c.split('|'); if (g === 'g' && i === id && z < k && x.v?.kg && (!r || z > r[0])) r = [z, x.v.kg] } return r;
}
const locul = () => plan.antren.loc.find(l => l.id === mem.getItem('acasa:unde')) || plan.antren.loc[0];
const listaEx = d => locul().zile[ziuaAB(d)];
const facuteG = (d, k) => listaEx(d).filter(x => dep.ia(eu, cheieG(k, x.id))?.ok).length;
function antrenament() {
  const d = azi0(), k = cheieZi(d), L = locul(), n = Math.max(1, saptA(d)), l = listaEx(d), nr = facuteG(d, k), scurt3 = L.id === 'scurt', f = eForta(d), u = ziForta(d, 1), ab = ziuaAB(d);
  const serii = scurt3 || n < 3 ? 2 : 3, rep = L.rep || (scurt3 || n < 5 ? '10' : '8–12'), rez = plan.antren.rezerva?.[eu] || (n < 3 ? 4 : n < 5 ? 3 : 2);
  return cap('Antrenament', `<p>${f ? `Azi, ${ZILE[nrZi(d)].toLowerCase()}` : `Următorul: ${ZILE[nrZi(u)].toLowerCase()}, ${scurt(u)}`}</p>`, `<div class="scor" role="img" aria-label="${nr} din ${l.length} exerciții făcute">${inel(nr, l.length, 21, 6)}<b>${nr}</b></div>`)
  + `<main class="lat">${segment('Unde', plan.antren.loc.map(x => [`data-unde="${x.id}"`, e(x.nume), x === L]))}
    ${f ? '' : `<p class="slab reg">Azi e rândul la: ${e(miscarea(eu, d).replace(/^\S/, x => x.toLowerCase()))}. Dacă vrei forță azi, bifează aici.</p>`}
    <h2>${scurt3 ? 'Trei exerciții' : `Ziua ${ab}`}<small>${nr} din ${l.length}</small></h2>
    <p class="slab">${scurt3 ? `${serii} ture, câte ${rep} repetări` : `${serii} serii × ${rep} repetări, întoarcere lentă`}. Te oprești când ai mai putea face ${rez}.</p>
    <div class="card lista">${l.map(x => { const q = plan.antren.ex[x.id], c = cheieG(k, x.id), v = dep.ia(eu, c) || {}, um = ultimaKg(k, x.id), sub = [q.rep, v.kg ? `${cifra(v.kg)} kg` : um ? `data trecută ${cifra(um[1])} kg` : ''].filter(Boolean).join(', ');
      return `<div class="exr"><button class="cerc" data-g="${c}" aria-pressed="${!!v.ok}" aria-label="${e(q.n)}, făcut"><i>${svg('bif')}</i></button><details data-d="${k}-g-${x.id}"><summary><span>${e(q.n)}<small>${e(sub || mare(q.m))}</small></span></summary>
        <div class="des">${DESENE[x.id] || ''}</div><p>${e(q.cum)}</p><p class="at">${e(q.at)}</p><p class="slab">Lucrează: ${e(q.m)}. În engleză: <span lang="en">${e(q.en)}</span>.</p><p class="slab">Prima dată: ${e(x[eu])}.</p>
        ${q.pas ? `<div class="kg" data-k="${c}" data-p="${q.pas}" data-de="${um ? um[1] : x['k' + eu]}"><button data-kg="-1" aria-label="Mai puțin">−</button><label><input inputmode="decimal" maxlength="5" value="${v.kg ? cifra(v.kg) : ''}" placeholder="${cifra(um ? um[1] : x['k' + eu])}" aria-label="Greutatea, în kilograme">kg</label><button data-kg="1" aria-label="Mai mult">+</button></div>` : ''}</details></div>` }).join('')}</div>
    ${scurt3 ? '' : `<button class="gol" data-z="${ab === 'A' ? 'B' : 'A'}">Arată ziua ${ab === 'A' ? 'B' : 'A'}</button>`}</main>`;
}
function puneG(c, v) {
  pune(eu, c, { ...dep.ia(eu, c), ...v }); const k = c.split('|')[1], d = dinCheie(k);
  if (v.ok && facuteG(d, k) === listaEx(d).length) pune(eu, `b|${k}|${plan.persoane[eu].bife.indexOf('{miscare}')}`, 1); // toate făcute: și mișcarea zilei
}
const CANT = /^([\d½¼¾.,]+(?: (?:g|kg|ml|l|lingur[ăi]|lingurițe?|linguriță|căni|cană|legătur[ăi]))?) (?:de )?(.+)$/;
const mare = x => x[0].toUpperCase() + x.slice(1);
const randuri = (l, fel = []) => `<ul class="ing">${l.map((x, i) => { const m = x.match(CANT); return `<li${fel[i] === undefined ? '' : ` class="f${fel[i]}"`}><span>${cuInfo(mare(m ? m[2] : x))}</span>${m ? `<em>${e(m[1])}</em>` : ''}</li>` }).join('')}</ul>`;
const facute = (k, p) => p.bife.reduce((n, _, i) => n + (dep.ia(eu, `b|${k}|${i}`) ? 1 : 0), 0);
function saptamana(d, p) { // banda cu zile: două săptămâni înapoi, două înainte
  const a = azi0(), l0 = luni(a);
  return `<div class="sapt">${[-2, -1, 0, 1, 2].map(s => `<div class="pag">${ZILE.map((nume, i) => {
    const x = plus(l0, s * 7 + i), n = intre(a, x), f = facute(cheieZi(x), p);
    return `<button data-zi="${n}" class="${n === 0 ? 'az' : ''}" ${n === intre(a, d) ? 'aria-current="date"' : ''} aria-label="${nume}, ${scurt(x)}${n <= 0 ? `, ${f} din ${p.bife.length} bifate` : ''}"><small>${LITERE[i]}</small><span>${n <= 0 ? inel(f, p.bife.length, 16, 3) : ''}<b>${x.getDate()}</b></span></button>`;
  }).join('')}</div>`).join('')}</div>`;
}
function azi() {
  const acum = new Date(), d = plus(azi0(), zi), k = cheieZi(d), p = plan.persoane[eu], z = plan.meniu[meniuNr(d)][nrZi(d)], maine = plan.meniu[meniuNr(plus(d, 1))][nrZi(plus(d, 1))];
  const on = p.bife.map((_, i) => dep.ia(eu, `b|${k}|${i}`)), nr = on.filter(Boolean).length;
  const urm = zi === 0 ? masaUrmatoare(p.ore, acum, plan.ziua) : -1, n = saptNr(d);
  const tarziu = zi === 0 && cheieZi(acum) !== k; // a trecut miezul nopții, dar ziua voastră nu s-a terminat
  const o = altul();
  return cap(ZILE[nrZi(d)], `<p>${scurt(d)}${n > 0 ? `, săptămâna ${n}` : ''}</p>`,
    `${zi ? '<button class="glas azi" data-zi="0">Azi</button>' : `<div class="scor" role="img" aria-label="${nr} din ${on.length} bifate">${inel(nr, on.length, 21, 6)}<b>${nr}</b></div>`}<button class="glas" data-mergi="setari" aria-label="Setări">${svg('roata')}</button>`, saptamana(d, p))
  + `<main class="lat">
    ${eForta(d) || tarziu ? `<p class="et2">${eForta(d) ? '<b>Zi de forță</b>' : ''}${tarziu ? `<span>Ziua ține până la ${plan.ziua}:00</span>` : ''}</p>` : ''}
    <p class="ordine"><span class="f0">Întâi legume</span><span class="f1">apoi proteine</span><span class="f3">la urmă restul</span></p>
    ${z.mese.map((m, i) => `<details class="card masa ${i === urm ? 'acum' : ''}" data-d="${k}-m${i}" ${i === urm ? 'open' : ''}><summary><span class="ora">${p.ore[i]}</span><div><h3>${e(m[eu].nume)}</h3><p>${i === urm ? '<b>Urmează</b>' : e(m.masa)}${m[eu].carb ? `, ${m[eu].carb} g carbohidrați` : ''}</p></div></summary>
      ${randuri(m[eu].portie, m[eu].fel)}
      <details class="cum" data-d="${k}-${i}"><summary>Cum se face și porția ${eu === 'el' ? 'ei' : 'lui'}</summary><p>${e(m.cum)}</p><h4>${e(plan.persoane[o].nume)}${m.el.nume !== m.ea.nume ? `: ${e(m[o].nume.toLowerCase())}` : ''}</h4>${randuri(m[o].portie, m[o].fel)}</details></details>`).join('')}
    ${eForta(d) && plan.antren && !zi ? `<button class="card spre" data-mergi="antrenament"><i class="ico cald">${svg('forta')}</i><span><b>Antrenament, ziua ${ziuaAB(d)}</b><small>${facuteG(d, k)} din ${listaEx(d).length} exerciții făcute</small></span></button>` : ''}
    <h2>${zi > 0 ? 'De făcut' : 'De bifat'}${zi > 0 ? '' : `<small>${nr} din ${on.length}</small>`}</h2>
    <div class="card lista">${p.bife.map((t, i) => { const x = t === '{miscare}' ? `<b>Mișcarea zilei:</b> ${e(miscarea(eu, d))}${eForta(d) ? `, ziua ${ziuaAB(d)}` : ''}` : e(t); return zi > 0 ? `<p class="linie">${x}</p>` : bifa(`b|${k}|${i}`, on[i], x) }).join('')}</div>
    ${maine.carne.length ? `<h2>Pentru ${zi ? 'ziua următoare' : 'mâine'}</h2><div class="card sfat"><i class="ico rece">${svg('frig')}</i><div><h3>${tarziu ? 'Mută acum' : e(plan.frig || 'Diseară, mută')} în frigider</h3>${randuri(maine.carne)}</div></div>` : ''}
    <h2>De ținut minte</h2><div class="card lista">${p.note.map(x => `<p class="linie">${cuLegaturi(x)}</p>`).join('')}</div>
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
  return cap('Cumpărături', '<p id="zilele"></p>', '', '<div class="bar"><i id="bar"></i></div><p id="numar"></p>') + `<main class="lat">
  ${segment('Săptămâna', ['Săptămâna asta', 'Săptămâna viitoare'].map((t, i) => [`data-sapt="${i}"`, t, sapt === i]))}
  <form id="adauga" class="card adaug">${svg('plus')}<input id="nou" maxlength="80" placeholder="Adaugă ceva pe listă" aria-label="Adaugă ceva pe listă" autocomplete="off" enterkeyhint="done"><button>Adaugă</button></form>
  <div id="lista"></div></main>`;
}
function listaCump() {
  const l = plus(luni(azi0()), sapt * 7), k = cheieZi(l), c = plan.cumparaturi[meniuNr(l)], tot = lucruri(l), ad = adaugate();
  const luate = tot.filter(x => dep.ia('comun', x)).length + ad.filter(([, x]) => x.v.ok).length;
  const cate = tot.length + ad.length;
  $('#zilele').textContent = `${scurt(l)} – ${scurt(plus(l, 6))}`; $('#numar').textContent = `${luate} din ${cate} luate`; $('#bar').style.width = `${100 * luate / cate}%`;
  $('#lista').innerHTML = (ad.length ? `<h2>Adăugate de voi</h2><div class="card lista">${ad.map(([id, x]) => `<div class="cusr">${bifa(id, x.v.ok, e(x.v.n), '', 'cump')}<button class="sterg" data-scoate="${e(id)}" aria-label="Scoate ${e(x.v.n)}">Scoate</button></div>`).join('')}</div>` : '')
    + c.map((s, i) => `<h2>${e(s.titlu)}</h2>${s.cand ? `<p class="slab">${e(mare(s.cand))}</p>` : ''}${s.grupe.map(g => (g.titlu ? `<h3 class="gr">${e(g.titlu)}</h3>` : '') + `<div class="card lista">${g.lucruri.map(([n, q]) => cuButonInfo(n, bifa(`c|${k}|${i}|${n}`, dep.ia('comun', `c|${k}|${i}|${n}`), e(n), q, 'cump'))).join('')}</div>`).join('')}`).join('')
    + `<h2>În cămară</h2><p class="slab">Se cumpără o singură dată</p><div class="card lista">${plan.camara.map(n => cuButonInfo(n, bifa(`p|${n}`, dep.ia('comun', `p|${n}`), e(n), '', 'cump'))).join('')}</div>
    <details class="card cum sch" data-d="schimb"><summary>Ce puneți dacă lipsește ceva</summary><dl>${plan.schimburi.map(([a, b]) => `<dt>${e(a)}</dt><dd>${e(b)}</dd>`).join('')}</dl></details>`;
}

// --- ghidul: ce este fiecare lucru, pentru cine e bun, de ce și de unde știm
const norm = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
let cuv = null; // [cuvânt, lucru], cele lungi întâi
function cuvinte() { return cuv ||= (ghid?.lucruri || []).flatMap(x => x.a.map(a => [a, x])).sort((a, b) => b[0].length - a[0].length).map(([a, x]) => [new RegExp(`(?<!\\p{L})${a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'iu'), x]) }
const gaseste = (t, doar) => cuvinte().find(([r, x]) => (!doar || x.i) && r.test(t))?.[1];
const cuInfo = n => { const x = gaseste(n); return x ? `<button class="cuv" data-f="${x.id}">${e(n)}${x.i ? svg('info') : ''}</button>` : e(n) };
const cuButonInfo = (n, rand) => { const x = gaseste(n, true); return x ? `<div class="cusr">${rand}<button class="inf" data-f="${x.id}" aria-label="Ce este: ${e(n)}">${svg('info')}</button></div>` : rand };
function cuLegaturi(t) { // primul cuvânt explicat din text devine buton
  for (const [r, x] of cuvinte()) { if (!x.i) continue; const m = t.match(r); if (m) return `${e(t.slice(0, m.index))}<button class="cuv in" data-f="${x.id}">${e(m[0])}</button>${e(t.slice(m.index + m[0].length))}` } return e(t);
}
const CINE = [['el', 'El'], ['ea', 'Ea'], ['om', 'Om sănătos']], VERD = { b: 'Bun', m: 'Cu măsură', n: 'Nu' };
const semnV = v => `<i class="vd ${v}">${svg('v_' + v)}</i>`, siguranta = n => `<span class="sig" role="img" aria-label="${['', 'dovezi puține', 'ajută probabil', 'dovedit'][n]}">${[1, 2, 3].map(i => `<i class="${i <= n ? 'a' : ''}"></i>`).join('')}</span>`;
let gP = null, gM = 'bun', gV = 'b', gQ = '';
function ecranGhid() {
  gP ||= eu;
  return cap('Ghid', '<p>Ce este, pentru cine e bun și de ce</p>') + `<main class="lat">
  <label class="card adaug cauta">${svg('cauta')}<input id="cauta" type="search" value="${e(gQ)}" placeholder="Caută: psyllium, oțet, magneziu" aria-label="Caută în ghid" autocomplete="off" enterkeyhint="search"></label>
  ${segment('Pentru cine', CINE.map(([k, n]) => [`data-gp="${k}"`, n, gP === k]))}
  ${segment('Ce vrei să vezi', [['bun', 'Bun sau nu'], ['sfat', 'Sfaturi'], ['carti', 'Cărți'], ['cuv', 'Cuvinte']].map(([k, n]) => [`data-gm="${k}"`, n, gM === k])).replace('class="seg"', 'class="seg al2"')}
  <div id="rez"></div></main>`;
}
const randL = x => { const v = x[gP]; return `<button class="rl" data-f="${x.id}">${v ? semnV(v.v) : `<i class="vd c">${svg('info')}</i>`}<span><b>${e(x.n)}</b><small>${e(v ? v.t : x.ce)}</small></span></button>` };
const randS = ([a, b, d, s]) => `<div class="linie sft"><b>${e(a)}</b>${b ? `<p>${e(mare(b))}</p>` : ''}<small>${siguranta(d)}${e(s)}</small></div>`;
const randC = c => `<button class="rl" data-carte="${ghid.carti.indexOf(c)}"><i class="nt ${c.nota[gP] === null ? '' : c.nota[gP] >= 7 ? 'b' : c.nota[gP] >= 4 ? 'm' : 'n'}">${c.nota[gP] ?? '–'}</i><span><b>${e(c.n)}</b><small>${e(mare(c.a))}</small></span></button>`;
const LEGENDA = `<p class="slab legd">${siguranta(3)} dovedit ${siguranta(2)} ajută probabil ${siguranta(1)} dovezi puține</p>`;
const pe = (l, f) => l.reduce((m, x) => m.set(f(x), [...(m.get(f(x)) || []), x]), new Map());
const lista = l => `<div class="card lista">${l.join('')}</div>`;
function rez() {
  const R = $('#rez'); if (!ghid) { R.innerHTML = '<div class="card gol0"><h3>Ghidul se aduce acum</h3><p>Ai nevoie de internet prima dată.</p></div>'; return }
  const q = norm(gQ.trim());
  if (q.length > 1) {
    const rang = x => { const n = [x.n, ...x.a].map(norm); return n.some(y => y.startsWith(q)) ? 0 : n.some(y => y.includes(q)) ? 1 : norm(x.ce).includes(q) ? 2 : 9 };
    const L = ghid.lucruri.map(x => [rang(x), x]).filter(x => x[0] < 9).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    const S = ghid.sfaturi[gP].l.flatMap(x => x.r).filter(r => norm(r.join(' ')).includes(q)), C = ghid.carti.filter(c => norm([c.n, c.a, c.bun[gP], c.nu[gP]].join(' ')).includes(q));
    R.innerHTML = (L.length ? `<h2>Explicații</h2>${lista(L.map(randL))}` : '') + (S.length ? `<h2>Sfaturi</h2>${lista(S.map(randS))}` : '') + (C.length ? `<h2>Cărți</h2>${lista(C.map(randC))}` : '')
      || '<div class="card gol0"><h3>Nu e încă în ghid</h3><p>Notați cuvântul și îl adăugăm.</p></div>'; return;
  }
  if (gM === 'bun') {
    const l = ghid.lucruri.filter(x => x[gP]), n = v => l.filter(x => x[gP].v === v).length;
    R.innerHTML = `<div class="dale" role="group" aria-label="Arată">${['b', 'm', 'n'].map(v => `<button class="${v}" data-gv="${v}" aria-pressed="${gV === v}"><b>${n(v)}</b>${VERD[v]}</button>`).join('')}</div>`
      + [...pe(l.filter(x => x[gP].v === gV), x => x.c)].map(([c, x]) => `<h3 class="gr">${e(c)}</h3>${lista(x.map(randL))}`).join('');
  } else if (gM === 'sfat') {
    const s = ghid.sfaturi[gP];
    R.innerHTML = (s.grija ? `<p class="card atentie">${e(s.grija)}</p>` : '') + LEGENDA + s.l.map(x => `<h2>${e(x.t)}</h2>${lista(x.r.map(randS))}`).join('');
  } else if (gM === 'carti') {
    R.innerHTML = `<p class="slab legd">Nota de la 0 la 10 arată cât vă folosește. Atinge o carte și vezi ce e bun și ce nu.</p>` + [...pe(ghid.carti, c => c.g)].map(([g, c]) => `<h2>${e(g)}</h2>${lista([...c].sort((a, b) => (b.nota[gP] ?? -1) - (a.nota[gP] ?? -1)).map(randC))}`).join('');
  } else R.innerHTML = `<p class="slab legd">Cuvinte din cărți, din analize și de pe etichete.</p>` + lista([...ghid.lucruri].filter(x => !CINE.some(([k]) => x[k]) || x.i).sort((a, b) => a.n.localeCompare(b.n, 'ro')).map(randL));
}
const ordC = () => { const p = gP || eu; return [...CINE].sort((a, b) => (b[0] === p) - (a[0] === p)) }; // întâi cel ales
function deschideFisa(h) {
  let d = $('#fisa'); if (!d) { d = document.createElement('dialog'); d.id = 'fisa'; document.body.append(d); d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('.gata')) d.close() }) }
  d.innerHTML = `<div class="fs">${h}</div>`; d.showModal(); d.scrollTop = 0;
}
function fisa(id) {
  const x = ghid?.lucruri.find(x => x.id === id); if (!x) return; if (pagina !== 'ghid') gP = eu;
  deschideFisa(`<div class="fsc"><div><small>${e(x.c)}</small><h2>${e(x.n)}</h2></div><button class="gata">Gata</button></div>${x.ce.split('\n').map(p => `<p class="ce">${e(p.trim())}</p>`).join('')}
    ${CINE.some(([k]) => x[k]) ? `<div class="card lista">${ordC().filter(([k]) => x[k]).map(([k, n]) => `<div class="rl">${semnV(x[k].v)}<span><b>${n}: ${VERD[x[k].v].toLowerCase()}</b><small>${e(x[k].t)}</small></span></div>`).join('')}</div>` : ''}
    <p class="slab su">${siguranta(x.d)}${['', 'Dovezi puține', 'Ajută probabil', 'Dovedit'][x.d]}. Sursa: ${e(x.s)}.${x.u ? ` <a href="${e(x.u)}" target="_blank" rel="noopener noreferrer">Vezi sursa</a>` : ''}</p>`);
}
function fisaCarte(i) {
  const c = ghid.carti[i];
  deschideFisa(`<div class="fsc"><div><small>${e(mare(c.a))}</small><h2>${e(c.n)}</h2></div><button class="gata">Gata</button></div>
    ${ordC().filter(([k]) => c.bun[k] || c.nu[k]).map(([k, n]) => `<h3 class="gr">${n}${c.nota[k] === null ? '' : `, nota ${c.nota[k]}`}</h3><div class="card lista">${[['b', c.bun[k]], ['n', c.nu[k]]].filter(x => x[1]).map(([v, t]) => `<div class="rl">${semnV(v)}<span>${e(t)}</span></div>`).join('')}</div>`).join('')}`);
}

// --- ecranul Talia
const masuri = () => Object.entries(dep.doc(eu).d).filter(([k, x]) => k.startsWith('t|') && typeof x.v === 'number').map(([k, x]) => [k.slice(2), x.v]).sort((a, b) => a[0] < b[0] ? -1 : 1);
function talia() {
  return cap('Talia', '<p>Duminică la trezire, la nivelul buricului</p>') + `<main class="lat"><div id="cifre"></div>
  <form id="masoara"><div class="card lista"><label class="linie camp">Centimetri<input id="cm" inputmode="decimal" autocomplete="off" maxlength="6" placeholder="0,0"></label><label class="linie camp">Ziua<input id="cand" type="date" value="${cheieZi(azi0())}" max="${cheieZi(new Date())}"></label></div><p class="gres" id="grescm" role="alert"></p><button class="plin">Salvează</button></form>
  <div id="istoric"></div></main>`;
}
function cifre() {
  const m = masuri(), u = m.at(-1), p = m[0], dif = m.length > 1 ? Math.round((u[1] - p[1]) * 10) / 10 : 0;
  $('#cifre').innerHTML = !m.length ? '<div class="card gol0"><h3>Pune prima măsurătoare</h3><p>De la a doua apare graficul.</p></div>'
    : `<div class="card tal"><p class="cifra">${cifra(u[1])}<small> cm</small></p><p class="slab">${mare(scurt(dinCheie(u[0])))}${m.length > 1 ? `. ${dif < 0 ? `Cu ${cifra(-dif)} cm mai puțin` : dif > 0 ? `Cu ${cifra(dif)} cm mai mult` : 'La fel ca'} ${dif ? 'decât' : ''} la început.` : ''}</p>${m.length > 1 ? '<svg class="graf" id="graf" role="img" aria-label="Graficul taliei"></svg>' : ''}</div>`;
  $('#istoric').innerHTML = m.length ? `<h2>Măsurători</h2><div class="card lista">${[...m].reverse().map(([k, v]) => `<div class="linie ist"><span>${mare(scurt(dinCheie(k)))}</span><b>${cifra(v)} cm</b><button class="sterg" data-sterge="t|${k}" aria-label="Șterge măsurătoarea din ${scurt(dinCheie(k))}">Șterge</button></div>`).join('')}</div>` : '';
  deseneaza(m);
}
function deseneaza(m) {
  const g = $('#graf'); if (!g) return;
  const W = g.clientWidth, H = g.clientHeight, v = m.map(x => x[1]), a = Math.floor(Math.min(...v) - 1), b = Math.ceil(Math.max(...v) + 1), z0 = dinCheie(m[0][0]), zile = Math.max(1, intre(z0, dinCheie(m.at(-1)[0])));
  const x = k => 38 + (W - 54) * intre(z0, dinCheie(k)) / zile, y = c => 12 + (H - 44) * (b - c) / (b - a), pas = Math.max(1, Math.ceil((b - a) / 4));
  let s = ''; for (let c = a; c <= b; c += pas) s += `<line class="l" x1="38" x2="${W}" y1="${y(c)}" y2="${y(c)}"/><text x="0" y="${y(c) + 4}">${c}</text>`;
  const cale = m.map(([k, c]) => `${x(k).toFixed(1)} ${y(c).toFixed(1)}`).join('L'), jos = y(a);
  s += `<defs><linearGradient id="umbra" x2="0" y2="1"><stop class="u1"/><stop class="u2" offset="1"/></linearGradient></defs><path fill="url(#umbra)" d="M${cale}L${x(m.at(-1)[0]).toFixed(1)} ${jos}L38 ${jos}Z"/>`;
  s += `<path class="t" d="M${m.map(([k, c]) => `${x(k).toFixed(1)} ${y(c).toFixed(1)}`).join('L')}"/>${m.map(([k, c]) => `<circle cx="${x(k).toFixed(1)}" cy="${y(c).toFixed(1)}" r="5"/>`).join('')}`;
  s += `<text x="38" y="${H - 6}">${scurt(z0)}</text><text x="${W}" y="${H - 6}" text-anchor="end">${scurt(dinCheie(m.at(-1)[0]))}</text>`;
  g.innerHTML = s;
}

// --- Setări
let aratQr = false;
const legatura = () => `${local ? location.origin + '/' : location.origin + location.pathname}#k=${dep.cheie}`;
function setari() {
  const s = start();
  return cap('Setări', '', '<button class="glas azi" data-mergi="azi">Gata</button>') + `<main class="lat">
  <div class="marca"><img src="icoane/np-192.png" alt="" width="62" height="62"><div><b>NutriPulse</b><small>Versiunea ${VERSIUNE}</small></div></div>
  <h2>Al cui e telefonul</h2>${segment('Al cui e telefonul', ['el', 'ea'].map(p => [`data-eu="${p}"`, e(plan.persoane[p].nume), eu === p]))}
  <h2>Prima săptămână de meniu</h2><div class="card lista"><p class="linie">Începe luni, ${scurt(s)} ${s.getFullYear()}</p><button class="linie leg" data-start="7">Mută cu o săptămână mai târziu</button><button class="linie leg" data-start="-7">Mută cu o săptămână mai devreme</button></div><p class="slab sub">Se schimbă pe ambele telefoane.</p>
  ${plan.antren ? `<h2>Prima săptămână de sală</h2><div class="card lista"><p class="linie">Începe luni, ${scurt(startA())} ${startA().getFullYear()}</p><button class="linie leg" data-starta="7">Mută cu o săptămână mai târziu</button><button class="linie leg" data-starta="-7">Mută cu o săptămână mai devreme</button></div>` : ''}
  <h2>Pe alt telefon</h2><div class="card lista">${aratQr ? `<div class="qr">${qrSvg(legatura())}</div><button class="linie leg" data-qr="0">Ascunde codul</button>` : '<button class="linie leg" data-qr="1">Arată codul</button>'}</div><p class="slab sub">Îndreaptă camera celuilalt telefon spre cod. Codul conține cheia, deci nu îl arăta altcuiva și nu îi face poză.</p>
  <h2>Telefonul acesta</h2><div class="card lista"><p class="linie" id="ultima"></p><button class="linie leg rosu" data-iesi="1">Scoate cheia din telefonul acesta</button></div></main>`;
}

// --- desenat
const PAG = { azi, cumparaturi, talia, antrenament, ghid: ecranGhid, setari };
function deschise(f) { // păstrează ce era desfăcut
  const toate = [...document.querySelectorAll('details')], erau = new Set(toate.map(x => x.dataset.d)), d = new Set(toate.filter(x => x.open).map(x => x.dataset.d)); f();
  document.querySelectorAll('details').forEach(x => { if (d.has(x.dataset.d)) x.open = true; else if (erau.has(x.dataset.d)) x.open = false });
}
function parti() { if (pagina === 'cumparaturi') listaCump(); if (pagina === 'talia') cifre(); if (pagina === 'ghid') rez(); if (pagina === 'setari') $('#ultima').textContent = textUltima() }
function deseneazaTot(sus) {
  ziuaVazuta = cheieZi(azi0());
  deschise(() => {
    ecran.innerHTML = PAG[pagina]() + `<div class="stare" role="status"></div><nav class="jos" aria-label="Ecrane"><div>${[['azi', 'azi', 'Azi'], ['cumparaturi', 'cos', 'Cumpărături'], ['talia', 'talie', 'Talia'], ...(plan.antren ? [['antrenament', 'forta', 'Antrenament']] : []), ['ghid', 'carte', 'Ghid']].map(([p, s, t]) => `<button data-mergi="${p}" ${pagina === p ? 'aria-current="page"' : ''}>${svg(s)}${t}</button>`).join('')}</div></nav>`;
    parti();
  });
  const b = $('.sapt'); if (b) b.scrollLeft = $('.sapt [aria-current]')?.closest('.pag').offsetLeft - b.offsetLeft;
  arataStare(); if (sus) { scrollTo(0, 0); $('main').classList.add('vine') } derulat();
}
const derulat = () => document.body.classList.toggle('derulat', scrollY > 44);
addEventListener('scroll', derulat, { passive: true });
function improspateaza() { // fără să strice ce scrii
  if (document.activeElement?.matches('.kg input')) return; // nu stricăm ce se scrie
  if (pagina === 'azi' || pagina === 'antrenament') deseneazaTot(); else if (pagina !== 'setari') deschise(parti); else parti();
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
      if (Date.now() - ghidCand > 6e5) { if (await dep.aduGhid()) { ghid = dep.ghid(); cuv = null; nou = true } ghidCand = Date.now() }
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
setInterval(() => { if (document.hidden || !plan || !eu) return; if (pagina === 'azi' || pagina === 'antrenament') ziNoua(); sinc() }, 45000);

// --- atingeri
ecran.addEventListener('click', ev => {
  const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.b) {
    const doc = d.b.startsWith('b|') ? eu : 'comun', v = b.getAttribute('aria-pressed') !== 'true';
    pune(doc, d.b, d.b.startsWith('x|') ? { ...dep.ia(doc, d.b), ok: v } : v ? 1 : 0);
    const loc = b.dataset.b; const vechi = $('.scor .p')?.getAttribute('stroke-dashoffset'); improspateaza(); const el = document.querySelector(`[data-b="${CSS.escape(loc)}"]`); el?.focus({ preventScroll: true });
    if (v) { el?.classList.add('pop'); navigator.vibrate?.(8) }
    const arc = $('.scor .p'); if (arc) arc.animate([{ strokeDashoffset: vechi ?? arc.getAttribute('stroke-dasharray') }, {}], { duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 450, easing: 'cubic-bezier(.2,.8,.2,1)' });
  } else if (d.g) {
    const v = b.getAttribute('aria-pressed') !== 'true'; puneG(d.g, { ok: v }); improspateaza();
    const el = document.querySelector(`[data-g="${CSS.escape(d.g)}"]`); el?.focus({ preventScroll: true }); if (v) { el?.classList.add('pop'); navigator.vibrate?.(8) }
  } else if (d.kg) {
    const c = b.closest('.kg').dataset, are = dep.ia(eu, c.k)?.kg, kg = Math.max(0, Math.round((are ? are + d.kg * c.p : Number(c.de)) * 10) / 10);
    puneG(c.k, { kg }); improspateaza(); document.querySelector(`.kg[data-k="${CSS.escape(c.k)}"] [data-kg="${d.kg}"]`)?.focus({ preventScroll: true });
  } else if (d.f) fisa(d.f);
  else if (d.carte) fisaCarte(d.carte);
  else if (d.gp || d.gm) { gP = d.gp || gP; gM = d.gm || gM; if (d.gm) gQ = ''; deseneazaTot() }
  else if (d.gv) { gV = d.gv; parti() }
  else if (d.z) { pune(eu, `z|${cheieZi(azi0())}`, d.z); deseneazaTot(true) }
  else if (d.unde) { mem.setItem('acasa:unde', d.unde); improspateaza() }
  else if (d.starta) { pune('comun', 'starta', cheieZi(plus(startA(), Number(d.starta)))); deseneazaTot() }
  else if (d.mergi) { pagina = d.mergi; aratQr = false; deseneazaTot(true) }
  else if (d.zi) { zi = Number(d.zi); deseneazaTot(true) }
  else if (d.sapt) { sapt = Number(d.sapt); deseneazaTot() }
  else if (d.scoate) { pune('comun', d.scoate, null); parti() }
  else if (d.sterge) { pune(eu, d.sterge, null); parti() }
  else if (d.eu) { eu = d.eu; mem.setItem('acasa:eu', eu); deseneazaTot(); sinc() }
  else if (d.start) { pune('comun', 'start', cheieZi(plus(start(), Number(d.start)))); deseneazaTot() }
  else if (d.qr) { aratQr = d.qr === '1'; deseneazaTot(); if (aratQr) $('.qr').scrollIntoView({ block: 'center' }) }
  else if (d.iesi) { if (b.dataset.sigur) { for (const k of ['cheie', 'eu', 'plan', 'ghid', 'unde', 'ultima', 'doc:el', 'doc:ea', 'doc:comun']) mem.removeItem('acasa:' + k); location.replace(location.pathname) } else { b.dataset.sigur = 1; b.textContent = dep.deTrimis() ? 'Ai bife netrimise, se pierd. Atinge iar ca să o scoți' : 'Sigur? Atinge încă o dată' } }
});
ecran.addEventListener('input', ev => { if (ev.target.id === 'cauta') { gQ = ev.target.value; rez() } });
ecran.addEventListener('change', ev => {
  if (!ev.target.matches('.kg input')) return;
  const v = Math.round(parseFloat(ev.target.value.replace(',', '.')) * 10) / 10; ev.target.blur();
  if (v >= 0 && v <= 400) puneG(ev.target.closest('.kg').dataset.k, { kg: v }); improspateaza();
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
  ecran.innerHTML = `<div class="intra"><div class="lat"><img src="icoane/np-192.png" alt="" width="84" height="84"><h1>NutriPulse</h1><p>Pagina e goală până pui cheia. Cheia rămâne doar în telefonul acesta.</p>
  <form id="cheia"><input class="camp" id="k" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Cheia" aria-label="Cheia"><button class="plin">Deschide</button></form>
  <button class="gol" id="lipeste">Lipește cheia</button><p class="gres" role="alert">${e(mesaj)}</p></div></div>`;
  $('#lipeste').onclick = async () => { try { incearca(await navigator.clipboard.readText()) } catch { $('.gres').textContent = 'Ține apăsat în căsuță și alege Lipește.' } };
}
function peIphone(k) { // aplicația de pe ecranul iPhone-ului nu vede ce s-a salvat în Safari
  ecran.innerHTML = `<div class="intra"><div class="lat"><h1>Trei pași pe iPhone</h1><ol><li><b>Copiază cheia</b> cu butonul de jos.</li><li>Atinge butonul de distribuire din Safari, pătratul cu săgeată în sus. Dacă nu îl vezi, e în meniul cu trei puncte. Alege <b>Adaugă pe ecranul principal</b>.</li><li>Deschide <b>NutriPulse</b> de pe ecranul iPhone-ului și atinge <b>Lipește cheia</b>.</li></ol>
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
function porneste(d) { dep = d; plan = d.plan(); ghid = d.ghid(); if (!plan) return intrare(); if (!eu) return alege(); deseneazaTot(true); sinc() }

{
  const h = location.hash.match(/^#k=([A-Za-z0-9_]+)$/), k = mem.getItem('acasa:cheie');
  if (h) history.replaceState(null, '', location.pathname);
  if (h && ios && !instalat) peIphone(h[1]);
  else if (h) incearca(h[1]);
  else if (k) porneste(new Depozit({ api: API, owner: PROPRIETAR, repo: LOC, cheie: k, mem }));
  else intrare();
  if ('serviceWorker' in navigator) { // versiune nouă: o căutăm la fiecare deschidere și o pornim singuri
    const sw = navigator.serviceWorker; let avea = !!sw.controller, asteapta = false, cand = Date.now();
    const scrie = () => document.activeElement?.matches('input') || !$('.jos'); // nu întrerupem scrisul sau punerea cheii
    const porni = () => { if (asteapta && !scrie()) { asteapta = false; location.reload() } };
    sw.addEventListener('controllerchange', () => { if (avea) { asteapta = true; porni() } avea = true });
    sw.register('sw.js', { updateViaCache: 'none' }).then(r => {
      const cauta = () => { if (!document.hidden && Date.now() - cand > 5000) { cand = Date.now(); r.update().catch(() => {}) } porni() };
      document.addEventListener('visibilitychange', cauta); addEventListener('pageshow', cauta); setInterval(() => { if (Date.now() - cand > 6e5) cauta(); else porni() }, 5000);
    }).catch(() => {});
  }
}
