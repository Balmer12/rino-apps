// Rino-Zugang: Mitarbeitende melden sich mit einem persönlichen Code an.
// Der Versand-Zugang (GitHub-Token) liegt verschlüsselt in rino-apps/zugang/<id>.json (öffentlich, AES-GCM).
// Nur wer den Code kennt, kann ihn entschlüsseln. Datei gelöscht = Code ungültig.
(function () {
  const KC = 'rino_wap_cfg_v1', REPO = 'Balmer12/rino-apps';
  const RAW = 'https://raw.githubusercontent.com/' + REPO + '/main/zugang/';
  const ABC = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'; // ohne 0/O, 1/I/L
  const enc = new TextEncoder(), dec = new TextDecoder();
  const b64 = u => btoa(String.fromCharCode(...new Uint8Array(u)));
  const ub = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const norm = c => String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const cfg = () => { try { return JSON.parse(localStorage.getItem(KC)) || {}; } catch (e) { return {}; } };
  const save = c => { try { localStorage.setItem(KC, JSON.stringify(c)); } catch (e) {} };

  function neuerCode() {
    let s = '';
    while (s.length < 10) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) s += ABC[b % 31]; }
    return s.slice(0, 5) + '-' + s.slice(5);
  }
  const zeigen = c => { c = norm(c); return c.slice(0, 5) + '-' + c.slice(5); };
  // Aus dem Code werden langsam (PBKDF2) Dateiname und Schlüssel abgeleitet: Raten lohnt sich nicht.
  const memo = {};
  async function ableiten(code) {
    code = norm(code); if (memo[code]) return memo[code];
    const k = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits']);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode('rino-nettoyage-zugang-v1'), iterations: 300000, hash: 'SHA-256' }, k, 512));
    const id = [...bits.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join('');
    const ak = await crypto.subtle.importKey('raw', bits.slice(32), { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
    return (memo[code] = { id, ak });
  }
  const fid = async code => (await ableiten(code)).id;
  async function seal(code, data) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, (await ableiten(code)).ak, enc.encode(JSON.stringify(data)));
    return { v: 1, iv: b64(iv), ct: b64(ct) };
  }
  async function unseal(code, b) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(b.iv) }, (await ableiten(code)).ak, ub(b.ct));
    return JSON.parse(dec.decode(pt));
  }
  async function holen(code) {
    const r = await fetch(RAW + await fid(code) + '.json?t=' + Date.now(), { cache: 'no-store' });
    if (r.status === 404) return null;
    if (!r.ok) throw new Error('Keine Verbindung');
    return r.json();
  }

  // Tablet: mit Code anmelden. Gibt den Namen zurück.
  async function anmelden(code) {
    if (norm(code).length !== 10) throw new Error('Der Code hat 10 Zeichen, z.B. K7M4Q-2XD9P.');
    const b = await holen(code);
    if (!b) throw new Error('Diesen Code gibt es nicht (mehr). Bitte bei Marc nachfragen.');
    const d = await unseal(code, b);
    const c = cfg();
    c.code = norm(code); c.token = d.token; c.mitarbeiter = d.name || c.mitarbeiter || ''; delete c.gesperrt;
    save(c); return d.name;
  }
  // Bei jedem Start: Zugang auffrischen (neuer Token) oder sperren (Code entfernt).
  async function auffrischen() {
    const c = cfg(); if (!c.code || !navigator.onLine) return c;
    try {
      const b = await holen(c.code);
      if (!b) { delete c.token; c.gesperrt = true; save(c); return c; }
      const d = await unseal(c.code, b);
      if (d.token !== c.token) { c.token = d.token; save(c); }
    } catch (e) {}
    return c;
  }
  function abmelden() { const c = cfg(); delete c.code; delete c.token; delete c.gesperrt; save(c); }

  // --- Verwaltung (nur Marc, mit eigenem Token, der auch rino-apps schreiben darf)
  async function gh(tok, repo, path, opt = {}) {
    const r = await fetch('https://api.github.com/repos/' + repo + '/contents/' + path, Object.assign({ cache: 'no-store' }, opt, {
      headers: { Authorization: 'Bearer ' + tok, Accept: 'application/vnd.github+json' } }));
    return r;
  }
  const u8b64 = s => btoa(String.fromCharCode(...enc.encode(s)));
  async function ablegen(tok, code, data) {
    const p = 'zugang/' + await fid(code) + '.json';
    const ex = await gh(tok, REPO, p); const sha = ex.ok ? (await ex.json()).sha : undefined;
    const r = await gh(tok, REPO, p, { method: 'PUT', body: JSON.stringify({ message: 'Zugang aktualisiert', content: u8b64(JSON.stringify(await seal(code, data))), sha }) });
    if (!r.ok) throw Object.assign(new Error('rino-apps ' + r.status), { status: r.status });
  }
  async function loeschen(tok, code) {
    const p = 'zugang/' + await fid(code) + '.json';
    const ex = await gh(tok, REPO, p); if (!ex.ok) return;
    const r = await gh(tok, REPO, p, { method: 'DELETE', body: JSON.stringify({ message: 'Zugang entfernt', sha: (await ex.json()).sha }) });
    if (!r.ok) throw Object.assign(new Error('rino-apps ' + r.status), { status: r.status });
  }

  window.RinoZugang = { fid, norm, zeigen, neuerCode, anmelden, auffrischen, abmelden, ablegen, loeschen, cfg, save, gh };
})();
