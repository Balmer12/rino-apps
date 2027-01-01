// Rino-Mitteilungen: Web Push auf Handy, Tablet und PC.
// Jedes Gerät legt seine Anmeldung in rino-daten (privat) unter mitteilungen/geraete/ ab; verschickt wird dort per GitHub Action.
(function () {
  const KP = 'rino_push_v1', DATEN = 'Balmer12/rino-daten', ORD = 'mitteilungen/geraete/';
  const BASIS = new URL('../', document.currentScript.src).href;
  const Z = window.RinoZugang;
  const st = () => { try { return JSON.parse(localStorage.getItem(KP)) || {}; } catch (e) { return {}; } };
  const merke = s => { try { localStorage.setItem(KP, JSON.stringify(s)); } catch (e) {} };
  const tok = () => String(Z.cfg().token || '').replace(/[^A-Za-z0-9_]/g, '');
  const api = (p, opt) => Z.gh(tok(), DATEN, p, opt);
  const b64 = s => { let r = ''; new TextEncoder().encode(s).forEach(b => r += String.fromCharCode(b)); return btoa(r); };
  const ub = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').replace(/\s/g, '')), c => c.charCodeAt(0));
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const app = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const android = /Android/.test(navigator.userAgent), samsung = android && /SamsungBrowser/.test(navigator.userAgent);
  let installieren = null; // Chrome auf Android bietet die Installation von sich aus an
  addEventListener('beforeinstallprompt', e => { if (android) { e.preventDefault(); installieren = e; } });
  const CHROME = 'intent://' + BASIS.replace(/^https?:\/\//, '') + '#Intent;scheme=https;package=com.android.chrome;end';
  const MENUE = '<ol><li>Oben rechts die <b>drei Punkte</b> antippen</li><li><b>Zum Startbildschirm hinzufügen</b> oder <b>App installieren</b> antippen</li><li><b>Installieren</b> antippen</li><li>Das neue Symbol <b>Rino</b> öffnen</li></ol>';
  const kann = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

  let pub = null;
  async function schluessel() {
    if (pub) return pub;
    const r = await api('mitteilungen/oeffentlich.json');
    if (!r.ok) throw new Error(r.status === 401 ? 'Dein Zugang ist abgelaufen.' : 'Keine Verbindung, bitte nochmals versuchen.');
    return (pub = JSON.parse(atob((await r.json()).content.replace(/\s/g, ''))).schluessel);
  }
  const reg = async () => { await navigator.serviceWorker.register(BASIS + 'sw.js', { scope: BASIS }); return navigator.serviceWorker.ready; };
  const gleich = (buf, s) => { const a = new Uint8Array(buf || []), b = ub(s); return a.length === b.length && a.every((x, i) => x === b[i]); };

  async function ablegen(sub) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(sub.endpoint)));
    const id = [...h.slice(0, 10)].map(b => b.toString(16).padStart(2, '0')).join('');
    const c = Z.cfg(), ex = await api(ORD + id + '.json');
    if (!ex.ok && ex.status !== 404) throw new Error('GitHub ' + ex.status);
    if (ex.status === 404) {
      const g = { name: c.mitarbeiter || '', geraet: ios ? 'iPhone/iPad' : /Android/.test(navigator.userAgent) ? 'Android' : 'PC', seit: new Date().toISOString(), sub: sub.toJSON() };
      if (c.code) g.zugang = await Z.fid(c.code); // Code entfernt = keine Mitteilungen mehr
      const r = await api(ORD + id + '.json', { method: 'PUT', body: JSON.stringify({ message: 'Mitteilungen: Gerät angemeldet', content: b64(JSON.stringify(g, null, 1)) }) });
      if (!r.ok) throw new Error('GitHub ' + r.status);
    }
    merke({ an: true, id });
  }
  async function anmelden() {
    const k = await schluessel(), r = await reg();
    let s = await r.pushManager.getSubscription();
    if (s && !gleich(s.options.applicationServerKey, k)) { await s.unsubscribe(); s = null; }
    s = s || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ub(k) });
    await ablegen(s);
  }
  async function ein() {
    if (await Notification.requestPermission() !== 'granted') return false;
    await anmelden(); return true;
  }
  async function aus() {
    const s = st(); merke({ aus: true });
    try { const r = await navigator.serviceWorker.getRegistration(BASIS), p = r && await r.pushManager.getSubscription(); if (p) await p.unsubscribe(); } catch (e) {}
    if (s.id && tok()) try { const ex = await api(ORD + s.id + '.json'); if (ex.ok) await api(ORD + s.id + '.json', { method: 'DELETE', body: JSON.stringify({ message: 'Mitteilungen: Gerät abgemeldet', sha: (await ex.json()).sha }) }); } catch (e) {}
  }
  const an = () => !!(kann && st().an && Notification.permission === 'granted');
  // Bei jedem Start prüfen, ob die Anmeldung noch gültig ist (Browser erneuern sie manchmal).
  async function pruefen() {
    const s = st(); if (!an() || !navigator.onLine) return;
    try {
      const ex = await api(ORD + s.id + '.json');
      const r = await reg(), p = await r.pushManager.getSubscription();
      if (ex.status === 404 && p) await p.unsubscribe(); // vom Versand als ungültig entfernt: neu anmelden
      if (ex.status === 404 || (ex.ok && !p)) await anmelden();
    } catch (e) {}
  }

  const css = '.rp{background:#fff;border:2px solid #4e8a27;border-radius:14px;padding:16px;margin:14px 0}.rp>b{display:block;font:700 19px/1.25 Lora,Georgia,serif}.rp p{margin:4px 0 0;font-size:15.5px;color:#5d6b58}.rp ol{margin:8px 0 0;padding-left:22px;font-size:15.5px}.rp .z{display:flex;gap:10px;flex-wrap:wrap;margin-top:12px}.rp button{font:inherit;font-weight:600;border:0;border-radius:12px;min-height:50px;padding:0 18px;background:#4e8a27;color:#fff;cursor:pointer}.rp a.k{display:inline-flex;align-items:center;font-weight:600;border-radius:12px;min-height:50px;padding:0 18px;background:#4e8a27;color:#fff;text-decoration:none}.rp button.s{background:#edf5e6;color:#4e8a27}.rp .e{color:#8a3500;background:#fff1e7;border-radius:10px;padding:8px 12px;margin-top:10px}';
  function box(el, h) {
    if (!document.getElementById('rpcss')) { const s = document.createElement('style'); s.id = 'rpcss'; s.textContent = css; document.head.appendChild(s); }
    el.innerHTML = '<div class="rp">' + h + '</div>';
  }
  const SPERRE = () => '<b>Mitteilungen sind blockiert</b><p>Dieses Gerät erlaubt der Rino-App keine Mitteilungen. So schaltest du sie frei:</p><ol>' + (ios
    ? '<li><b>Einstellungen</b> des iPhones öffnen</li><li><b>Mitteilungen</b> antippen</li><li><b>Rino</b> antippen und <b>Mitteilungen erlauben</b> einschalten</li>'
    : /Android/.test(navigator.userAgent) ? '<li>Symbol <b>Rino</b> lange gedrückt halten</li><li><b>App-Info</b> (i) antippen</li><li><b>Benachrichtigungen</b> einschalten</li>'
    : '<li>Oben links neben der Adresse auf das Symbol klicken</li><li><b>Benachrichtigungen</b> auf <b>Zulassen</b> stellen</li>') + '<li>Die Rino-App neu öffnen</li></ol>';
  // Karte zeigen, solange Mitteilungen auf diesem Gerät noch nicht eingerichtet sind. immer = aus dem Menü geöffnet.
  function karte(el, immer) {
    el.innerHTML = '';
    if (!Z || (!tok() && !(ios && !app))) return; // iPhone: zuerst installieren, dann erst Code eingeben
    const s = st();
    if (an() && !immer && !samsung) { pruefen(); return; }
    if (!immer && (s.aus || s.spaeter === new Date().toDateString())) return;
    if (ios && !app) return box(el, '<b>Mitteilungen aufs iPhone holen</b><p>Dafür muss Rino als App auf dem Handy sein:</p><ol><li>Diese Seite in <b>Safari</b> öffnen</li><li><b>Teilen</b> antippen (Viereck mit Pfeil nach oben)</li><li><b>Zum Home-Bildschirm</b> antippen, dann <b>Hinzufügen</b></li><li>Das neue Symbol <b>Rino</b> öffnen und deinen Code eingeben</li></ol>');
    if (samsung) { // Samsung Internet zeigt bei Mitteilungen immer sein eigenes Logo, Chrome das der installierten App
      box(el, '<b>Rino bitte in Chrome öffnen</b><p>Dann tragen die Mitteilungen das Rino-Logo statt das vom Samsung-Browser.' + (an() ? ' Schalte sie hier zuerst aus, sonst kommen sie doppelt.' : '') + '</p><div class="z">' + (an() ? '<button class="s" data-x="aus">Hier ausschalten</button>' : '') + '<a class="k" href="' + CHROME + '">In Chrome öffnen</a>' + (an() ? '' : '<button class="s" data-x="spaeter">Später</button>') + '</div><p>Öffnet sich Chrome nicht? Dann Chrome selber öffnen und oben <b>' + BASIS.replace(/^https?:\/\//, '') + '</b> eingeben.</p>');
    } else if (android && !app && !an()) {
      box(el, '<b>Rino als App installieren</b><p>Danach öffnest du Rino über das neue Symbol und schaltest dort die Mitteilungen ein.</p><div class="z"><button data-x="inst">Installieren</button><button class="s" data-x="spaeter">Später</button></div><div data-e></div>');
    } else if (!kann) { if (immer || ios) box(el, '<b>Mitteilungen gehen hier nicht</b><p>' + (ios ? 'Bitte das iPhone auf den neusten Stand bringen (mindestens iOS 16.4).' : 'Dieser Browser unterstützt keine Mitteilungen. Nimm bitte Chrome.') + '</p>'); return; }
    else if (Notification.permission === 'denied') return box(el, SPERRE());
    else if (an()) {
      box(el, '<b>Mitteilungen sind an</b><p>Dieses Gerät meldet sich bei neuen To-dos und Erinnerungen.</p><div class="z"><button class="s" data-x="aus">Ausschalten</button><button data-x="zu">Schliessen</button></div>');
    } else {
      box(el, '<b>Mitteilungen einschalten</b><p>Dein Gerät meldet sich, wenn ein To-do erstellt wird und wenn eines fällig ist.</p><div class="z"><button data-x="ein">Einschalten</button><button class="s" data-x="spaeter">Später</button></div><div data-e></div>');
      schluessel().catch(() => {}); // vorab laden, damit das Einschalten sofort reagiert
    }
    el.querySelector('.z').onclick = async e => {
      const b = e.target.closest('button'); if (!b) return; const x = b.dataset.x;
      if (x === 'zu') { el.innerHTML = ''; return; }
      if (x === 'spaeter') { merke({ ...st(), spaeter: new Date().toDateString() }); el.innerHTML = ''; return; }
      if (x === 'inst') {
        if (!installieren) { box(el, '<b>Rino als App installieren</b>' + MENUE); return; }
        installieren.prompt(); const w = await installieren.userChoice; installieren = null;
        if (w.outcome === 'accepted') box(el, '<b>Rino wird installiert ✓</b><p>Öffne jetzt das neue Symbol <b>Rino</b> auf deinem Handy und tippe dort auf <b>Einschalten</b>.</p>');
        return;
      }
      b.disabled = true; b.textContent = 'Moment …';
      if (x === 'aus') { await aus(); if (samsung) return karte(el, true); box(el, '<b>Mitteilungen sind aus</b><p>Im Menü oben rechts kannst du sie wieder einschalten.</p>'); return; }
      try {
        if (await ein()) box(el, '<b>Mitteilungen sind an ✓</b><p>In etwa einer Minute kommt zur Bestätigung die erste Mitteilung.</p>');
        else if (Notification.permission === 'denied') box(el, SPERRE());
        else karte(el, true);
      } catch (err) {
        b.disabled = false; b.textContent = 'Einschalten';
        const m = el.querySelector('[data-e]'); m.className = 'e'; m.textContent = 'Das ging nicht: ' + err.message;
      }
    };
  }
  window.RinoPush = { karte, aus, an };
})();
