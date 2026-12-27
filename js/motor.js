/* Sudokumotor for sudokurs.no: finner neste logiske steg og forklarer det på norsk.
   Brukes både av hintknappen, av leksjonene og av kontrollskriptet. Ingen gjetting. */
(function (root) {
  const POP = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  const tall = m => { const a = []; for (let d = 1; d <= 9; d++) if (m >> (d - 1) & 1) a.push(d); return a; };
  const bit = d => 1 << (d - 1);
  const brett = {};

  /* Et brett: lag(9), lag(6) (bokser 3 brede, 2 høye), lag(4), eller en variant: lag({ n: 9, diagonal: true, bur: [{ sum, ruter }], ord: ["sol", …] }).
     Alle funksjonene her tar enten størrelsen eller et ferdig brett. */
  function lag(x) {
    if (typeof x === "object") return x.ser ? x : variant(x);
    if (brett[x]) return brett[x];
    const n = x, bb = n === 4 ? 2 : 3, bh = n / bb, N = n * n;
    const rad = i => Math.floor(i / n), kol = i => i % n;
    const boks = i => Math.floor(rad(i) / bh) * (n / bb) + Math.floor(kol(i) / bb);
    const enheter = [];
    for (const [type, f] of [["boks", boks], ["rad", rad], ["kolonne", kol]])
      for (let u = 0; u < n; u++) enheter.push({ type, nr: u + 1, ruter: [...Array(N).keys()].filter(i => f(i) === u) });
    return brett[n] = { n, N, bb, bh, rad, kol, boks, enheter, ser: syn(N, enheter), alle: (1 << n) - 1 };
  }
  const syn = (N, grupper) => { const ser = [...Array(N)].map(() => new Set()); for (const e of grupper) for (const i of e.ruter) for (const j of e.ruter) if (i !== j) ser[i].add(j); return ser; };
  function variant({ n, diagonal, bur, ord }) {
    const B = lag(n), enheter = B.enheter.slice(), rk = [...Array(n).keys()];
    if (diagonal) enheter.push({ type: "diagonal", nr: 1, ruter: rk.map(r => r * n + r) }, { type: "diagonal", nr: 2, ruter: rk.map(r => (n - 1 - r) * n + r).sort((a, b) => a - b) });
    return { ...B, enheter, diagonal: !!diagonal, bur, ord, burI: bur && B.ser.map((_, i) => bur.find(b => b.ruter.includes(i))), ser: diagonal || bur ? syn(B.N, [...enheter, ...(bur || [])]) : B.ser };
  }

  /* Killer: måtene å få en sum på med k ulike tall, som bitmasker */
  const summer = {};
  const sumAv = m => tall(m).reduce((a, b) => a + b, 0);
  function maater(k, sum, uten = 0) {
    if (!summer.alle) { summer.alle = {}; for (let m = 0; m < 512; m++) (summer.alle[POP(m) + "-" + sumAv(m)] ||= []).push(m); }
    return (summer.alle[k + "-" + sum] || []).filter(m => !(m & uten));
  }
  const rest = (b, g) => ({ ledige: b.ruter.filter(i => !g[i]), sum: b.sum - b.ruter.reduce((a, i) => a + g[i], 0), brukt: b.ruter.reduce((a, i) => g[i] ? a | bit(g[i]) : a, 0) });
  /* Hvilke kandidater kan brukes når rutene til sammen skal bli sum, og ruter som ser hverandre er ulike */
  function fordel(B, c, ruter, sum) {
    const mulig = ruter.map(() => 0), sett = new Set(), v = [];
    (function rec(k, igjen) {
      if (k === ruter.length) { if (!igjen) { v.forEach((d, j) => mulig[j] |= bit(d)); sett.add(v.slice().sort().join(" + ")); } return; }
      for (const d of tall(c[ruter[k]])) if (d <= igjen && !v.some((w, j) => w === d && B.ser[ruter[k]].has(ruter[j]))) { v.push(d); rec(k + 1, igjen - d); v.pop(); }
    })(0, sum);
    return { mulig, maater: [...sett] };
  }

  /* Kandidatene i hver ledige rute. strek = kandidater som alt er strøket (bitmaske per rute). */
  function kandidater(n, g, strek) {
    const B = lag(n);
    const iBur = B.bur && new Map(B.bur.map(b => { const { ledige, sum, brukt } = rest(b, g); return [b, maater(ledige.length, sum, brukt).reduce((a, m) => a | m, 0)]; }));
    return g.map((v, i) => {
      if (v) return 0;
      let m = B.burI?.[i] ? iBur.get(B.burI[i]) : B.alle;
      for (const j of B.ser[i]) if (g[j]) m &= ~bit(g[j]);
      return strek ? m & ~strek[i] : m;
    });
  }

  const komb = (a, k) => k === 0 ? [[]] : a.flatMap((x, i) => komb(a.slice(i + 1), k - 1).map(r => [x, ...r]));
  const stryk = (c, ruter, m) => ruter.filter(i => c[i] & m).map(i => [i, c[i] & m]);

  /* Hver finner gir en liste med steg: {t, ruter (mønsteret), d/tall, enhet, sett:[rute,tall] eller stryk:[[rute,maske]]} */
  const FINN = {
    siste(B, g, c) {
      return B.enheter.flatMap(e => { const l = e.ruter.filter(i => !g[i]); return l.length === 1 && POP(c[l[0]]) === 1 ? [{ t: "siste", enhet: e, ruter: l, sett: [l[0], tall(c[l[0]])[0]] }] : []; });
    },
    skjultSingel(B, g, c) {
      const ut = [];
      for (const e of B.enheter) for (let d = 1; d <= B.n; d++) {
        const p = e.ruter.filter(i => c[i] & bit(d));
        if (p.length === 1 && !e.ruter.some(i => g[i] === d)) ut.push({ t: "skjultSingel", enhet: e, d, ruter: p, sett: [p[0], d],
          strokne: e.ruter.some(i => !g[i] && !(c[i] & bit(d)) && ![...B.ser[i]].some(j => g[j] === d)) });
      }
      return ut;
    },
    nakenSingel(B, g, c) { return c.flatMap((m, i) => POP(m) === 1 ? [{ t: "nakenSingel", ruter: [i], sett: [i, tall(m)[0]] }] : []); },
    laast(B, g, c) {
      const ut = [];
      for (const e of B.enheter) for (let d = 1; d <= B.n; d++) {
        const p = e.ruter.filter(i => c[i] & bit(d));
        if (p.length < 2) continue;
        for (const til of B.enheter) {
          if ((e.type === "boks") === (til.type === "boks") || !p.every(i => til.ruter.includes(i))) continue;
          const s = stryk(c, til.ruter.filter(i => !e.ruter.includes(i)), bit(d));
          if (s.length) ut.push({ t: "laast", enhet: e, til, d, ruter: p, stryk: s });
        }
      }
      return ut;
    },
    naken(k, t) {
      return (B, g, c) => B.enheter.flatMap(e => {
        const l = e.ruter.filter(i => c[i] && POP(c[i]) >= 2 && POP(c[i]) <= k);
        return komb(l, k).flatMap(r => {
          const m = r.reduce((a, i) => a | c[i], 0);
          if (POP(m) !== k) return [];
          const s = stryk(c, e.ruter.filter(i => !r.includes(i)), m);
          return s.length ? [{ t, enhet: e, ruter: r, tall: tall(m), stryk: s }] : [];
        });
      });
    },
    skjult(k, t) {
      return (B, g, c) => B.enheter.flatMap(e => {
        const plass = d => e.ruter.filter(i => c[i] & bit(d));
        const ds = [...Array(B.n)].map((_, i) => i + 1).filter(d => { const l = plass(d).length; return l > 1 && l <= k; });
        return komb(ds, k).flatMap(l => {
          const r = [...new Set(l.flatMap(plass))].sort((a, b) => a - b);
          if (r.length !== k) return [];
          const s = stryk(c, r, B.alle & ~l.reduce((a, d) => a | bit(d), 0));
          return s.length ? [{ t, enhet: e, ruter: r, tall: l, stryk: s }] : [];
        });
      });
    },
    xwing(B, g, c) {
      const ut = [];
      for (let d = 1; d <= B.n; d++) for (const [fra, til] of [["rad", "kolonne"], ["kolonne", "rad"]]) {
        const pos = fra === "rad" ? B.kol : B.rad;
        const l = B.enheter.filter(e => e.type === fra).map(e => ({ e, p: e.ruter.filter(i => c[i] & bit(d)) })).filter(x => x.p.length === 2);
        for (const [a, b] of komb(l, 2)) {
          if (pos(a.p[0]) !== pos(b.p[0]) || pos(a.p[1]) !== pos(b.p[1])) continue;
          const tv = B.enheter.filter(e => e.type === til && (e.nr - 1 === pos(a.p[0]) || e.nr - 1 === pos(a.p[1])));
          const r = [...a.p, ...b.p], s = stryk(c, tv.flatMap(e => e.ruter).filter(i => !r.includes(i)), bit(d));
          if (s.length) ut.push({ t: "xwing", d, linjer: [a.e, b.e], tvers: tv, ruter: r, stryk: s });
        }
      }
      return ut;
    },
    xywing(B, g, c) {
      const to = c.flatMap((m, i) => POP(m) === 2 ? [i] : []), ut = [];
      for (const p of to) for (const [q, r] of komb(to.filter(i => B.ser[p].has(i)), 2)) {
        const z = c[q] & c[r];
        if (POP(z) !== 1 || c[p] & z || (c[q] | c[r]) !== (c[p] | z)) continue;
        const s = stryk(c, [...B.ser[q]].filter(i => i !== p && B.ser[r].has(i)), z);
        if (s.length) ut.push({ t: "xywing", midt: p, vinger: [q, r], z: tall(z)[0], ruter: [p, q, r], stryk: s });
      }
      return ut;
    },
    xyzwing(B, g, c) {
      const ut = [];
      c.forEach((m, p) => {
        if (POP(m) !== 3) return;
        for (const [q, r] of komb([...B.ser[p]].filter(i => POP(c[i]) === 2 && !(c[i] & ~m)), 2)) {
          const z = c[q] & c[r]; if (POP(z) !== 1) continue;
          const s = stryk(c, [...B.ser[p]].filter(i => i !== q && i !== r && B.ser[q].has(i) && B.ser[r].has(i)), z);
          if (s.length) ut.push({ t: "xyzwing", midt: p, vinger: [q, r], z: tall(z)[0], ruter: [p, q, r], stryk: s });
        }
      });
      return ut;
    },
    sverdfisk(B, g, c) {
      const ut = [];
      for (let d = 1; d <= B.n; d++) for (const [fra, til] of [["rad", "kolonne"], ["kolonne", "rad"]]) {
        const pos = fra === "rad" ? B.kol : B.rad;
        const l = B.enheter.filter(e => e.type === fra).map(e => ({ e, p: e.ruter.filter(i => c[i] & bit(d)) })).filter(x => x.p.length === 2 || x.p.length === 3);
        for (const tre of komb(l, 3)) {
          const r = tre.flatMap(x => x.p), t = new Set(r.map(pos)); if (t.size !== 3) continue;
          const tv = B.enheter.filter(e => e.type === til && t.has(e.nr - 1)), s = stryk(c, tv.flatMap(e => e.ruter).filter(i => !r.includes(i)), bit(d));
          if (s.length) ut.push({ t: "sverdfisk", d, linjer: tre.map(x => x.e), tvers: tv, ruter: r, stryk: s });
        }
      }
      return ut;
    },
    /* Enkel fargelegging: kjeder av enheter der tallet bare har to plasser. fargeA og fargeB er de to fargene. */
    farge(B, g, c) {
      const ut = [];
      for (let d = 1; d <= B.n; d++) {
        const lenker = B.enheter.map(e => e.ruter.filter(i => c[i] & bit(d))).filter(p => p.length === 2), f = {};
        for (const [start] of lenker) {
          if (f[start]) continue;
          f[start] = 1; const ko = [start];
          for (const i of ko) for (const l of lenker) if (l.includes(i)) { const j = l[0] === i ? l[1] : l[0]; if (!f[j]) { f[j] = -f[i]; ko.push(j); } }
          if (ko.length < 3) continue;
          const farger = [1, -1].map(x => ko.filter(i => f[i] === x));
          const felle = stryk(c, [...Array(B.N).keys()].filter(i => !ko.includes(i) && farger.every(F => F.some(j => B.ser[i].has(j)))), bit(d));
          if (felle.length) ut.push({ t: "farge", d, ruter: ko, fargeA: farger[0], fargeB: farger[1], stryk: felle });
          for (const [F, G] of [farger, farger.slice().reverse()]) { const par = komb(F, 2).find(([a, b]) => B.ser[a].has(b)); if (par) ut.push({ t: "farge", d, ruter: ko, fargeA: G, fargeB: F, brudd: par, stryk: stryk(c, F, bit(d)) }); }
        }
      }
      return ut;
    },
    /* Varianter: alle plassene til et tall i en enhet, eller i et bur som må ha tallet, sees av en rute utenfor */
    felles(B, g, c) {
      if (!B.diagonal && !B.bur) return [];
      const ut = [], prov = (kilde, ruter, d) => { const p = ruter.filter(i => c[i] & bit(d)); if (p.length < 2) return;
        const s = stryk(c, [...B.ser[p[0]]].filter(i => !ruter.includes(i) && p.every(j => B.ser[j].has(i))), bit(d)); if (s.length) ut.push({ t: "felles", ...kilde, d, ruter: p, stryk: s }); };
      for (const e of B.enheter) for (let d = 1; d <= B.n; d++) prov({ enhet: e }, e.ruter, d);
      for (const b of B.bur || []) { const { ledige, sum } = rest(b, g); if (ledige.length < 2) continue;
        const m = fordel(B, c, ledige, sum).maater; for (let d = 1; d <= B.n; d++) if (m.length && m.every(x => x.includes(d))) prov({ bur: b }, ledige, d); }
      return ut;
    },
    burrest(B, g, c) {
      return (B.bur || []).flatMap(b => { const { ledige, sum } = rest(b, g); return ledige.length === 1 && c[ledige[0]] & bit(sum) ? [{ t: "burrest", bur: b, ruter: ledige, sett: [ledige[0], sum] }] : []; });
    },
    bursum(B, g, c) {
      return (B.bur || []).flatMap(b => {
        const { ledige, sum } = rest(b, g); if (ledige.length < 2) return [];
        const f = fordel(B, c, ledige, sum), s = ledige.flatMap((i, k) => c[i] & ~f.mulig[k] ? [[i, c[i] & ~f.mulig[k]]] : []);
        return s.length && f.maater.length ? [{ t: "bursum", bur: b, ruter: ledige, igjen: sum, maater: f.maater, stryk: s }] : [];
      });
    },
    /* 45-regelen: hver rad, kolonne og boks blir 45. inne: ruter burene inni ikke dekker. ute: ruter som stikker ut av området. */
    regel45(ett) {
      return (B, g, c) => {
        if (!B.bur) return [];
        const omr = B.enheter.filter(e => e.type !== "diagonal").map(e => ({ type: e.type, fra: e.nr, til: e.nr, ruter: e.ruter }));
        for (const type of ["rad", "kolonne"]) for (let k = 2; k <= 4; k++) for (let a = 1; a + k - 1 <= B.n; a++)
          omr.push({ type, fra: a, til: a + k - 1, ruter: B.enheter.filter(e => e.type === type && e.nr >= a && e.nr < a + k).flatMap(e => e.ruter) });
        const bo = B.enheter.filter(e => e.type === "boks");
        for (const a of bo) for (const b of bo) if (b.nr - a.nr === 3 || b.nr - a.nr === 1 && a.nr % 3) omr.push({ type: "boks", fra: a.nr, til: b.nr, ruter: [...a.ruter, ...b.ruter] });
        const ut = [];
        for (const o of omr) {
          const har = new Set(o.ruter), hel = 5 * o.ruter.length, inni = B.bur.filter(b => b.ruter.every(i => har.has(i))), rorer = B.bur.filter(b => b.ruter.some(i => har.has(i)));
          const dekket = new Set(inni.flatMap(b => b.ruter)), S = l => l.reduce((a, b) => a + b.sum, 0);
          for (const [hvor, burene, celler, sum] of [["inne", inni, o.ruter.filter(i => !dekket.has(i)), hel - S(inni)], ["ute", rorer, rorer.flatMap(b => b.ruter).filter(i => !har.has(i)), S(rorer) - hel]]) {
            if (hvor === "inne" ? !inni.length : rorer.flatMap(b => b.ruter).filter(i => har.has(i)).length !== o.ruter.length) continue;
            const l = celler.filter(i => !g[i]), igjen = sum - celler.reduce((a, i) => a + g[i], 0), felt = { t: "regel45", omraade: o, hvor, bursummer: S(burene), sum, igjen, celler, ruter: l };
            if (ett) { if (l.length === 1 && igjen >= 1 && igjen <= 9 && c[l[0]] & bit(igjen)) ut.push({ ...felt, sett: [l[0], igjen] }); }
            else if (l.length > 1 && l.length < 4) { const f = fordel(B, c, l, igjen), s = l.flatMap((i, k) => c[i] & ~f.mulig[k] ? [[i, c[i] & ~f.mulig[k]]] : []); if (f.maater.length && s.length) ut.push({ ...felt, stryk: s }); }
          }
        }
        return ut.sort((a, b) => a.celler.length - b.celler.length || a.omraade.ruter.length - b.omraade.ruter.length);
      };
    }
  };
  const REKKE = [["siste", FINN.siste], ["burrest", FINN.burrest], ["skjultSingel", FINN.skjultSingel], ["nakenSingel", FINN.nakenSingel], ["regel45", FINN.regel45(true)], ["bursum", FINN.bursum],
    ["laast", FINN.laast], ["felles", FINN.felles], ["regel45stryk", FINN.regel45(false)],
    ["nakentPar", FINN.naken(2, "nakentPar")], ["skjultPar", FINN.skjult(2, "skjultPar")], ["nakenTrippel", FINN.naken(3, "nakenTrippel")], ["skjultTrippel", FINN.skjult(3, "skjultTrippel")],
    ["xwing", FINN.xwing], ["xywing", FINN.xywing], ["xyzwing", FINN.xyzwing], ["sverdfisk", FINN.sverdfisk], ["farge", FINN.farge]];

  function alle(n, g, c, t) { return REKKE.find(r => r[0] === t)[1](lag(n), g, c); }
  function neste(n, g, c, tillatt) {
    for (const [t, f] of REKKE) { if (tillatt && !tillatt.includes(t)) continue; const s = f(lag(n), g, c); if (s.length) return s[0]; }
    return null;
  }

  const NAVN = { siste: "Siste ledige rute", skjultSingel: "Skjult singel", nakenSingel: "Naken singel", laast: "Låste kandidater", nakentPar: "Nakent par", skjultPar: "Skjult par", nakenTrippel: "Naken trippel", skjultTrippel: "Skjult trippel", xwing: "X-wing", xywing: "XY-wing", xyzwing: "XYZ-wing", sverdfisk: "Sverdfisk", farge: "Enkel fargelegging", felles: "Rute som ser alle plassene", burrest: "Siste rute i buret", bursum: "Mulige summer", regel45: "45-regelen" };
  const stor = s => s[0].toUpperCase() + s.slice(1);
  const og = a => a.length < 2 ? "" + a : a.slice(0, -1).join(", ") + " og " + a[a.length - 1];
  const navn = e => e.type === "diagonal" ? `diagonalen ${e.nr === 1 ? "ned" : "opp"} mot høyre` : `${e.type} ${e.nr}`;
  const omrnavn = o => o.fra === o.til ? `${o.type} ${o.fra}` : `${o.type} ${o.fra} ${o.til - o.fra === 1 || o.type === "boks" ? "og" : "til"} ${o.til}`;
  const rute = (n, i) => { const B = lag(n); return `rad ${B.rad(i) + 1}, kolonne ${B.kol(i) + 1}`; };
  const best = { boks: "boksen", rad: "raden", kolonne: "kolonnen", diagonal: "diagonalen" };

  /* vink = et lite puff, tekst = hele forklaringen */
  const paa = t => t.replace(/\b([Ii]) (?=diagonalen (ned|opp))/g, (_, i) => i === "I" ? "På " : "på ");      // vi sier «på diagonalen»
  const forklar = (n, s) => { const f = tekster(n, s); return { vink: paa(f.vink), tekst: paa(f.tekst) }; };
  function tekster(n, s) {
    const r = i => rute(n, i), B = lag(n);
    if (B.n === 4 && s.sett) {                      // de minste: korte setninger, og navnet på bildet i stedet for tallet
      const T = B.ord ? B.ord[s.sett[1] - 1] : s.sett[1], x = T => stor("" + T);
      if (s.t === "siste") return { vink: `Se på ${navn(s.enhet)}. Hva mangler der?`, tekst: `${x(T)} mangler i ${navn(s.enhet)}. Sett ${T} i ruta med rød ramme.` };
      if (s.t === "skjultSingel") return { vink: `Se på ${navn(s.enhet)}. Hvor kan ${T} stå?`, tekst: `Bare ruta med rød ramme kan ha ${T}. De andre rutene i ${navn(s.enhet)} er opptatt eller sperret.` };
      return { vink: "Se på den gule ruta. Hva kan stå der?", tekst: `De tre andre er brukt i raden, kolonnen og boksen. Da må det være ${T} i ruta med rød ramme.` };
    }
    switch (s.t) {
      case "siste": return { vink: `Se på ${navn(s.enhet)}. Der er det bare én ledig rute igjen.`, tekst: `I ${navn(s.enhet)} mangler bare ${s.sett[1]}. Tallet må stå i ${r(s.sett[0])}.` };
      case "skjultSingel": return { vink: `Se på ${navn(s.enhet)}. Hvor kan ${s.d} stå?`, tekst: `I ${navn(s.enhet)} er det bare én rute som kan ta ${s.d}: ${r(s.sett[0])}. Alle de andre ledige rutene ser en ${s.d} fra før${s.strokne ? B.bur ? ", eller har et bur der tallet ikke passer" : ", eller har fått den strøket" : ""}.` };
      case "nakenSingel": return { vink: `Se på ruta i ${r(s.sett[0])}. Hvor mange tall er mulige der?`, tekst: B.bur ? `Ta med både rad, kolonne, boks og buret, som skal bli ${B.burI[s.sett[0]].sum}. Da er bare ${s.sett[1]} mulig i ${r(s.sett[0])}.` : `I ${r(s.sett[0])} er alle andre tall utelukket. Bare ${s.sett[1]} er igjen.` };
      case "burrest": return { vink: `Se på buret med sum ${s.bur.sum} ved ${r(s.bur.ruter[0])}. ${s.bur.ruter.length === 1 ? "Det har bare én rute." : "Der er det bare én ledig rute igjen."}`, tekst: s.bur.ruter.length === 1 ? `Buret har bare én rute, så summen er svaret. ${s.sett[1]} må stå i ${r(s.sett[0])}.` : `Buret skal bli ${s.bur.sum}. De andre tallene blir ${s.bur.sum - s.sett[1]} til sammen, så ${s.sett[1]} må stå i ${r(s.sett[0])}.` };
      case "bursum": return { vink: `Se på buret med sum ${s.bur.sum} ved ${r(s.bur.ruter[0])}. Hvilke tall kan gi den summen?`, tekst: `De ledige rutene i buret skal bli ${s.igjen} til sammen. ${s.maater.length === 1 ? `Eneste mulighet er ${s.maater[0]}.` : s.maater.length < 5 ? `Mulighetene er ${og(s.maater)}.` : `Det finnes ${s.maater.length} måter å få det til på.`} Kandidater som ikke passer med ${s.maater.length === 1 ? "den" : "noen av dem"}, kan strykes.` };
      case "felles": return { vink: `Se på ${s.d} i ${s.bur ? `buret med sum ${s.bur.sum} ved ${r(s.bur.ruter[0])}` : navn(s.enhet)}. Hvilke ruter ser alle plassene?`, tekst: `${s.bur ? `Buret med sum ${s.bur.sum} må ha ${s.d}, og` : `I ${navn(s.enhet)} må ${s.d} stå i en av de gule rutene, og`} ${s.stryk.length === 1 ? "ruta" : "rutene"} med rød ramme ser alle de plassene. Derfor kan ${s.d} strykes der.` };
      case "regel45": { const o = s.omraade, N = omrnavn(o), hel = s.hvor === "inne" ? s.bursummer + s.sum : s.bursummer - s.sum, naa = s.sum !== s.igjen ? ` Trekker du fra tallene som alt er satt inn, er det ${s.igjen} igjen.` : "";
        return { vink: `Se på ${N}. ${o.fra === o.til ? `Alle tallene i ${best[o.type]}` : "Alle tallene der"} blir ${hel} til sammen.`, tekst: (s.hvor === "inne" ? `Burene som ligger helt inne i ${N}, blir ${s.bursummer}. ${s.celler.length === 1 ? "Ruta" : "Rutene"} som er til overs, må da bli ${hel} − ${s.bursummer} = ${s.sum}.` : `Burene som har ruter i ${N}, blir ${s.bursummer}. ${s.celler.length === 1 ? "Ruta" : "Rutene"} som stikker utenfor, må da bli ${s.bursummer} − ${hel} = ${s.sum}.`) + naa + (s.sett ? ` Da må ${s.sett[1]} stå i ${r(s.sett[0])}.` : " Kandidater som ikke kan gi den summen, kan strykes.") }; }
      case "xyzwing": return { vink: `Se på ruta i ${r(s.midt)}. Den har tre kandidater og ser to ruter med to av dem.`, tekst: `Midtruta er ${r(s.midt)}, og vingene er ${r(s.vinger[0])} og ${r(s.vinger[1])}. En av de tre rutene må bli ${s.z}. Ruter som ser alle tre, kan derfor ikke være ${s.z}.` };
      case "sverdfisk": { const l = s.linjer[0].type === "rad" ? ["radene", "kolonnene"] : ["kolonnene", "radene"]; return { vink: `Se på ${s.d} i ${og(s.linjer.map(navn))}.`, tekst: `I ${og(s.linjer.map(navn))} kan ${s.d} bare stå i de samme tre ${l[1]}: ${og(s.tvers.map(navn))}. De tre ${l[0]} bruker opp ${s.d} i alle tre, så ${s.d} kan strykes fra resten av dem.` }; }
      case "farge": return { vink: `Følg ${s.d}. Let etter rader, kolonner og bokser der ${s.d} bare har to plasser, og gi dem annenhver farge.`, tekst: s.brudd
        ? `Rutene er fargelagt annenhver gang, så enten er alle de gule ${s.d}, eller alle de blå. To blå ruter, ${og(s.brudd.map(r))}, ser hverandre og kan ikke begge være ${s.d}. Da er de blå feil, og ${s.d} kan strykes der.`
        : `Rutene er fargelagt annenhver gang, så enten er alle de gule ${s.d}, eller alle de blå. ${s.stryk.length === 1 ? "Ruta" : "Rutene"} med rød ramme ser begge farger og kan derfor ikke være ${s.d}.` };
      case "laast": return { vink: `Se på ${s.d} i ${navn(s.enhet)}. Alle plassene ligger på linje.`, tekst: s.enhet.type === "boks"
        ? `I ${navn(s.enhet)} kan ${s.d} bare stå i ${navn(s.til)}. Da må ${best[s.til.type]} få sin ${s.d} der, og ${s.d} kan strykes fra resten av ${navn(s.til)}.`
        : `I ${navn(s.enhet)} kan ${s.d} bare stå innenfor ${navn(s.til)}. Da må boksen få sin ${s.d} der, og ${s.d} kan strykes fra de andre rutene i ${navn(s.til)}.` };
      case "nakentPar": return { vink: `Se på ${navn(s.enhet)}. To ruter har de samme to kandidatene.`, tekst: `I ${navn(s.enhet)} har to ruter bare ${og(s.tall)}. De to tallene må stå der, så de kan strykes fra resten av ${best[s.enhet.type]}.` };
      case "skjultPar": return { vink: `Se på ${navn(s.enhet)}. To tall har bare de samme to rutene å velge mellom.`, tekst: `I ${navn(s.enhet)} kan ${og(s.tall)} bare stå i de samme to rutene. Da er det ikke plass til noe annet der, og de andre kandidatene i de to rutene kan strykes.` };
      case "nakenTrippel": return { vink: `Se på ${navn(s.enhet)}. Tre ruter deler tre kandidater.`, tekst: `I ${navn(s.enhet)} har tre ruter til sammen bare ${og(s.tall)}. De tre tallene må stå der, så de kan strykes fra resten av ${best[s.enhet.type]}.` };
      case "skjultTrippel": return { vink: `Se på ${navn(s.enhet)}. Tre tall har bare de samme tre rutene å velge mellom.`, tekst: `I ${navn(s.enhet)} kan ${og(s.tall)} bare stå i de samme tre rutene. Da er det ikke plass til noe annet der, og de andre kandidatene i de tre rutene kan strykes.` };
      case "xwing": return { vink: `Se bare på tallet ${s.d}, i ${og(s.linjer.map(navn))}.`, tekst: `I ${og(s.linjer.map(navn))} kan ${s.d} bare stå i ${og(s.tvers.map(navn))}. De fire rutene danner et rektangel. Uansett hvordan de fordeles, får begge ${s.tvers[0].type === "rad" ? "radene" : "kolonnene"} sin ${s.d} der, så ${s.d} kan strykes fra resten av dem.` };
      case "xywing": return { vink: `Se på ruta i ${r(s.midt)}. Den har to kandidater og ser to andre ruter med to kandidater.`, tekst: `Midtruta er ${r(s.midt)}. Uansett hvilket av de to tallene den får, må én av vingene, ${r(s.vinger[0])} eller ${r(s.vinger[1])}, bli ${s.z}. Ruter som ser begge vingene, kan derfor ikke være ${s.z}.` };
    }
  }

  root.Motor = { lag, kandidater, alle, neste, forklar, tall, bit, POP, og, navn, rute, NAVN, paa, maater, omrnavn, REKKE: REKKE.map(r => r[0]) };
  if (typeof module !== "undefined") module.exports = root.Motor;
})(typeof globalThis !== "undefined" ? globalThis : this);
