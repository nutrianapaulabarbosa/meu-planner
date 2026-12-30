// Login, sincronização e uso sem internet do planner.
// Guarda uma cópia no aparelho; o que for escrito sem internet sobe quando ela volta.
(() => {
  const sb = supabase.createClient('https://rxjmojftkcynxjisuiql.supabase.co', 'sb_publishable_NTahDCk1n1QdzbE0vFoWGQ_WKYs5V6q', { auth: { storageKey: 'planner-login' } });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let uid = null, R = {}, Q = {}, since = '', subs = [], busy = false, pt = null, wait = 2000, started = null, urls = {}, asked = {};
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { return false; } };
  const key = (n) => 'planner-' + n + '-' + uid;
  let st;
  const keep = () => { set(key('fila'), Q); clearTimeout(st); st = setTimeout(() => { if (set(key('copia'), { R, since }) === false) try { localStorage.removeItem(key('copia')); } catch (_) {} }, 400); };

  function aviso(t) { let n = document.getElementById('net'); if (!n) { n = document.createElement('div'); n.id = 'net'; n.setAttribute('role', 'status'); document.body.append(n); } n.textContent = t || ''; n.hidden = !t; }
  function emit(cols) { subs.forEach((s) => { if (!cols || cols.has(s.col)) s.fn({ metadata: { fromCache: false }, docs: Object.keys(R).filter((k) => k.startsWith(s.col + '/')).map((k) => ({ id: k.slice(s.col.length + 1), data: () => R[k] })) }); }); }

  function write(k, patch) {
    if (patch === null) { delete R[k]; Q[k] = null; }
    else { R[k] = { ...R[k], ...patch }; Q[k] = { ...Q[k], ...patch }; }
    keep(); clearTimeout(pt); pt = setTimeout(push, 50); emit(new Set([k.split('/')[0]]));
    return Promise.resolve();
  }
  async function push() {
    if (busy || !uid) return; busy = true;
    try {
      for (const k of Object.keys(Q)) {
        const p = Q[k], j = JSON.stringify(p), i = k.indexOf('/');
        const { error } = await sb.rpc('planner_merge', { p_col: k.slice(0, i), p_id: k.slice(i + 1), p_data: p });
        if (error) throw error;
        if (JSON.stringify(Q[k]) === j) delete Q[k];
        keep();
      }
      wait = 2000; aviso(''); if (Object.keys(Q).length) { clearTimeout(pt); pt = setTimeout(push, 50); }
    } catch (e) {
      const { data } = await sb.auth.getSession().catch(() => ({ data: {} }));
      if (navigator.onLine && !data?.session) login('Entre de novo pra continuar salvando.');
      else aviso(navigator.onLine ? 'Guardado neste aparelho. Tentando enviar…' : 'Sem internet. Guardado neste aparelho.');
      wait = Math.min(60000, wait * 2); clearTimeout(pt); pt = setTimeout(push, wait);
    } finally { busy = false; }
  }
  let pulling = null;
  const pull = () => pulling ??= (async () => {
    const from = since ? new Date(new Date(since).getTime() - 15000).toISOString() : ''; const ch = new Set(); let last = since;
    for (let a = 0; ; a += 1000) {
      let q = sb.from('planner_docs').select('col,id,data,deleted,updated_at').order('updated_at').order('col').order('id').range(a, a + 999);
      if (from) q = q.gte('updated_at', from);
      const { data, error } = await q; if (error) throw error;
      for (const r of data) {
        const k = r.col + '/' + r.id; if (r.updated_at > last) last = r.updated_at;
        if (Q[k] === null) continue;
        if (r.deleted && !Q[k]) { if (k in R) { delete R[k]; ch.add(r.col); } continue; }
        const n = { ...r.data, ...Q[k] }; if (JSON.stringify(n) !== JSON.stringify(R[k])) { R[k] = n; ch.add(r.col); }
      }
      if (data.length < 1000) break;
    }
    since = last; keep(); if (ch.size) emit(ch);
  })().finally(() => { pulling = null; });

  function login(msg) {
    if (document.getElementById('entrar')) return;
    const d = document.createElement('div'); d.id = 'entrar';
    d.innerHTML = '<form><h1><span>Meu planner</span></h1><p id="em"></p><label class="fd">E-mail<input type="text" inputmode="email" autocapitalize="none" autocomplete="username" id="e1" required></label><label class="fd">Senha<input type="password" autocomplete="current-password" id="e2" required></label><button class="btn">Entrar</button><p class="mut" style="margin-top:14px">É o mesmo e-mail e senha do GO!.</p></form>';
    document.body.append(d); d.querySelector('#em').textContent = msg || '';
    d.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault(); const b = d.querySelector('button'), m = d.querySelector('#em'); b.disabled = true; m.textContent = 'Entrando…';
      const { data, error } = await sb.auth.signInWithPassword({ email: d.querySelector('#e1').value.trim(), password: d.querySelector('#e2').value }).catch((x) => ({ error: x }));
      if (error) { b.disabled = false; m.textContent = /invalid login/i.test(error.message) ? 'E-mail ou senha não conferem. Tente de novo.' : 'Não consegui entrar agora. Confira a internet e tente de novo.'; return; }
      if (uid && data.user.id !== uid) { location.reload(); return; }
      d.remove(); if (uid) push(); else enter(data.user.id);
    });
  }
  let ready; const start = new Promise((r) => { ready = r; });
  async function enter(id) {
    uid = id; const c = get(key('copia'), null); Q = get(key('fila'), {}) || {}; if (c) { R = c.R || {}; since = c.since || ''; }
    for (const k in Q) if (Q[k]) R[k] = { ...R[k], ...Q[k] }; else delete R[k];
    urls = get(key('fotos'), {});
    const p = pull().then(() => true, () => false);
    // com cópia no aparelho, espera no máximo 3 s pela nuvem; sem cópia, espera a nuvem
    if (c) await Promise.race([p, sleep(3000)]); else while (!(await (pulling ? p : pull().then(() => true, () => false)))) { aviso('Sem conexão. Tentando de novo…'); await sleep(3000); }
    aviso(''); ready(); push(); subirSons();
    setInterval(() => { if (!document.hidden) pull().catch(() => {}); }, 30000);
    const back = () => { if (!document.hidden) { push(); subirSons(); pull().catch(() => {}); } };
    addEventListener('online', back); addEventListener('focus', back); document.addEventListener('visibilitychange', back);
    addEventListener('offline', () => aviso('Sem internet. O que você escrever fica guardado aqui.'));
  }
  const db = {
    doc: (k) => ({ set: (d) => write(k, d), update: (d) => write(k, d), delete: () => write(k, null) }),
    collection: (col) => ({ limit() { return this; }, onSnapshot(fn) { const s = { col, fn }; subs.push(s); setTimeout(() => emit(new Set([col])), 0); return () => { subs = subs.filter((x) => x !== s); }; } })
  };
  const assets = {
    async upload(blob) { const id = uid + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + '.jpg'; const { error } = await sb.storage.from('planner').upload(id, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }); if (error) throw error; await sign([id]); return { id }; }
  };
  async function sign(ids) {
    const { data, error } = await sb.storage.from('planner').createSignedUrls(ids, 604800); if (error) throw error;
    data.forEach((x, i) => { if (x.signedUrl) urls[ids[i]] = { u: x.signedUrl, t: Date.now() }; }); set(key('fotos'), urls);
  }
  // Áudios: ficam primeiro no aparelho e sobem quando houver internet, pra nenhuma gravação se perder.
  let sdb = null, sobe = false; const sons = {};
  const banco = () => sdb ??= new Promise((ok, no) => { const q = indexedDB.open('planner-audios', 1); q.onupgradeneeded = () => q.result.createObjectStore('a', { keyPath: 'id' }); q.onsuccess = () => ok(q.result); q.onerror = () => { sdb = null; no(q.error); }; });
  const loja = async (m, f) => { const d = await banco(); return new Promise((ok, no) => { const t = d.transaction('a', m), q = f(t.objectStore('a')); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(t.error); }); };
  const envia = (x) => sb.storage.from('planner').upload(x.id, new Blob([x.buf], { type: x.type }), { contentType: x.type, cacheControl: '31536000' }).then(({ error }) => { if (error && !/exists|duplicate/i.test(error.message)) throw error; });
  async function subirSons() {
    if (sobe || !uid || !navigator.onLine) return; sobe = true;
    try {
      for (const x of (await loja('readonly', (o) => o.getAll())).filter((x) => x.id.startsWith(uid + '/'))) {
        if (x.del) { const { error } = await sb.storage.from('planner').remove([x.id]); if (error) throw error; await loja('readwrite', (o) => o.delete(x.id)); }
        else if (!x.up) { await envia(x); if (await loja('readonly', (o) => o.get(x.id)).then((y) => y && !y.del)) await loja('readwrite', (o) => o.put({ ...x, up: 1 })); }
      }
    } catch (_) {} finally { sobe = false; }
  }
  let need = new Set(), nt;
  window.PLANNER = {
    async guardaSom(blob) {
      const type = blob.type.split(';')[0] || 'audio/mp4', id = uid + '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7) + (/webm/.test(type) ? '.webm' : /ogg/.test(type) ? '.ogg' : '.m4a'), x = { id, type, buf: await blob.arrayBuffer(), up: 0 };
      try { await loja('readwrite', (o) => o.put(x)); subirSons(); } catch (_) { await envia(x); }
      sons[id] = URL.createObjectURL(blob); return id;
    },
    async som(id) {
      if (sons[id]) return sons[id]; let x = await loja('readonly', (o) => o.get(id)).catch(() => null), b = x && !x.del && new Blob([x.buf], { type: x.type });
      if (!b) { const { data, error } = await sb.storage.from('planner').download(id); if (error) throw error; b = data; const buf = await b.arrayBuffer(); loja('readwrite', (o) => o.put({ id, type: b.type, buf, up: 1 })).catch(() => {}); }
      return sons[id] ??= URL.createObjectURL(b);
    },
    async apagaSom(id) { if (sons[id]) { URL.revokeObjectURL(sons[id]); delete sons[id]; } try { await loja('readwrite', (o) => o.put({ id, del: 1 })); subirSons(); } catch (_) { await sb.storage.from('planner').remove([id]); } },
    foto(id) { const c = urls[id]; if ((!c || Date.now() - c.t > 5 * 864e5) && !asked[id]) { asked[id] = 1; need.add(id); clearTimeout(nt); nt = setTimeout(() => { const l = [...need]; need = new Set(); sign(l).then(() => window.PLANNER.redraw?.(), () => l.forEach((x) => delete asked[x])); }, 30); } return c ? c.u : 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'; },
    async sair() { if (Object.keys(Q).length) { await push(); if (Object.keys(Q).length && !window.PLANNER.forcar) { window.PLANNER.forcar = 1; return 'Ainda há coisas que não subiram. Toque de novo pra sair mesmo assim.'; } } await subirSons(); const falta = await loja('readonly', (o) => o.getAll()).then((l) => l.some((x) => !x.up && !x.del), () => false); if (falta && !window.PLANNER.forcar) { window.PLANNER.forcar = 1; return 'Há uma gravação que ainda não subiu. Toque de novo pra sair mesmo assim.'; } await loja('readwrite', (o) => o.clear()).catch(() => {}); ['copia', 'fila', 'fotos'].forEach((n) => localStorage.removeItem(key(n))); await sb.auth.signOut({ scope: 'local' }); location.reload(); }
  };
  window.claude = { use: async (n) => { if (n !== 'db' && n !== 'assets') return null; await start; return n === 'db' ? db : assets; } };
  sb.auth.getSession().then(({ data }) => { if (data?.session) enter(data.session.user.id); else login(''); }, () => login(''));
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('/sw.js').catch(() => {});
  navigator.storage?.persist?.().catch?.(() => {});
})();
