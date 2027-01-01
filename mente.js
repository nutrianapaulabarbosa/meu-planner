// Entende frases do dia a dia em português e diz o que lançar no planner. Roda no aparelho, sem internet.
(() => {
  const nc = (c) => { const x = c.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); return x.length === 1 ? x : c; };
  const nz = (s) => Array.from({ length: s.length }, (_, i) => nc(s[i])).join('');
  const pad = (n) => String(n).padStart(2, '0');
  const dt = (s) => { const [a, b, c] = s.split('-'); return new Date(+a, b - 1, +c); };
  const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const add = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
  const real = (y, m, d) => { const x = new Date(y, m - 1, d); return x.getMonth() === m - 1 && x.getDate() === d ? iso(x) : null; };
  const MES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
  const val = (s) => { s = s.replace(/\s/g, ''); return /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? +s.replace(/\./g, '').replace(',', '.') : +s.replace(',', '.'); };
  const STOP = new Set('a o as os um uma uns umas de da do das dos e em no na nos nas que pra pro para por com ao aos eu meu minha meus minhas hoje ja mais se me foi dia la pelo pela'.split(' '));
  const toks = (s) => nz(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOP.has(w));

  // troca pedaços do texto original procurando sem acento
  const sub = (T, re, f) => { const N = nz(T); let o = '', i = 0; for (const m of N.matchAll(re)) { const r = typeof f === 'string' ? f.replace(/\$(\d)/g, (_, k) => m[k] ?? '') : f(m, N); if (r === null) continue; o += T.slice(i, m.index) + r; i = m.index + m[0].length; } return o + T.slice(i); };

  /* ---------- números falados ---------- */
  const NW = { zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90, cem: 100, cento: 100, duzentos: 200, duzentas: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900, mil: 1000 };
  const nwRe = new RegExp('\\b(' + Object.keys(NW).join('|') + ')(?:(?: e | )(' + Object.keys(NW).join('|') + '))*\\b', 'g');
  const UN = /^\s*(reais|real|contos?|pila|centavos|paginas?|pags?|pgs?|folhas?|litros?|l\b|ml|copos?|garraf|taca|horas?|h\b|min|quilos?|kg|km|cm|por ?cento|%|capitulos?|vezes|x\b|parcelas|dias?|semanas|posts?|reels|da (manha|tarde|noite)|e meia)/;
  const PV = /(gastei|paguei|recebi|ganhei|custou|deu|por|foi|guardei|pesei|peso|pesando|dia|pagina|posicao|as|ate|cintura|poupei|entrou|caiu|salmos?|proverbios|joao|mateus|lucas|marcos|genesis|capitulo|estou com|to com|mais|dormi)\s*$/;
  function words(T) {
    return sub(T, nwRe, (m, N) => {
      const w = m[0].split(/( e | )/), g = []; let tot = 0, cur = 0, last = 1e9, cent = null;
      for (let i = 0; i < w.length; i += 2) {
        const v = NW[w[i]];
        if (cent !== null) { if (v < 10 && cent % 10 === 0 && cent >= 20) { cent += v; continue; } return null; }
        if (v === 1000) { tot += (cur || 1) * 1000; cur = 0; last = 1000; continue; }
        const ok = i === 0 || (last === 1000 ? true : last >= 100 ? v < 100 : last >= 20 ? v < 10 && v > 0 : false);
        if (ok) { cur += v; last = v; } else if (v >= 10 && v < 100 && w[i - 1] === ' e ') cent = v; else return null;
      }
      const a = N.slice(0, m.index), b = N.slice(m.index + m[0].length), one = w.length === 1;
      if (one && /^uma?$/.test(w[0]) && !/^ ?(?:reais|real|paginas?|litros?|copos?|garraf|taca|horas?|h\b|kg|quilo|km|capitulos?)/.test(b)) return null;
      if (one && !UN.test(b) && !(PV.test(a) && !/^uma?$/.test(w[0]))) return null;
      if (!one && !UN.test(b) && !PV.test(a) && !/\b(gastei|paguei|recebi|custou)\b/.test(a)) return null;
      return String(tot + cur) + (cent !== null ? ',' + cent : '');
    });
  }
  // erros de digitação só nos verbos e unidades que importam
  const FIX = 'gastei paguei comprei recebi ganhei guardei treinei menstruei caminhei paginas pagina mercado amanha terminei comecei proverbios devocional farmacia skincare musculacao'.split(' ');
  const OKW = new Set('gosto peguei reais comprou recebe ganhe guarde treine terminou comeco comece mercados pagino caminho treinar apaguei compre vaguei comerei pagar'.split(' '));
  const perto = (a, b) => { if (Math.abs(a.length - b.length) > 1 || a === b) return false; let i = 0; while (a[i] === b[i] && i < a.length) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2)); };
  const typo = (T) => sub(T, /[a-z]{5,}/g, (m) => { if (OKW.has(m[0]) || FIX.includes(m[0])) return null; return FIX.find((f) => f[0] === m[0][0] && perto(m[0], f)) || null; });

  function prep(T) {
    T = T.normalize('NFC').replace(/[\u2018\u2019]/g, "'").replace(/[ \t\u00a0]+/g, ' ').trim();
    T = sub(T, /\bhj\b/g, 'hoje'); T = T.replace(/^(?:(?:oi+e?|ol[aá]|mana|amiga|claude|planner|bom dia|boa tarde|boa noite)[ ,!.]+)+(?=\S)/i, ''); T = typo(words(T));
    T = sub(T, /\bacabei de (?!ler\b)([a-z]{2,}?)(azer|ar|er|ir)\b/g, (m) => (m[2] === 'azer' ? 'fiz' : T.slice(m.index + 10, m.index + 10 + m[1].length) + (m[2] === 'ar' ? 'ei' : 'i')).replace(/guei$/i, 'guei').replace(/([^g])gei$/i, '$1guei'));
    const R = [[/\bmeio[- ]dia e meia\b/g, '12h30'], [/\bmeio[- ]dia\b/g, '12h'], [/\bmeia[- ]noite\b/g, '0h'], [/\bmeia hora\b/g, '30 min'], [/\b(?:1 |um )?litro e meio\b/g, '1,5 litro'], [/\bmeio litro\b/g, '0,5 litro'], [/\bmeio quilo\b/g, '0,5 kg'],
      [/\b(\d+) ?(litros|quilos|kg) e meio\b/g, '$1,5 $2'], [/\b(\d+) ?(?:horas?|h) e meia\b/g, '$1h30'], [/\b(\d+) ?(?:horas?|h) e (\d{1,2})(?: ?(?:minutos?|min))?\b/g, (m) => m[1] + 'h' + pad(m[2])], [/\b(\d{1,2}) e meia\b/g, '$1h30'],
      [/\b(\d+(?:\.\d{3})*) ?(?:reais|real) e (\d{1,2})(?: ?centavos)?\b(?! ?(?:reais|pag|min|litro|kg))/g, (m) => m[1] + ',' + pad(m[2]) + ' reais'],
      [/\b(gastei|paguei|recebi|custou|por|deu|foi|guardei) (r\$ ?)?(\d{1,4}) e (\d{2})(?= |$|,|\.)(?! ?(?:pag|min|litro|kg|h\b))/g, '$1 $2$3,$4'],
      [/\b(\d+(?:,\d+)?) mil\b/g, (m) => String(Math.round(val(m[1]) * 1000))], [/\br\$ ?(\d+(?:,\d+)?)k\b/g, (m) => 'R$' + val(m[1]) * 1000]];
    for (const [a, b] of R) T = sub(T, a, b);
    return T;
  }

  /* ---------- pedaço de frase, com recorte ---------- */
  class P {
    constructor(T) { this.T = T; this.N = nz(T); }
    cut(re) { const m = this.N.match(re); if (!m) return null; const a = m.index, b = a + m[0].length, s = ' '.repeat(b - a); this.T = this.T.slice(0, a) + s + this.T.slice(b); this.N = this.N.slice(0, a) + s + this.N.slice(b); return m; }
    get t() { return this.T.replace(/\s+/g, ' ').trim(); }
    copy() { const p = new P(''); p.T = this.T; p.N = this.N; return p; }
  }
  const BORDA = /^(?:[\s,.;:!-]+|(?:de|da|do|das|dos|no|na|nos|nas|em|num|numa|pra|pro|para|com|que|e|o|a|os|as|um|uma|por|foi|ao|lá|hoje|eu|mais|só|mana|amiga)\s+)+/i;
  const FIMB = /(?:[\s,.;:!-]+|\s+(?:de|da|do|das|dos|no|na|nos|nas|em|às|as|ao|a|o|e|por|pra|pro|para|com|lá|até|que|dia|hoje|tb|também|né|mana|amiga))+$/i;
  const limpa = (s, ini = true) => { s = s.replace(/\s+/g, ' ').trim(); if (/^(?:de|da|do|no|na|em|e|o|a|com|por|pra|pro|para|um|uma|que|hoje|as|os|às)$/i.test(s)) return ''; if (ini) s = s.replace(BORDA, ''); return s.replace(FIMB, '').trim(); };
  const limpa0 = (s) => cap(s.replace(/\s+/g, ' ').replace(/^[\s,.;:!-]+|[\s,;:-]+$/g, ''));
  const limpaT = (s) => cap(s.replace(/\s+/g, ' ').trim().replace(/^[\s,.;:!-]+/, '').replace(FIMB, '').trim());

  /* ---------- datas e horas ---------- */
  const DIA = { domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6 }, DR = 'domingo|segunda|terca|quarta|quinta|sexta|sabado';
  function data(p, hj, fut) {
    let m; const r = (d, x) => ({ d, ...x });
    const wd = dt(hj).getDay(), seg = add(hj, -((wd + 6) % 7));
    if (m = p.cut(/\b(?:depois de amanha)\b/)) return r(add(hj, 2), { f: 1 });
    if (m = p.cut(/\bamanha(?: cedo)?\b/)) return r(add(hj, 1), { f: 1 });
    if (m = p.cut(/\b(?:anteontem|antes de ontem)\b/)) return r(add(hj, -2), { pa: 1 });
    if (m = p.cut(/\bontem(?: (?:cedo|a noite|de noite|a tarde|de manha))?\b/)) return r(add(hj, -1), { pa: 1 });
    if (m = p.cut(/\b(?:daqui a|daqui|dentro de|em) (\d+) (dias?|semanas?|mes(?:es)?)\b/)) { if (/^mes/.test(m[2])) { const d = dt(hj); d.setMonth(d.getMonth() + +m[1]); return r(iso(d), { f: 1 }); } return r(add(hj, +m[1] * (/^s/.test(m[2]) ? 7 : 1)), { f: 1 }); }
    if (m = p.cut(/\b(?:ha|faz|tem) (\d+) (dias?|semanas?)\b(?: atras)?|\b(\d+) (dias?|semanas?) atras\b/)) return r(add(hj, -(m[1] || m[3]) * (/^s/.test(m[2] || m[4]) ? 7 : 1)), { pa: 1 });
    if (m = p.cut(new RegExp(`\\b(?:toda|todas as|todo|todos os) (${DR})s?(?:-feiras?| feiras?)?\\b`))) { const k = (DIA[m[1]] - wd + 7) % 7; return r(add(hj, k), { f: 1, rep: 1, wd: m[1] }); }
    if (m = p.cut(/\b(?:no |na |em |ate |ate o |ate dia |pro |pra |para |para o )?(?:dia |o dia )?(\d{1,2})[/](\d{1,2})(?:[/](\d{2,4}))?\b/)) { let y = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : +hj.slice(0, 4), d = real(y, +m[2], +m[1]); if (d) { if (!m[3]) { if (fut && d < hj) d = real(y + 1, +m[2], +m[1]) || d; else if (!fut && d > hj) d = real(y - 1, +m[2], +m[1]) || d; } return r(d, { f: d > hj, pa: d < hj }); } }
    if (m = p.cut(new RegExp(`\\b(?:no |em |ate |ate o |pro |pra |para )?(?:dia )?(\\d{1,2})[o\u00ba]? de (${MES.join('|')})(?: de (\\d{4}))?\\b`))) { const mm = MES.indexOf(m[2]) + 1; let y = +(m[3] || hj.slice(0, 4)), d = real(y, mm, +m[1]); if (d) { if (!m[3]) { if (fut && d < hj) d = real(y + 1, mm, +m[1]) || d; else if (!fut && d > hj) d = real(y - 1, mm, +m[1]) || d; } return r(d, { f: d > hj, pa: d < hj }); } }
    if (m = p.cut(/\b(?:no |ate |ate o |pro |pra |para |para o |todo )?dia (\d{1,2}|primeiro)\b(?: (do mes que vem|desse mes|deste mes))?/)) { const n = m[1] === 'primeiro' ? 1 : +m[1]; let [y, k] = hj.split('-').map(Number), d = null; if (m[2] && /que vem/.test(m[2])) { k++; d = real(k > 12 ? y + 1 : y, ((k - 1) % 12) + 1, n); } else for (let i = 0; i < 4 && !d; i++) { const q = new Date(y, k - 1 + (fut ? i : -i), 1), x = real(q.getFullYear(), q.getMonth() + 1, n); if (x && (fut ? x >= hj : x <= hj)) d = x; } if (d) return r(d, { f: d > hj, pa: d < hj }); }
    if (m = p.cut(new RegExp(`\\b(?:(?:na|no|nesta|nessa|neste|nesse|essa|esta|ate|pra|pro|para|a|proxima|proximo|na proxima|no proximo|na ultima|no ultimo|ultima|ultimo) )*(${DR})(?:[- ]feira)?\\b(?! (?:vez|chance|opcao|parte|dose|guerra))( (?:que vem|passada|passado))?`))) {
      const k = DIA[m[1]], past = /passad/.test(m[2] || '') || /ultim/.test(m[0]), prox = /que vem|proxim/.test(m[0]);
      if (past || (!fut && !prox)) return r(add(hj, -(((wd - k + 7) % 7) || (past ? 7 : 0))), { pa: 1 });
      return r(add(hj, ((k - wd + 7) % 7) || 7), { f: 1 });
    }
    if (m = p.cut(/\b(?:no |pro |pra o |neste |nesse )?(?:fim de semana|final de semana|fds)(?: que vem)?\b/)) return r(add(hj, wd === 6 || wd === 0 ? 0 : 6 - wd), { f: 1 });
    if (m = p.cut(/\b(?:na |pra |para a )?(?:semana que vem|proxima semana)\b/)) return r(add(seg, 7), { f: 1, sem: 1 });
    if (m = p.cut(/\b(?:nessa |nesta |essa |esta |pra essa |pra esta |para esta )semana\b/)) return r(seg, { f: 1, sem: 1 });
    if (m = p.cut(/\b(?:no |pro |para o )?(?:mes que vem|proximo mes)\b/)) { const d = dt(hj); return r(iso(new Date(d.getFullYear(), d.getMonth() + 1, 1)), { f: 1, mes: 1 }); }
    if (m = p.cut(/\b(?:nesse |neste |esse |este |pra esse |pra este )mes\b/)) return r(hj.slice(0, 7) + '-01', { f: 1, mes: 1 });
    if (m = p.cut(/\bhoje(?: (?:cedo|a noite|de noite|a tarde|de manha|de tarde))?\b/)) { const n = /noite/.test(m[0]); return r(hj, { hj: 1, noite: n }); }
    return null;
  }
  const PER = '(?: ?(?:da|de|a) (manha|tarde|noite|madrugada))?';
  function hora(p) {
    let m = p.cut(new RegExp(`\\b(?:das|de) (\\d{1,2})(?:h|:)?(\\d{2})?(?: ?h(?:oras)?)? (?:as|ate as|ate) (\\d{1,2})(?:(?:h|:)(\\d{2}))?(?: ?h(?:oras)?)?${PER}\\b`)), fim;
    if (m) { fim = [+m[3], +(m[4] || 0)]; m = [m[0], m[1], m[2], m[5]]; }
    else m = p.cut(new RegExp(`\\b(?:(?:as|a partir das|pelas|la pelas|umas) )?(\\d{1,2}) ?(?:h|:|hs)(\\d{2})?(?: ?(?:h|horas|hs|min))?${PER}\\b(?!\\d)`)) || p.cut(new RegExp(`\\b(?:as|a partir das|la pelas|pelas) (\\d{1,2})(?:(?:h|:)(\\d{2}))?(?: ?horas)?${PER}\\b(?!,|/)`)) || p.cut(/\b(\d{1,2})()(?: horas)? da (manha|tarde|noite)\b/);
    if (!m) return null; let h = +m[1]; const mi = +(m[2] || 0); if (h > 24 || mi > 59) return null; if (h === 24) h = 0;
    if (m[3] && /tarde|noite/.test(m[3]) && h < 12) h += 12; else if (!m[3] && h > 0 && h < 6) h += 12;
    return { h, m: mi, fim };
  }

  /* ---------- dinheiro ---------- */
  const CATS = ['Mercado', 'Restaurante', 'Delivery', 'Transporte', 'Moradia', 'Contas', 'Saúde', 'Beleza', 'Compras', 'Lazer', 'Educação', 'Consultório', 'Presentes', 'Igreja', 'Pets', 'Outros'], CATE = ['Salário', 'Nutrição', 'Vendas', 'Devolução', 'Outros'];
  const CD = [['Delivery', 'ifood|i food|delivery|rappi|uber ?eats|ze delivery|marmita|marmitex|aiqfome|99 ?food|keeta'], ['Consultório', 'consultorio|aluguel da sala|sala do the square|gaia|canva|crn|trafego|anuncio|impulsion|jaleco|adipometro|balanca|windsor|dominio|kiwify|cartao de visita'],
    ['Saúde', 'farmacia|drogaria|drogasil|droga raia|remedio|medic|dentista|ginecolog|exames?\\b|consulta|terapia|psicolog|suplement|creatina|whey|vitamina|academia|smart ?fit|plano de saude|convenio|fisio|oculos|lente|personal|hospital|anticoncep|absorvente'],
    ['Beleza', 'salao|cabelo|cabeleireir|unha|manicure|pedicure|sobrancelha|cilios|depila|maquiagem|batom|base\\b|perfume|skincare|hidratante|protetor solar|shampoo|xampu|condicionador|creme\\b|serum|boticario|natura\\b|sephora|escova|progressiva|botox|estetica|massagem|limpeza de pele|esmalte'],
    ['Pets', 'racao|veterinari|pet ?shop|petz|cobasi|cachorr|gato\\b|gata\\b'], ['Igreja', 'dizimo|oferta|igreja|doacao|missoes'], ['Presentes', 'presente|lembrancinha|amigo secreto'],
    ['Transporte', 'uber|99\\b|taxi|gasolina|combustivel|etanol|alcool|posto\\b|abasteci|onibus|metro\\b|trem\\b|bilhete unico|passagem|pedagio|estacionamento|zona azul|mecanico|oficina|ipva|licenciamento|multa|lava ?jato|seguro do carro|pneu|cptm|sem parar|veloe'],
    ['Educação', 'curso|mentoria|livro|kindle|ebook|e-book|faculdade|pos graduacao|especializacao|apostila|aula|escola|congresso|workshop|plenitude|radha'],
    ['Lazer', 'cinema|show\\b|teatro|parque|viagem|hotel|airbnb|pousada|ingresso|netflix|spotify|disney|hbo|max\\b|prime video|globoplay|youtube|passeio|balada|festa|praia|clube|jogo'],
    ['Contas', 'luz\\b|energia|enel|conta de agua|sabesp|internet|celular|telefone|vivo\\b|claro\\b|tim\\b|fatura|boleto|cartao de credito|emprestimo|financiamento|imposto|das\\b|mei\\b|inss|iptu|seguro|tarifa|anuidade|gas\\b|icloud|google one|assinatura|claude|chatgpt'],
    ['Moradia', 'aluguel|condominio|faxina|diarista|reforma|movel|moveis|sofa|geladeira|fogao|maquina de lavar|leroy|telhanorte|tinta|encanador|eletricista|chaveiro|casinha|decoracao|utensilio|panela|cama mesa|tok ?stok'],
    ['Restaurante', 'restaurante|almoco|almocei|jantar|jantei|lanche|lanchei|lanchonete|cafe\\b|cafeteria|padaria|acai|sorvete|pizza|hamburguer|burger|mcdonald|mc ?donald|\\bbk\\b|bar\\b|cerveja|drink|pastel|pasteis|salgado|coxinha|pao de queijo|sushi|japones|churrasc|starbucks|cacau show|doce|bolo|docinho|comi\\b|outback|subway|esfiha|habib|agua de coco|coca|refri'],
    ['Mercado', 'mercado|mercadinho|supermercado|hortifruti|feira\\b|acougue|sacolao|atacad|assai|carrefour|pao de acucar|sonda\\b|dia\\b|extra\\b|sams|costco|compras do mes|compra do mes|carne|frango|ovos|leite|fruta|verdura|legume|arroz|feijao|pao\\b|cafe em po|iogurte|queijo|papel higienico|sabao|detergente|produto de limpeza|oxxo'],
    ['Compras', 'roupa|blusa|calca|vestido|sapato|tenis\\b|sandalia|bolsa|short|legging|top\\b|lingerie|calcinha|sutia|biquini|shopee|shein|amazon|mercado livre|magalu|renner|riachuelo|c&a|zara|shopping|brinco|colar|celular novo|notebook|fone|capinha|papelaria|caneta|caderno|aliexpress|temu|americanas|daiso']].map(([c, r]) => [c, new RegExp('\\b(?:' + r + ')', 'g')]);
  function cat(N, apr) {
    const w = toks(N); for (const k in apr || {}) if (k.split(' ').every((x) => w.includes(x))) return apr[k];
    N = N.replace(/\bmercado livre\b/g, 'mercadolivre shopee').replace(/\b(livro|presente)s? (?:pra|para) /g, '$1 ');
    let b = null, z = 0; for (const [c, re] of CD) for (const m of N.matchAll(re)) { const s = m[0].length + (/\b(?:no|na|de|do|da|em) $/.test(N.slice(0, m.index)) ? 2 : 0) + (m.index < 1 ? 1 : 0); if (s > z) { z = s; b = c; } }
    return b;
  }
  const AMT = /(r\$ ?)?(?<![\d.,/h:])(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d+(?:[.,]\d{1,2})?)(?![\d/:%]|[.,]\d)(?: ?(reais|real|contos?|pila|mangos?|dinheiros?|conto)\b)?/;
  const NAOV = / ?(?:kg|quilos?|gramas?|g\b|litros?|l\b|ml|paginas?|pags?|pgs?|capitulos?|minutos?|min\b|horas?|h\b|km|cm|%|por ?cento|anos?|dias?|semanas?|meses|copos?|series|repeticoes|x ?\d|un\b|unidades?)/;
  function dinheiro(p, forca) {
    const q = p.copy(); let n = 0, each = false, m;
    if (m = q.cut(/\b(?:em|de|por|no credito em|parcelad[oa] em)? ?(\d{1,2}) ?(?:x|vezes|parcelas)\b(?: (?:de|sem juros de) (?=r?\$? ?\d))?(?: sem juros| no cartao)?/)) { n = +m[1]; each = / (?:de|sem juros de) $/.test(m[0]); }
    const L = []; let N = q.N, i = 0; const g = new RegExp(AMT.source, 'g');
    while (m = g.exec(N)) { const aft = N.slice(m.index + m[0].length), bef = N.slice(0, m.index); if (!m[1] && !m[3] && new RegExp('^' + NAOV.source).test(aft)) continue; const v = val(m[2].replace(/^(\d+)\.(\d{1,2})$/, '$1,$2')); if (!(v > 0) || v > 1e6) continue; let s = (m[1] || m[3] ? 6 : 0) + (/[.,]\d{1,2}$/.test(m[2]) ? 3 : 0) + (/\b(?:por|deu|custou|foi|gastei|paguei|total|recebi|ganhei|saiu|saiu por|valor|guardei|entrou|caiu|pagou|de)\s*$/.test(bef) ? 4 : 0) - (/^ [a-z]{3,}s\b/.test(aft) ? 2 : 0); L.push({ v, s, i: m.index, l: m[0].length, o: i++ }); }
    if (!L.length) return null; L.sort((a, b) => b.s - a.s || b.o - a.o); const x = L[0]; if (!forca && x.s < 3) return null;
    q.T = q.T.slice(0, x.i) + ' '.repeat(x.l) + q.T.slice(x.i + x.l); q.N = nz(q.T);
    const w = q.N.slice(0, x.i).match(/\b(?:por|de|deu|custou|foi|a)\s+$/); if (w) { q.T = q.T.slice(0, w.index) + ' '.repeat(w[0].length) + q.T.slice(x.i); q.N = nz(q.T); }
    return { v: Math.round((each ? x.v * n : x.v) * 100) / 100, n: n > 1 && n <= 24 ? n : 0, q };
  }
  const GAS = /\b(gastei|paguei|comprei|torrei|custou|gasto de|despesa|debitou|debitaram|abasteci|saiu por|deixei|almocei|jantei|lanchei|comi|assinei|emprestei|dei|doei|coloquei|pedi|gastamos|pagamos|compramos|passei no cartao|fiz (?:um |1 )?pix)\b/, ENT = /\b(recebi|ganhei|entrou|caiu|vendi|receita|salario|(?:me|nos) (?:pagou|pagaram|deu|deram|mandou|transferiu|devolveu|devolveram)|pagou|pagaram|reembols\w+|estorn\w+|pix d[aoe]|recebemos|cashback)\b/, GUA = /\b(guardei|poupei|investi|depositei|juntei|economizei|reservei)\b/;

  /* ---------- bíblia e livros ---------- */
  const BX = { sl: 'salmos|salmo', jo: 'joao', ct: 'canticos|cantares', at: 'atos', ap: 'apocalipse', ec: 'eclesiastes', ef: 'efesios', lm: 'lamentacoes' };
  function biblia(p, bb) {
    const L = bb.map(([id, n, q]) => { let r = BX[id] || nz(n); const m = r.match(/^([123]) (.*)/); if (m) r = `(?:${m[1]}|${['primeira', 'segunda', 'terceira'][m[1] - 1]})[ao\u00ba\u00aa]? (?:de |a |aos )?${m[2]}`; return { id, q, n, re: new RegExp(`\\b(?:${r})\\b(?: capitulos?)?(?: (\\d{1,3}(?:(?: ?(?:,|e|a|ao|ate|-) ?)\\d{1,3})*)(?:[:.]\\d+(?:-\\d+)?)?)?`) }; }).sort((a, b) => b.n.match(/^\d/) ? 1 : -1);
    for (const b of L) { const m = p.N.match(b.re); if (!m) continue; const cs = new Set(); if (m[1]) { let prev = null, op = ''; for (const x of m[1].split(/( ?(?:,|ate|ao|e|a|-) ?)/)) { if (/^\d+$/.test(x)) { const n = +x; if (prev && /a|-/.test(op) && n > prev && n - prev < 60) for (let i = prev + 1; i < n; i++) cs.add(i); cs.add(n); prev = n; } else op = x; } } else if (b.q === 1) cs.add(1); const ok = [...cs].filter((x) => x >= 1 && x <= b.q); return { b: b.id, n: b.n, cs: ok, bad: cs.size && !ok.length }; }
    return null;
  }
  function livro(N, L) { let b = null, z = 0; const w = new Set(toks(N)); for (const x of L) { const t = toks(x.t); if (!t.length) continue; const h = t.filter((y) => w.has(y) || [...w].some((k) => k.length > 5 && perto(k, y))), s = h.length / t.length; if (s >= 0.6 || (h.length >= 2 && s >= 0.4)) { const v = s + h.length + (x.st === 'lendo' ? 0.5 : 0); if (v > z) { z = v; b = x; } } } return b; }

  /* ---------- divide a fala em pedaços ---------- */
  const LEAD = '^(?:(?:hoje|ontem|anteontem|ja|eu|e|ai|depois|tambem|tb|so|oi|oie|ola|mana|amiga|entao|agora|acabei de|acho que|cedo|de manha|a tarde|a noite|ontem a noite|na|no|domingo|segunda|terca|quarta|quinta|sexta|sabado)[ ,]+)*';
  const VERB = 'gastei|gastamos|paguei|pagamos|comprei|torrei|recebi|ganhei|guardei|poupei|vendi|investi|li|lemos|parei|terminei|acabei|comecei|bebi|tomei|pesei|peso|dormi|acordei|treinei|malhei|fiz|corri|caminhei|andei|pedalei|nadei|orei|menstruei|desceu|levantei|abasteci|almocei|jantei|lanchei|comi|marquei|liguei|mandei|postei|gravei|publiquei|limpei|arrumei|fui|estou|to|tou|tive|me|minha|nao|preciso|tenho|lembrar|lembra|nao esquecer|quero|anota|anotar|ideia|nota|sonho|conquista|sou grata|obrigada|gratidao|agradeco|prioridade|pausei|abandonei|larguei|fechei|estudei|assisti|respondi|enviei|entreguei|resolvi|lavei|concluí|conclui|cumpri|fizemos|fomos|passeei|entrou|caiu|reuniao|dentista|consulta|aniversario|paciente|aula|passei|usei|dei|foi|amanha|meta';
  const VRe = new RegExp(LEAD + '(?:' + VERB + ')\\b'), NINF = new Set('mar bar lugar celular par mulher qualquer amor cor dor calor flor valor melhor favor professor doutor pior maior menor senhor jantar lar ar titular particular popular familiar escolar hangar por protetor computador carregador mixer freezer flyer uber burger hamburguer super tender ester container'.split(' '));
  const INF = (N) => { const w = N.replace(new RegExp(LEAD), '').trim().split(/\s+/)[0] || ''; return /^[a-z]{2,}(?:ar|er|ir|por)(?:-\w+)?$/.test(w) && !NINF.has(w) || w === 'ir' || w === 'por' && / (?:o|a|os|as) /.test(N); };
  const temV = (N) => !!dinheiro(new P(N), true);
  function divide(T) {
    const N = nz(T), re = /\s*(?:\n+|;|\.(?=\s|$)|!(?=\s|$)|,(?=\s)|\s(?:e|mas)\s(?=\S)|\s(?:e )?(?:depois|tambem)\s)\s*/g, cuts = []; let m, a = 0;
    while (m = re.exec(N)) { const s0 = T.slice(m.index, m.index + m[0].length); if (/[éÉ]/.test(s0)) { re.lastIndex = m.index + 1; continue; } cuts.push([a, m.index, s0]); a = m.index + m[0].length; } cuts.push([a, N.length, '']);
    const out = []; let sep = '';
    for (const [i, f, s] of cuts) {
      const t = T.slice(i, f), n = N.slice(i, f), L = out.at(-1), u = L && nz(L); let novo = !L || /\n/.test(sep);
      if (!novo && n.trim()) {
        const livre = /^(?:anot|nota|ideia|sonho|sou grata|gratidao|obrigada|conquista|diario|querido diario)/.test(u.replace(new RegExp(LEAD), ''));
        if (livre) novo = false;
        else if (VRe.test(n)) novo = !/^(?:me|minha|foi|peso|meta|sonho|ideia|nota|to|aula|paciente)\b/.test(n) || /^(?:me (?:sent|pag)|minha|to |foi um dia)/.test(n);
        else if (INF(n)) novo = !/\b(?:pra|para|de|a|vou|ir|quero)$/.test(u);
        else if ((/\b(?:gastei|paguei|comprei|recebi|ganhei|reais)\b|r\$/.test(u) || cat(u)) && !/\b(?:li|parei|proverbios|salmos?|capitulos?|bebi|dormi|treinei|as \d)\b/.test(u) && temV(u) && temV(n)) novo = true;
        else if (/\d ?kg\b/.test(n) && /\d ?kg\b/.test(u) && !/\bpes/.test(u)) novo = true;
        else if (/^\d+(?:,\d+)? ?(?:litros?|ml|copos?|paginas?|pags?|min|kg|horas?|h)\b/.test(n) && /\bde agua\b|pagina|kg|hora|cardio|esteira|bike/.test(n) && !/^(?:\d+ ?min)$/.test(n)) novo = true;
        else if (new RegExp(LEAD + '(?:agua|mercado|uber|ifood|farmacia|skincare|cardio|devocional|treino|musculacao|creatina|whey)\\b').test(n) && /\bfiz\b|\d|\btomei\b/.test(u)) novo = true;
        else if (/\b(?:as \d|\d{1,2} ?h)/.test(n) && /\b(?:as \d|\d{1,2} ?h)/.test(u) && !/^(?:as )?\d/.test(n)) novo = true;
      }
      if (novo) { if (t.trim()) out.push(t); } else if (n.trim()) out[out.length - 1] = L + (sep.trim() === ',' ? ', ' : sep || ' ') + t; else if (s && L) { /* só pontuação */ }
      sep = s;
    }
    return out.map((x) => x.trim()).filter(Boolean);
  }

  /* ---------- perguntas ---------- */
  function pergunta(T, C) {
    const p = new P(T), N = p.N.trim(), hj = C.today;
    if (!/\?\s*$/.test(N) && !/^(?:quanto|quantos|quantas|quando|qual|quais|o que (?:eu )?tenho|que dia|como (?:ta|esta|estao|andam?) |tenho (?:algo|alguma coisa|compromisso))\b/.test(N)) return null;
    const per = (d) => { if (/\bano\b/.test(N)) return { p: hj.slice(0, 4), l: 'neste ano' }; if (/\bmes passado\b/.test(N)) { const x = dt(hj.slice(0, 7) + '-01'); x.setMonth(x.getMonth() - 1); return { p: iso(x).slice(0, 7), l: 'no mês passado' }; } const mm = MES.findIndex((m) => new RegExp('\\bem ' + m).test(N)); if (mm >= 0) return { p: hj.slice(0, 5) + pad(mm + 1), l: 'em ' + (mm === 2 ? 'março' : MES[mm]) }; if (/\bsemana\b/.test(N)) { const k = add(hj, -((dt(hj).getDay() + 6) % 7)); return { a: k, b: add(k, 6), l: 'nesta semana' }; } if (/\bontem\b/.test(N)) return { p: add(hj, -1), l: 'ontem' }; if (/\bhoje\b/.test(N)) return { p: hj, l: 'hoje' }; return { p: hj.slice(0, 7), l: 'neste mês' }; };
    if (/\b(?:gast|despesa|paguei|saiu)/.test(N)) { const x = N.replace(/quanto|gastei|gasto|eu|ja|neste|nesse|mes|esse|este|hoje|ontem|semana|ano|com|no|na|total|\?/g, ' '); const c = cat(x, C.cat) || [...CATS].find((k) => N.includes(nz(k))); return { k: 'q', q: 'gasto', c: c || null, ...per() }; }
    if (/\b(?:sobr|saldo|entrou|receb|ganhei|dinheiro|guardei)/.test(N)) return { k: 'q', q: 'saldo', ...per() };
    if (/\bagua\b|\blitros\b|bebi/.test(N)) return { k: 'q', q: 'agua' };
    if (/menstru|\bciclo\b|descer|\bfase\b|tpm|fertil/.test(N)) return { k: 'q', q: 'ciclo' };
    if (/\blivros?\b|\bli\b|leitura|paginas/.test(N)) return { k: 'q', q: 'leitura' };
    if (/\btrein/.test(N)) return { k: 'q', q: 'treino' };
    if (/\bpes(?:o|ei|ando)\b|cintura/.test(N)) return { k: 'q', q: 'peso' };
    if (/\b(?:dormi|sono)\b/.test(N)) return { k: 'q', q: 'sono' };
    if (/\bmetas?\b/.test(N)) return { k: 'q', q: 'meta' };
    if (/\btenho\b|agenda|compromisso|marcad|tarefas?|fazer|falta/.test(N)) { const d = data(p, hj, true); return { k: 'q', q: 'agenda', d: d?.sem ? hj : d?.d || hj, sem: !!d?.sem }; }
    return /\?\s*$/.test(N) ? { k: 'q', q: 'nao' } : null;
  }

  /* ---------- um pedaço ---------- */
  const SINT = [['cólica', /\bcolicas?\b/], ['inchaço', /\binchad|\binchaco/], ['dor de cabeça', /dor de cabeca|enxaqueca/], ['seios sensíveis', /seios? (?:sensiv|dolorid)|peitos? dolorid/], ['acne', /\bacne\b|\bespinhas?\b/], ['vontade de doce', /vontade de (?:comer )?(?:um )?doce|querendo doce/], ['mais fome', /\b(?:muita|mais) fome\b|faminta|morrendo de fome/], ['insônia', /\binsonia\b|nao (?:consegui dormir|preguei o olho)/], ['irritada', /\birritad|\bestressad|\bestresse\b|com raiva/], ['ansiosa', /\bansios|\bansiedade/], ['sensível', /\bsensivel\b|\bchorona\b|\bemotiva\b/]];
  const HUM = [[4, /\b(?:dia (?:muito |bem |super )?(?:dificil|pessimo|horrivel|ruim|pesado)|pessima|arrasada|muito mal|to mal|estou mal|triste|desanimada)\b/], [3, /\b(?:cansad\w*|exaust\w*|acabada|morta de cansaco|sem energia|cansaco)\b/], [0, /\b(?:leve|otima|maravilhos\w|incrivel|felicissima|radiante|dia (?:lindo|perfeito|otimo|incrivel|maravilhoso))\b/], [1, /\b(?:bem|feliz|animada|dia bom|alegre|dia legal|tranquila|em paz)\b/], [2, /\b(?:normal|dia ok|mais ou menos|neutra)\b/]];
  const CAR = [['Corrida', /\bcorr(?:i|ida|er)\b/], ['Caminhada', /\bcaminh(?:ei|ada)\b|\bandei\b(?! de (?:carro|onibus|bike|bicicleta))/], ['Bike', /\bbike\b|\bbicicleta\b|\bpedal(?:ei)?\b|\bspinning\b/], ['Esteira', /\besteira\b/], ['Escada', /\bescada\b|\bsimulador\b/], ['Elíptico', /\beliptico\b|\btransport\b/], ['Natação', /\bnad(?:ei|ar)\b|\bnatacao\b/], ['Dança', /\bdanc(?:ei|a)\b|\bzumba\b|\bfitdance\b/], ['Cardio', /\bcardio\b|\baerobico\b/]];
  const MUSC = { gluteo: 'glute', bumbum: 'glute', posterior: 'poste', quadriceps: 'quadr', quadriceps2: 'quad', ombro: 'ombro', triceps: 'trice', costas: 'costa', biceps: 'bicep', peito: 'peito', perna: 'perna', superior: 'super', inferior: 'infer' };
  const min = (N) => { let m = N.match(/\b(\d+) ?h(?:oras?)? ?(\d{2})?\b/); if (m) return +m[1] * 60 + +(m[2] || 0); m = N.match(/\b(\d+) ?(?:min|minutos?|minutinhos?|')/); return m ? +m[1] : 0; };
  const PASS = (N) => new RegExp(LEAD + '(?:nao )?(?:[a-z]{2,}(?:ei|ou|amos|emos|imos|eu)|[a-z]{2,}i|fiz|fui|li|foi|tive|vi|pus|trouxe|fomos|fizemos)\\b').test(N);
  const ACAO = (w) => w.slice(0, 3);
  function casaTarefa(N, L) { const w = toks(N); if (!w.length) return null; let b = null, z = 0; for (const x of L) { const t = toks(x.t); if (!t.length) continue; const v = w.some((k) => ACAO(k) === ACAO(t[0])), r = t.slice(1), h = r.filter((y) => w.some((k) => k === y || (k.length > 4 && y.length > 4 && k.slice(0, 5) === y.slice(0, 5)))).length, s = ((v ? 1 : 0) + h) / t.length; if (v && s >= 0.6 && (!r.length || h) && s + h > z) { z = s + h; b = x; } } return b; }

  function um(T, C, ctx) {
    const hj = C.today, p = new P(T.replace(/^(?:oi+e?|ol[aá]|mana|amiga|ent[aã]o|a[ií]|claude|planner)[ ,!]+/i, '')), N0 = p.N.trim(), out = []; let m;
    const tem = (r) => r.test(p.N), past = PASS(N0), inf = INF(N0), hab = (r) => C.habits.find((h) => r.test(nz(h.n)) || r.test(h.k || ''));
    const neg = /^(?:hoje |ontem |eu )*nao (?!esquec|posso esquec)/.test(N0);
    const fut = !past && (inf || /\b(?:amanha|preciso|tenho|lembrar|vou|marcad[oa]|que vem|proxim)/.test(N0) || !/\b(?:fiz|feito)\b/.test(N0)) && !GAS.test(N0) && !/^(?:r\$|\d)/.test(N0);

    /* texto livre */
    if (m = N0.match(/^(?:anot(?:a|ar|e)(?: ai)?|nota|ideia(?: de \w+)?|salva(?: ai)?|guarda essa ideia)\s*(?::|-|que\b|,)?\s+/)) { const b = p.t.slice(m[0].length).trim(); if (b) { const id = /^ideia/.test(m[0]); return [{ k: 'nota', t: (id ? 'Ideia: ' : '') + cap(b.split(/[.\n:]/)[0].split(' ').slice(0, 7).join(' ')), b: cap(b) }]; } }
    if (m = N0.match(/^(?:(?:hoje )?(?:eu )?sou (?:muito )?grata (?:por|pel[ao]s?|a deus (?:por|pel[ao]s?))|gratidao(?: d[eo] hoje)?\s*(?::|por|pel[ao]s?)|obrigada,? (?:deus|senhor|jesus),? ?(?:por|pel[ao]s?)?|agradeco (?:por|pel[ao]s?))\s*/)) { const b = limpa0(p.t.slice(m[0].length)); if (b) return [{ k: 'grat', t: b, d: hj }]; }
    if (m = N0.match(/^(?:minha )?(?:conquista|vitoria)(?: da semana| de hoje)?\s*(?::|foi|e|-)?\s+/)) return [{ k: 'win', t: limpa0(p.t.slice(m[0].length)) }];
    if (m = N0.match(/^(?:meu )?foco (?:da|dessa|do|desse) (semana|mes)\s*(?::|e|-)?\s+/)) return [{ k: 'foco', w: m[1], t: limpa0(p.t.slice(m[0].length)) }];
    if (m = N0.match(/^(?:meu |novo )?sonho\s*(?::|e|-|de)?\s+(?!que)/)) return [{ k: 'sonho', t: limpa0(p.t.slice(m[0].length)) }];
    if (m = N0.match(/^(?:nova meta|criar meta|cria(?:r)? (?:a|uma) meta)\s*(?::|-|de)?\s+/)) return [{ k: 'novameta', t: limpa0(p.t.slice(m[0].length)) }];
    if (m = N0.match(/^(?:querido )?diario\s*(?::|,|-)?\s+/)) return [{ k: 'dia', t: cap(p.t.slice(m[0].length)), d: hj }];
    if (m = N0.match(/^(?:minha )?prioridade(?: (?:de|para|pra) (?:hoje|amanha))?\s*(?::|e|-)?\s+/)) { const a = /amanha/.test(m[0]), q = new P(p.t.slice(m[0].length)), d = data(q, hj, true); return [{ k: 'tarefa', pri: 1, t: limpaT(q.t), d: d?.d || (a ? add(hj, 1) : hj), w: 'dia' }]; }

    /* ciclo */
    if (tem(/\bmenstruei\b|\b(?:menstruacao|regra)\b.*\b(?:veio|desceu|chegou|comecou)|\bdesceu\b(?! (?:do|da|no|na))|\b(?:veio|desceu|chegou|comecou) (?:a )?(?:minha )?(?:menstruacao|regra)|^(?:hoje )?(?:fiquei|to|estou) (?:de chico|menstruada)/) && !neg) { const d = data(p, hj, false); return [{ k: 'menst', ini: 1, d: d?.d || ctx.d || hj }]; }
    if (tem(/\b(?:menstruacao|regra)\b.*\b(?:acabou|terminou|foi embora|parou)|\b(?:acabou|terminou|parou) (?:a )?(?:minha )?(?:menstruacao|regra|de descer)/)) { const d = data(p, hj, false); return [{ k: 'menst', fim: 1, d: d?.d || hj }]; }

    /* sono */
    if (/\bdormi\b/.test(N0) && !neg) {
      const q = new P(N0); let h = 0; const g = [...N0.matchAll(/(\d{1,2})(?: ?(?:h|:) ?(\d{2})?| horas)?/g)];
      if (/\b(?:das|as|ate|acordei|levantei|a)\b/.test(N0) && g.length >= 2) { let a = +g[0][1] + +(g[0][2] || 0) / 60, b = +g[1][1] + +(g[1][2] || 0) / 60; if (a >= 7 && a < 12 && !/manha/.test(N0)) a += 12; h = (b - a + 48) % 24; if (h > 14) h -= 12; } else if (m = N0.match(/\b(\d{1,2})(?:[,.](\d))?(?: ?h(?:oras?)?(?: ?(\d{2}))?)?\b/)) h = +m[1] + (m[2] ? +m[2] / 10 : 0) + (m[3] ? +m[3] / 60 : 0);
      if (h > 0 && h <= 16) return [{ k: 'sono', h: Math.round(h * 4) / 4, d: hj }];
      return [{ k: 'dia', t: cap(p.t), d: hj }];
    }

    /* dinheiro entra antes, quando é claro */
    const pagar = inf && !past, gas = GAS.test(N0), ent = ENT.test(N0), gua = GUA.test(N0), carga = /\b\d+(?:,\d+)? ?kg\b/.test(N0) && !/\br\$|reais/.test(N0);
    if (!pagar && !neg && !/^(?:preciso|tenho que|tenho de|lembrar|nao esquecer|quero|vou)\b/.test(N0) && !carga) {
      const q = p.copy(), d = data(q, hj, false), hh = !gas && !ent && !gua ? hora(q) : q.cut(/\bas \d{1,2}(?:h|:)?(?:\d{2})?(?: ?h(?:oras)?)?\b/);
      const $ = !(hh && !gas && !ent && !gua) && !(d?.f && !gas && !ent) && dinheiro(q, gas || ent || gua || ctx.fin || !!cat(N0, C.cat));
      const lit = /\b(?:agua|litros?|ml|copos?)\b/.test(N0) && /\b(?:bebi|tomei)\b/.test(N0), lei = /\b(?:li|parei|paginas?|pags?|proverbios|salmos?)\b/.test(N0) && !gas && !/r\$|reais/.test(N0), cor = /^(?:hoje )?(?:pesei|peso|minha cintura|cintura|to com|estou com|to pesando)/.test(N0) && !/r\$|reais/.test(N0), fei = /\b(?:fiz|treinei|malhei|corri)\b/.test(N0) && !/pix|r\$|reais|compra/.test(N0);
      if ($ && !lit && !lei && !cor && !fei) {
        const r = $.q; let pg = ''; if (m = r.cut(/\b(?:(?:no|pelo|com o|com|via|em|por|de) )?(?:cartao de )?(pix|dinheiro|debito|credito|cartao|boleto|vale refeicao|vale alimentacao|\bvr\b|\bva\b)\b/)) pg = { pix: 'Pix', dinheiro: 'dinheiro', debito: 'débito', credito: 'crédito', cartao: 'cartão', boleto: 'boleto' }[m[1]] || 'vale';
        const env = /\bpix (?:de )?.*\b(?:pra|para|pro)\b/.test(N0) && !/\b(?:recebi|caiu|entrou|ganhei)\b/.test(N0); let io = env ? 's' : gua ? 'g' : ent && !gas ? 'e' : 's'; if (!gas && !ent && !gua && ctx.fin) io = ctx.fin;
        const full = N0.replace(/\bpara? (?:mim|eu)\b/g, ''); let c = io === 's' ? cat(full.replace(/\bcartao de credito\b|\bno (?:credito|debito)\b/g, ' '), C.cat) || (/fatura/.test(full) ? 'Contas' : 'Outros') : io === 'g' ? 'Guardado' : /salario|\bspa\b|holerite|pagamento do trabalho|adiantamento|13o|decimo terceiro|ferias/.test(full) ? 'Salário' : /paciente|consulta|consultoria|acompanhamento|plano\b|atendimento|nutri|sinal\b|mentorad/.test(full) ? 'Nutrição' : /vendi|venda/.test(full) ? 'Vendas' : /reembols|estorn|devolv|cashback/.test(full) ? 'Devolução' : 'Outros';
        if (io === 'e') for (const k in C.cat || {}) if (CATE.includes(C.cat[k]) && k.split(' ').every((x) => toks(full).includes(x))) c = C.cat[k];
        r.cut(/\b(?:gastei|gastamos|paguei|pagamos|torrei|recebi|recebemos|ganhei|guardei|poupei|vendi|entrou|caiu na conta|caiu|depositei|custou|deu|juntei|economizei|reservei)\b/); r.cut(/\b(?:uns|umas|cerca de|mais ou menos|no total|ao todo|total|so|hoje|eu|cada|na conta|de novo|foi|comprando|nisso|com isso)\b/); r.cut(/\b(?:comprei|compramos|fiz um|fiz)\b/); r.cut(/\b(?:(?:me|nos) )?(?:pagou|pagaram|deu|deram|mandou|transferiu|devolveu|veio)\b/); r.cut(/^\s*(?:gasto|despesa|receita)\b(?= )/); r.cut(/^\s*(?:hoje |ontem )?(?:a |o )?(?:minha|meu)\b/);
        if (m = r.cut(/\b(?:abasteci)\b/)) { r.T = r.T + ' gasolina'; }
        r.cut(/^\s*(?:fui|passei|levei)(?: (?:no|na|ao|a|em|o))?\b/); let t = r.T; if (/\b(?:almocei|jantei|lanchei|comi)\b/.test(r.N)) { const w = { almocei: 'Almoço', jantei: 'Jantar', lanchei: 'Lanche', comi: '' }[r.N.match(/almocei|jantei|lanchei|comi/)[0]]; r.cut(/\b(?:almocei|jantei|lanchei|comi)\b/); t = w + ' ' + r.T; }
        t = cap(limpa(t)) || (io === 'g' ? 'Guardado' : c === 'Outros' ? (io === 'e' ? 'Entrada' : 'Gasto') : c); const a = { k: 'fin', io, v: $.v, c, t: t.slice(0, 80), d: d?.d && !d.f ? d.d : ctx.d && ctx.d <= hj ? ctx.d : hj, p: pg, n: io === 's' ? $.n : 0 };
        if (d?.d) ctx.nd = d.d; out.push(a); const f = past && casaTarefa(N0, C.tasks); if (f) out.push({ k: 'feito', ref: f });
        if (io === 'g') { const g = C.goals.find((x) => /r\$|reais/i.test(x.u || '') && toks(x.t).some((y) => toks(N0).includes(y))); if (g) out.push({ k: 'meta', id: g.id, t: g.t, inc: $.v, u: g.u }); }
        return out;
      }
      if (gas && neg) return [{ k: 'nada', t: 'Nenhum gasto pra lançar. Assim que eu gosto!' }];
    }
    if (neg && /\bgastei\b/.test(N0)) return [{ k: 'nada', t: 'Nenhum gasto pra lançar.' }];

    /* daqui pra frente a data já sai do texto */
    const q = p.copy(), D = data(q, hj, fut), d = D?.d || ctx.d || hj; if (D?.d && !D.sem && !D.mes) ctx.nd = D.d; const dp = d > hj ? hj : d, futuro = D?.f || (!D && ctx.d > hj), N = q.N;

    if (!futuro) {
      /* água */
      if (/\bagua\b|\bhidrat/.test(N) && !/conta de agua|agua de coco|sem agua|agua com gas|comprar/.test(N) || /\bbebi\b.*\b(?:litros?|ml|l)\b/.test(N) && !/vinho|cerveja|cafe|cha\b|suco|refri|coca|drink|leite/.test(N)) {
        let l = 0; if (m = N.match(/(\d+(?:[.,]\d+)?) ?(?:litros?|l\b|lts?\b)/)) l = val(m[1]); else if (m = N.match(/(\d+) ?ml\b/)) l = +m[1] / 1000; else if (m = N.match(/(\d+|um|uma|dois|duas|outro|outra|mais um|mais uma)? ?(copos?|garrafinhas?|garrafas?|squeezes?|canecas?)(?: (?:d\w+ )?)?/)) l = (+m[1] || { dois: 2, duas: 2 }[m[1]] || 1) * (/copo|caneca/.test(m[2]) ? 0.25 : 0.5); else if (/meta|toda|tudo|completa|bati/.test(N) && !neg) l = 3;
        if (neg) return [{ k: 'nada', t: 'Sem água nova pra lançar. Ainda dá tempo de um copo!' }];
        if (l > 0 && l <= 8) { const set = /\b(?:ja bebi|no total|ao todo|total|bati|meta|completei|cheguei|hoje foram)\b/.test(N0); return [{ k: 'agua', l, set, d: dp }]; }
        if (/\bbebi|tomei\b/.test(N)) return [{ k: 'agua', l: 0.25, d: dp }];
      }
      /* bíblia */
      const LE = /\b(?:li|lemos|lendo|leitura|parei|terminei|acabei|conclui|comecei|estudei|capitulos?)\b/.test(N);
      if (LE || /^\s*[a-z0-9 ]{2,20} \d{1,3}\s*$/.test(N)) { const b = biblia(q, C.bb); if (b && !/\blivro\b/.test(N)) { if (neg) return [{ k: 'nada', t: 'Tudo bem, não marquei a leitura.' }]; if (b.cs.length) return [{ k: 'biblia', ...b, d: dp }]; if (LE && /\d/.test(N) === false && b.b !== 'rt' && b.b !== 'et') return [{ k: 'qualcap', ...b, d: dp }]; if (b.bad) return [{ k: 'nada', t: `${b.n} não tem esse capítulo. Confere o número?` }]; } }
      /* livros */
      const nl = /\b(?:quero ler|novo livro|adiciona(?:r)? (?:o )?livro|coloca(?:r)? (?:o )?livro|livro novo)\b/.test(N), ini = /\bcomecei (?:a ler|o livro|a leitura)\b|\bcomecando a ler\b/.test(N), fim = /\b(?:terminei|acabei|conclui|finalizei)(?: de ler| o livro| a leitura)?\b/.test(N), sta = (m = N.match(/\b(pausei|abandonei|larguei|desisti|retomei)\b/)) && m[1], pos = N.match(/\b(?:parei|cheguei|fui ate|to|estou|tou|ate)\b(?: (?:em|na|no|ate|a|o|nos|ate a))*(?: (pagina|pag|pg|posicao|pos))?\.? ?(\d{1,5}) ?(%|por ?cento)?/) || N.match(/\b(pagina|posicao|pag|pg) (\d{1,5})\b()/), qt = N.match(/\b(\d{1,4}) ?(?:paginas?|pags?|pgs?|folhas)\b/), pct = N.match(/\b(\d{1,3}) ?(?:%|por ?cento)/);
      const B = livro(N, C.books), ctxL = /\b(?:li|lemos|ler|livro|leitura|paginas?|pags?|pgs?|posicao|kindle)\b/.test(N);
      if (!gas && !/\bkg\b/.test(N) && (ctxL || (B && (fim || sta || pos)) || (/^\s*parei n/.test(N) && pos))) {
        if (neg && /\bli\b/.test(N)) { const h = hab(/\bler\b|leitura/); return h ? [{ k: 'hab', id: h.id, n: h.n, on: false, d: dp }] : []; }
        const nome = () => { let t = q.t; const M = nz(t).match(/^.*?\b(?:a ler|de ler|quero ler|livro novo|novo livro|livro|a leitura de|li)\b[ :,]*/); t = (M ? t.slice(M[0].length) : t).replace(/\b(?:hoje|agora|ontem)\b/gi, '').replace(/\s+/g, ' ').trim(); const a = t.match(/^(.*?)[, ]+(?:d[aeo]|autora?:?) ((?:[A-ZÀ-Ú][\wÀ-ú.']+ ?){2,4})$/); return a ? { t: cap(limpaT(a[1])), au: a[2].trim() } : { t: cap(t.replace(/^["“]|["”.!]$/g, '').trim()), au: '' }; };
        const r = { k: 'livro', d: dp, id: B?.id };
        if (nl) return B ? [{ k: 'nada', t: `“${B.t}” já está na sua lista.` }] : nome().t ? [{ ...r, novo: nome(), st: 'quero' }] : [];
        if (ini) return B ? [{ ...r, st: 'lendo' }] : nome().t ? [{ ...r, novo: nome(), st: 'lendo' }] : [];
        if (sta && (B || ctxL)) return [{ ...r, st: { pausei: 'pausado', retomei: 'lendo' }[sta] || 'abandonado' }];
        if (fim && !qt && !pos && !/capitulo/.test(N)) return B || ctxL ? [{ ...r, fim: 1, novo: B ? null : nome() }] : [];
        const rg = N.match(/\bd[ae] (?:pagina )?(\d{1,4}) (?:a|ate|ate a) (?:pagina )?(\d{1,4})\b/); if (rg) return [{ ...r, to: +rg[2], q: +rg[2] - +rg[1], un: 'pag' }];
        if (qt && !(pos && /pagin|pag|pg/.test(pos[1] || '') && false)) { const t2 = N.replace(qt[0], ' ').match(/\b(?:parei|ate|cheguei)\b[a-z ]*?(\d{1,5})/); return [{ ...r, q: +qt[1] * (/folha/.test(qt[0]) ? 2 : 1), to: t2 ? +t2[1] : null, un: 'pag' }]; }
        if (pct) return [{ ...r, to: +pct[1], un: 'pct' }];
        if (pos && !/\b(?:min|hora|capitulo)/.test(N.slice(N.indexOf(pos[0]) + pos[0].length, N.indexOf(pos[0]) + pos[0].length + 10))) return [{ ...r, to: +pos[2], un: pos[3] ? 'pct' : /pos/.test(pos[1] || '') ? 'pos' : /pag|pg/.test(pos[1] || '') ? 'pag' : null }];
        if (/\bli\b|\blemos\b|\bleitura\b/.test(N)) return [{ ...r, so: 1, min: min(N) }];
      }
      /* devocional e oração */
      if (/\b(?:devocional|primeiro ele|orei|momento com (?:deus|ele|o senhor)|tempo com deus)\b/.test(N) && (past || /\bfeito|fiz|ok\b/.test(N) || /^\s*(?:meu )?devocional\b/.test(N)) && !inf) return [{ k: 'dev', on: !neg, d: dp }];
      /* treino e cargas */
      const ex = (m = N.match(/^(.*?)(\d+(?:[.,]\d+)?) ?(?:kg|quilos?)\b/)) && C.ex.map((n) => ({ n, t: toks(n) })).map((x) => ({ ...x, h: x.t.filter((y) => toks(N).some((w) => w.slice(0, 6) === y.slice(0, 6))).length })).filter((x) => x.h && toks(N).some((w) => w.slice(0, 6) === x.t[0].slice(0, 6))).sort((a, b) => b.h - a.h || a.t.length - b.t.length)[0];
      if (ex && !/\bpesei|peso\b/.test(N)) { const s = N.match(/\b(\d{1,2}) ?(?:x|series? de|por) ?(\d{1,3})\b/), rp = N.match(/\b(\d{1,3}) ?(?:repeticoes|reps?)\b/), se = N.match(/\b(\d{1,2}) ?series?\b/); return [{ k: 'ex', n: ex.n, kg: val(m[2]), s: s ? +s[1] : se ? +se[1] : 1, r: s ? +s[2] : rp ? +rp[1] : 0, d: dp }]; }
      const car = CAR.find((x) => x[1].test(N)), mus = /\b(?:treinei|malhei|musculacao|treino|academia|puxei ferro)\b/.test(N);
      if (car && (past || /\d/.test(N) || /\bcardio\b/.test(N)) && !/corrida de uber|corri (?:atras|pra)/.test(N) && !inf) { const km = N.match(/(\d+(?:[.,]\d+)?) ?km/); const A = [{ k: 'cardio', t: car[0], min: min(N), km: km ? val(km[1]) : 0, d: dp, on: !neg }]; if (/\b(?:treinei|malhei|musculacao)\b/.test(N)) { const pl = plano(N, C); A.unshift({ k: 'treino', plan: pl?.id, name: pl?.name, min: 0, d: dp, on: !neg }); } return A; }
      if (mus && (past || /\b(?:feito|ok|concluid|pago)\b/.test(N) || /^\s*(?:treino|musculacao|academia)\b/.test(N)) && !inf) { const pl = plano(N, C); return [{ k: 'treino', plan: pl?.id, name: pl?.name, min: min(N), d: dp, on: !neg, per: /\bperna|inferior|superior/.test(N) && !pl }]; }
      /* corpo */
      const kg = N.match(/\b(?:pesei|peso|pesando|balanca|to com|estou com|tou com|to|cheguei (?:a|em|nos))\b[a-z ]*?(\d{2,3}(?:[.,]\d{1,2})?)(?: ?(?:kg|quilos?))?/), cm = N.match(/\bcintura\b[a-z ]*?(\d{2,3}(?:[.,]\d)?)/), k2 = N.match(/^\s*(\d{2,3}(?:[.,]\d{1,2})?) ?(?:kg|quilos?)\s*$/), w = k2 || (kg && (/\bpes|balanca|kg|quilo/.test(N)) ? kg : null);
      if (w || cm) { const a = { k: 'corpo', d: dp }; if (w && !(cm && cm[1] === w[1])) a.kg = val(w[1]); if (cm) a.cm = val(cm[1]); if ((!a.kg || (a.kg >= 30 && a.kg <= 250)) && (!a.cm || (a.cm >= 40 && a.cm <= 200))) return [a]; }
      /* remédios, suplementos e hábitos marcados */
      const tk = toks(N), me = C.meds.find((x) => { const t = toks(x.n); return t.length && t.some((y) => tk.includes(y)); });
      if (me && (/\b(?:tomei|passei|usei)\b/.test(N) || tk.length <= 2) && !inf) return [{ k: 'med', id: me.id, n: me.n, on: !neg, d: dp }];
      const hb = C.habits.find((h) => { const t = toks(h.n).filter((x) => !/^\d+$|paginas|litros/.test(x)); return t.length && t.filter((y) => tk.some((k) => k === y || (k.length > 4 && k.slice(0, 5) === y.slice(0, 5)))).length / t.length >= 0.5; });
      if (hb && (past || tk.length <= 2 || /\bfeit[oa]\b/.test(N)) && !inf) return [{ k: 'hab', id: hb.id, n: hb.n, on: !neg, d: dp }];
      /* metas */
      if ((past || /\b[a-z]{3,}ou\b/.test(N)) && !neg) { const g = C.goals.filter((x) => !x.link && x.u !== 'kg').map((x) => { const t = toks(x.t).filter((y) => !/^\d+$|^(vez|vezes|semana|mes|ano|todo|cada|real|sair|sobrar|curta|uma|media|livre)$/.test(y)), h = t.filter((y) => tk.some((k) => k.slice(0, 4) === y.slice(0, 4) && Math.min(k.length, y.length) > 3)).length; const u = toks(x.u || '')[0], bu = u && tk.some((k) => k.slice(0, 5) === u.slice(0, 5)) ? 1.5 : 0; return { x, h: h + (h ? bu : 0), s: t.length ? h / t.length : 0 }; }).filter((y) => y.s >= 0.5 || y.h >= 2).sort((a, b) => b.h - a.h || b.s - a.s)[0]; const pc = N.match(/(\d{1,3}) ?(?:%|por ?cento)/); if (g && g.x.u === '%') { if (pc) return [{ k: 'meta', id: g.x.id, t: g.x.t, v: +pc[1], u: '%' }]; } else if (g) { const n = N.match(/\b(\d{1,2}) (?:posts?|reels|vezes|depoimentos?|pacientes?|passeios?|stories)\b/); const f = casaTarefa(N, C.tasks); return [{ k: 'meta', id: g.x.id, t: g.x.t, inc: n ? +n[1] : 1, u: g.x.u }, ...(f ? [{ k: 'feito', ref: f }] : [])]; } }
      if (m = N.match(/^\s*(?:(?:atualiza|muda|coloca)(?:r)? )?(?:a |minha )?(?:meta )?(.+?) (?:pra|para|em|ta em|esta em|agora e|chegou a|:)? ?(\d+(?:[.,]\d+)?) ?(%|por ?cento)/)) { const g = C.goals.find((x) => x.u === '%' && toks(x.t).filter((y) => toks(m[1]).includes(y)).length >= 1); if (g) return [{ k: 'meta', id: g.id, t: g.t, v: val(m[2]), u: '%' }]; }
      /* sintomas e humor */
      if (!inf && !/\b(?:preciso|tenho que|lembrar|comprar|remedio)\b/.test(N)) {
        const s = SINT.filter((x) => x[1].test(N)).map((x) => x[0]), sen = /\b(?:to|tou|estou|tava|estava|me sent|acordei|dia|fiquei|ando|hoje foi|sentindo|meio|muito|muita|com)\b/.test(N0) || tk.length <= 2, hu = sen && !neg && HUM.find((x) => x[1].test(N));
        if (s.length && !neg) out.push({ k: 'sint', s, d: dp }); if (hu && !(hu[0] === 1 && !/\b(?:to|tou|estou|me sent\w+|acordei|dia|fiquei)\b/.test(N))) out.push({ k: 'humor', i: hu[0], d: dp });
        if (out.length) { if (tk.length > 4 && hu) out.push({ k: 'dia', t: cap(p.t), d: dp }); return out; }
      }
      /* tarefa que já existia e foi feita */
      if (past || /^\s*(?:feito|ok|pronto|concluid[oa])\b/.test(N)) { const z = q.N.replace(/^\s*(?:feito|ok|pronto|concluid[oa])\s*[:,-]?/, ''), f = casaTarefa(z, C.tasks) || C.tasks.find((x) => { const t = toks(x.t), w = toks(z); return t.length && w.length && t.filter((y) => w.includes(y)).length / t.length >= 0.75; }); if (f) return [{ k: 'feito', ref: f }]; if (neg) return [{ k: 'nada', t: 'Entendi. Não lancei nada.' }]; }
    }

    /* compromissos e tarefas */
    if (!past || futuro) {
      const r = q.copy(); if (/\baniversario\b|\bniver\b/.test(r.N) && D?.d && !hora(r.copy())) return [{ k: 'aniv', t: limpaT(r.T.replace(/^\s*(?:(?:é|e|o|lembrar|lembra|anota)\s+)+/i, '')), d }];
      const lem = r.cut(/^\s*(?:(?:eu )?(?:preciso|tenho que|tenho de|tem que|tenho|precisamos|temos|nao posso esquecer(?: de)?|nao esquecer(?: de)?|nao esquece(?: de)?|(?:me )?lembr(?:ar|a|e)(?: de| que| eu de)?|vou(?: ter que)?|marca(?:r)?(?: a[i\u00ed])?(?: que)?|marquei|agenda(?:r)?|coloca(?:r)?(?: (?:na|pra) (?:agenda|lista|semana|hoje))?|adiciona(?:r)?(?: (?:na|a) (?:lista|tarefa))?|tarefa|a fazer|to do|fazer(?= :)))\b\s*(?:[:,-]\s*)?/), marc = lem && /marc|agend/.test(lem[0]), cons0 = marc && /^\s*(?:marcar|agendar)/.test(lem[0]) && !D && !/\d ?h|\bas \d/.test(r.N);
      const h = hora(r); let t = limpaT((cons0 ? (/^\s*agendar/.test(lem[0]) ? 'Agendar ' : 'Marcar ') : '') + r.T.replace(/^[\s,]*(?:ir )?(?=\S)/, (x) => (/ir /.test(x) ? 'Ir ' : '')).trim()).replace(/^(?:uma?|o|a|que|de)\s+(?=\S)/i, ''); t = cap(t); if (D || h) t = cap(t.replace(/^(?:quero|vou|preciso|tenho que|tenho)\s+/i, ''));
      const evn = /\b(?:reuniao|consulta|dentista|aula|live|jantar|almoco|cafe|culto|celula|igreja|medic[oa]|ginecolog\w*|cabelo|unha|manicure|depilacao|viagem|show|festa|casamento|encontro|atendimento|paciente|mentoria|call|exame|passeio|cinema|formatura|batizado|entrevista|evento|curso|prova|vacina|massagem|terapia|treino|retorno|live|churrasco|chá|cha|sobrancelha|visita)\b/.test(r.N);
      if (t && (h || D?.f || D?.hj || lem || inf || (ctx.d && evn) || ctx.tar)) {
        const ok = h || lem || inf || evn || D?.f || (D?.hj && !past) || ctx.tar;
        if (ok) {
          if (h) { const cons = /\b(?:dentista|medic[oa]|ginecolog\w*|dermatolog\w*|exame|ultrassom|psicolog\w*|terapia|oftalmo\w*|endocrin\w*|vacina|consulta (?:com|medica|no|na))\b/.test(r.N) && !/\bpaciente\b/.test(r.N); return [{ k: 'ag', t: t + (h.fim ? ` (até ${h.fim[0]}h${h.fim[1] ? pad(h.fim[1]) : ''})` : ''), d: D?.noite && h.h < 12 ? d : d, h: D?.noite && h.h < 12 ? h.h + 12 : h.h, m: h.m, cons, rep: D?.rep, wd: D?.wd }]; }
          const A = { k: 'tarefa', t, d, w: D?.sem ? 'sem' : D?.mes ? 'mes' : 'dia', rep: D?.rep, wd: D?.wd }; if (/\b(?:urgente|prioridade|importante|sem falta)\b/.test(r.N)) { A.pri = 1; A.t = limpaT(A.t.replace(/[,(]?\s*(?:(?<=\s)[ée] )?(?:urgente|prioridade|importante|sem falta)\)?/gi, '')); } return [A];
        }
      }
    }
    const v = dinheiro(p.copy(), true); if (past && !v && !futuro && N0.split(' ').length > 2 && !/^(?:terminei|acabei|comecei|ganhei|comprei|paguei|gastei)\b/.test(N0)) return [{ k: 'dia', t: cap(p.t), d: dp }]; return [{ k: 'duvida', t: cap(p.t), v: v?.v || 0, d }];
  }
  function plano(N, C) { const w = toks(N); let b = null, z = 0; for (const x of C.plans) { const t = toks(x.name), h = t.filter((y) => w.some((k) => k.length > 3 && (k.slice(0, 5) === y.slice(0, 5) || (MUSC[k] && y.startsWith(MUSC[k]))))).length; if (h > z) { z = h; b = x; } } if (b) return b; const m = N.match(/\btreino ([a-e])\b/); return m ? C.plans.find((x) => new RegExp('\\btreino ' + m[1] + '\\b').test(nz(x.name))) : null; }

  function ler(txt, C) {
    C = { books: [], habits: [], meds: [], plans: [], goals: [], tasks: [], ex: [], bb: [], cat: {}, ...C }; let T = (txt || '').trim(); if (!T) return [];
    const n0 = nz(T).replace(/[.!]+$/, '');
    if (/^(?:desfaz(?:er)?|desfaca|volta|cancela(?:r)?|apaga(?:r)?|tira)(?: (?:isso|o ultimo|a ultima|esse|essa|ultimo lancamento|o que eu (?:lancei|escrevi)))?$/.test(n0)) return [{ k: 'undo' }];
    T = prep(T); const N = nz(T); let m;
    if (m = N.match(/^(?:(?:ops|ih|nao|na verdade|corrig\w+|errei|quis dizer|era|eram|foi|foram)[ ,:]*)+(?:(?:pra|para|o valor|valor|e|era|foi|sao|eram|foram)[ ]*)*(?:r\$ ?)?(\d[\d.,]*)(?: ?(?:reais|paginas?|litros?|kg|min))?\s*(?:,? ?nao \d[\d.,]*)?[.!]?$/)) return [{ k: 'fix', v: val(m[1].replace(/[.,]$/, '')) }];
    if (m = N.match(/^(?:abr(?:e|ir)|mostra(?:r)?|vai (?:pra|para)|ir (?:pra|para))(?: (?:a|o|as|os|minha|minhas|meu|meus|aba|pagina|de|da))* (\w+)\s*[.!]?$/)) { const v = { dinheiro: 'dinheiro', gastos: 'dinheiro', despesas: 'dinheiro', financas: 'dinheiro', leitura: 'leitura', livros: 'leitura', treino: 'treino', treinos: 'treino', saude: 'saude', ciclo: 'saude', habitos: 'habitos', metas: 'metas', sonhos: 'sonhos', biblia: 'biblia', devocional: 'fe', fe: 'fe', painel: 'painel', notas: 'notas', semana: 'semana', hoje: 'hoje', ano: 'ano' }[m[1]]; if (v) return [{ k: 'go', v }]; }
    const qn = pergunta(T, C); if (qn) return [qn];
    const ctx = { d: null, fin: null, tar: false }, out = [];
    const S = /\bdormi\b.*\d.*\b(?:acordei|levantei|ate|as)\b.*\d/.test(N) && !/\b(?:gastei|li|bebi|treinei|paguei)\b/.test(N) ? [T] : divide(T);
    for (const s of S) { ctx.nd = null; const r = um(s, C, ctx); r.forEach((x) => (x.src = s)); out.push(...r); const f = r.find((x) => x.k === 'fin'); ctx.fin = f ? f.io : null; ctx.tar = r.some((x) => x.k === 'tarefa'); if (ctx.nd) ctx.d = ctx.nd; else if (/\bhoje\b/.test(nz(s))) ctx.d = null; }
    for (let i = 0; i < out.length - 1; i++) { // junta pedaços que falam da mesma coisa
      const a = out[i], b = out[i + 1];
      if (b.k === 'fin' && b.io === 's' && b.t === 'Gasto' && /^(?:duvida|dia)$/.test(a.k) && !a.v) { b.c = cat(nz(a.t), C.cat) || b.c; b.t = cap(limpa(a.t.replace(/^(?:fui|passei|tomei|comi)(?: (?:no|na|ao|à|em|um|uma|o|a))?\s+/i, ''))) || b.t; b.src = a.src + ' e ' + b.src; out.splice(i--, 1); }
      else if (a.k === 'livro' && b.k === 'livro' && a.q && !a.to && b.to && !b.q && (!b.id || !a.id || a.id === b.id)) { out.splice(i, 2, { ...b, q: a.q, id: a.id || b.id, src: a.src + ' e ' + b.src }); i--; }
    }
    return out;
  }
  const api = { ler, CATS, CATE, toks, nz };
  if (typeof module !== 'undefined') module.exports = api; else window.MENTE = api;
})();
