// Păstrarea datelor: întâi în telefon, apoi în locul privat. Fiecare bifă are ora ei; câștigă cea mai nouă.
export const b64 = s => {
  const u = new TextEncoder().encode(s); let r = '';
  for (let i = 0; i < u.length; i += 0x8000) r += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(r);
};
export const deb64 = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\s/g, '')), c => c.charCodeAt(0)));

export function uneste(a, b) {
  const r = { ...a };
  for (const k of Object.keys(b || {})) {
    const x = r[k], y = b[k];
    if (!y || typeof y.t !== 'number') continue;
    if (!x || y.t > x.t || (y.t === x.t && JSON.stringify(y.v) > JSON.stringify(x.v))) r[k] = y;
  }
  return r;
}

// listele de cumpărături mai vechi de 60 de zile și lucrurile scoase demult nu mai trebuie
export function curata(d, acum) {
  const prag = acum - 60 * 864e5, r = {};
  for (const [k, x] of Object.entries(d)) {
    if (k.startsWith('c|') && Date.parse(k.slice(2, 12)) < prag) continue;
    if (k.startsWith('x|') && !x.v && x.t < prag) continue;
    r[k] = x;
  }
  return r;
}

export class EroareCheie extends Error {}
export class EroareLoc extends Error {}
const stai = ms => new Promise(r => setTimeout(r, ms));

export class Depozit {
  constructor({ api, owner, repo, cheie, mem, aduce, acum = Date.now, pauza = 400 }) {
    Object.assign(this, { api, owner, repo, cheie, mem, acum, pauza });
    this.aduce = aduce || ((...a) => fetch(...a));
    this.docs = {};
  }
  #citMem(n) { try { return JSON.parse(this.mem.getItem('acasa:' + n)) } catch { return null } }
  #scrMem(n, v) { try { this.mem.setItem('acasa:' + n, JSON.stringify(v)) } catch { /* memorie plină: rămâne în pagină */ } }

  plan() { return this.#citMem('plan')?.d || null }
  doc(n) { return this.docs[n] ||= this.#citMem('doc:' + n) || { d: {}, murdar: 0 } }
  ia(n, k) { return this.doc(n).d[k]?.v }
  pune(n, k, v) {
    const x = this.doc(n);
    x.d[k] = { v, t: Math.max(this.acum(), (x.d[k]?.t || 0) + 1) };
    x.murdar++;
    this.#salveaza(n);
  }
  #salveaza(n) {
    const x = this.doc(n), alt = this.#citMem('doc:' + n);
    if (alt) x.d = uneste(x.d, alt.d); // aceeași pagină deschisă de două ori
    this.#scrMem('doc:' + n, x);
  }
  deTrimis() { return ['el', 'ea', 'comun'].some(n => this.doc(n).murdar > 0) }

  async #cere(cale, opt = {}) {
    const r = await this.aduce(`${this.api}/repos/${this.owner}/${this.repo}/contents/${cale}`, {
      ...opt, cache: 'no-store',
      headers: { Authorization: `Bearer ${this.cheie}`, Accept: 'application/vnd.github+json', ...opt.headers },
    });
    if (r.status === 401) throw new EroareCheie();
    if (r.status === 403 && r.headers.get('x-ratelimit-remaining') !== '0') throw new EroareLoc();
    return r;
  }
  async #citeste(cale, etag) {
    const r = await this.#cere(cale, etag ? { headers: { 'If-None-Match': etag } } : {});
    if (r.status === 304 || r.status === 404) return { stare: r.status };
    if (!r.ok) throw new Error('raspuns ' + r.status);
    const j = await r.json();
    return { stare: 200, sha: j.sha, d: JSON.parse(deb64(j.content)), etag: r.headers.get('etag') };
  }

  async aduPlan() {
    const v = this.#citMem('plan');
    const r = await this.#citeste('plan.json', v?.etag);
    if (r.stare === 404) throw new EroareLoc();
    if (r.stare === 304) return false;
    this.#scrMem('plan', { d: r.d, etag: r.etag });
    return true;
  }

  // ghidul: se schimbă rar, deci se cere rar
  ghid() { return this.#citMem('ghid')?.d || null }
  async aduGhid() {
    const r = await this.#citeste('ghid.json', this.#citMem('ghid')?.etag);
    if (r.stare !== 200) return false;
    this.#scrMem('ghid', { d: r.d, etag: r.etag });
    return true;
  }

  // întoarce true dacă a venit ceva nou de pe celălalt telefon
  async sincDoc(n) {
    const x = this.doc(n), cale = `stare/${n}.json`; let nou = false;
    for (let i = 0; i < 6; i++) {
      const r = await this.#citeste(cale, x.etag);
      if (r.stare === 200) {
        const inainte = JSON.stringify(x.d);
        x.d = curata(uneste(x.d, r.d), this.acum()); x.sha = r.sha; x.etag = r.etag;
        nou ||= JSON.stringify(x.d) !== inainte;
      } else if (r.stare === 404) { x.sha = undefined; x.etag = undefined }
      this.#salveaza(n);
      if (!x.murdar) return nou;
      const m = x.murdar, corp = JSON.stringify({ message: 'actualizare', content: b64(JSON.stringify(x.d)), ...(x.sha ? { sha: x.sha } : {}) });
      const p = await this.#cere(cale, { method: 'PUT', body: corp, keepalive: corp.length < 60000, headers: { 'Content-Type': 'application/json' } });
      if (p.ok) {
        x.sha = (await p.json()).content.sha; x.etag = undefined;
        x.murdar = x.murdar === m ? 0 : x.murdar;
        this.#salveaza(n);
        if (!x.murdar) return nou;
        continue;
      }
      if (p.status !== 409 && p.status !== 422) throw new Error('raspuns ' + p.status);
      x.etag = undefined; // celălalt telefon a salvat între timp: citim din nou și unim
      await stai(this.pauza * (i + 1) * (0.5 + Math.random()));
    }
    throw new Error('prea multe incercari');
  }
}
