// Busca capas de livros: loja de livros da Apple (Brasil) e Open Library. Só recebe título e autor.
const n = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
const j = (u) => fetch(u, { signal: AbortSignal.timeout(7000) }).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
module.exports = async (req, res) => {
  const t = String(req.query.t || '').slice(0, 120).trim(), a = String(req.query.a || '').slice(0, 80).trim();
  if (!t) return res.status(400).json([]);
  const e = encodeURIComponent, ap = (q) => j(`https://itunes.apple.com/search?country=br&media=ebook&limit=12&term=${e(q)}`);
  const ol = (x) => j(`https://openlibrary.org/search.json?limit=6&fields=title,cover_i,author_name&${x}`);
  const r = await Promise.all([ap(`${t} ${a}`), ap(t), ol(`q=${e(t + ' ' + a)}`), ol(`title=${e(t)}`)]);
  const out = [], seen = new Set(), T = n(t), A = n(a).split(' ').filter((x) => x.length > 3);
  const add = (u, ti, au) => {
    if (!u || seen.has(u)) return; seen.add(u);
    const N = n(ti), okA = A.length && A.some((x) => n(au).includes(x)), okT = N.includes(T) || (N.length > 4 && T.includes(N));
    const p = (N === T ? 3 : okT ? 2 : 0) + (okA ? 2 : 0) + (u.includes('mzstatic') ? 0.5 : 0);
    if (p >= 2) out.push({ u, t: ti || '', a: au || '', p });
  };
  r.slice(0, 2).forEach((x) => (x.results || []).forEach((b) => add((b.artworkUrl100 || '').replace(/^http:/, 'https:').replace('100x100bb', '400x600bb'), b.trackName, b.artistName)));
  r.slice(2).forEach((x) => (x.docs || []).forEach((b) => b.cover_i && add(`https://covers.openlibrary.org/b/id/${b.cover_i}-M.jpg`, b.title, (b.author_name || []).join(', '))));
  res.setHeader('Cache-Control', 's-maxage=86400');
  res.json(out.sort((x, y) => y.p - x.p).slice(0, 9));
};
