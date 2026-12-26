/* Sudokumotor for sudokurs.no: finner neste logiske steg og forklarer det på norsk.
   Brukes både av hintknappen, av leksjonene og av kontrollskriptet. Ingen gjetting. */
(function (root) {
  const POP = m => { let n = 0; while (m) { m &= m - 1; n++; } return n; };
  const tall = m => { const a = []; for (let d = 1; d <= 9; d++) if (m >> (d - 1) & 1) a.push(d); return a; };
  const bit = d => 1 << (d - 1);
  const brett = {};

  function lag(n) {                       // n = 9 (bokser 3×3) eller 6 (bokser 3 brede, 2 høye)
    if (brett[n]) return brett[n];
    const bb = 3, bh = n / 3, N = n * n;
    const rad = i => Math.floor(i / n), kol = i => i % n;
    const boks = i => Math.floor(rad(i) / bh) * (n / bb) + Math.floor(kol(i) / bb);
    const enheter = [];
    for (const [type, f] of [["boks", boks], ["rad", rad], ["kolonne", kol]])
      for (let u = 0; u < n; u++) enheter.push({ type, nr: u + 1, ruter: [...Array(N).keys()].filter(i => f(i) === u) });
    const ser = [...Array(N).keys()].map(i => new Set([...Array(N).keys()].filter(j => j !== i && (rad(i) === rad(j) || kol(i) === kol(j) || boks(i) === boks(j)))));
    return brett[n] = { n, N, bb, bh, rad, kol, boks, enheter, ser, alle: (1 << n) - 1 };
  }

  /* Kandidatene i hver ledige rute. strek = kandidater som alt er strøket (bitmaske per rute). */
  function kandidater(n, g, strek) {
    const B = lag(n);
    return g.map((v, i) => {
      if (v) return 0;
      let m = B.alle;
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
    skjultPar(B, g, c) {
      return B.enheter.flatMap(e => {
        const plass = d => e.ruter.filter(i => c[i] & bit(d));
        const ds = [...Array(B.n)].map((_, i) => i + 1).filter(d => plass(d).length === 2);
        return komb(ds, 2).flatMap(([a, b]) => {
          const r = plass(a);
          if (r.join() !== plass(b).join()) return [];
          const s = stryk(c, r, B.alle & ~(bit(a) | bit(b)));
          return s.length ? [{ t: "skjultPar", enhet: e, ruter: r, tall: [a, b], stryk: s }] : [];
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
    }
  };
  const REKKE = [["siste", FINN.siste], ["skjultSingel", FINN.skjultSingel], ["nakenSingel", FINN.nakenSingel], ["laast", FINN.laast],
    ["nakentPar", FINN.naken(2, "nakentPar")], ["skjultPar", FINN.skjultPar], ["nakenTrippel", FINN.naken(3, "nakenTrippel")],
    ["xwing", FINN.xwing], ["xywing", FINN.xywing]];

  function alle(n, g, c, t) { return REKKE.find(r => r[0] === t)[1](lag(n), g, c); }
  function neste(n, g, c, tillatt) {
    for (const [t, f] of REKKE) { if (tillatt && !tillatt.includes(t)) continue; const s = f(lag(n), g, c); if (s.length) return s[0]; }
    return null;
  }

  const NAVN = { siste: "Siste ledige rute", skjultSingel: "Skjult singel", nakenSingel: "Naken singel", laast: "Låste kandidater", nakentPar: "Nakent par", skjultPar: "Skjult par", nakenTrippel: "Naken trippel", xwing: "X-wing", xywing: "XY-wing" };
  const og = a => a.length < 2 ? "" + a : a.slice(0, -1).join(", ") + " og " + a[a.length - 1];
  const navn = e => `${e.type} ${e.nr}`;
  const rute = (n, i) => { const B = lag(n); return `rad ${B.rad(i) + 1}, kolonne ${B.kol(i) + 1}`; };
  const best = { boks: "boksen", rad: "raden", kolonne: "kolonnen" };

  /* vink = et lite puff, tekst = hele forklaringen */
  function forklar(n, s) {
    const r = i => rute(n, i);
    switch (s.t) {
      case "siste": return { vink: `Se på ${navn(s.enhet)}. Der er det bare én ledig rute igjen.`, tekst: `I ${navn(s.enhet)} mangler bare ${s.sett[1]}. Tallet må stå i ${r(s.sett[0])}.` };
      case "skjultSingel": return { vink: `Se på ${navn(s.enhet)}. Hvor kan ${s.d} stå?`, tekst: `I ${navn(s.enhet)} er det bare én rute som kan ta ${s.d}: ${r(s.sett[0])}. Alle de andre ledige rutene ser en ${s.d} fra før${s.strokne ? ", eller har fått den strøket" : ""}.` };
      case "nakenSingel": return { vink: `Se på ruta i ${r(s.sett[0])}. Hvor mange tall er mulige der?`, tekst: `I ${r(s.sett[0])} er alle andre tall utelukket. Bare ${s.sett[1]} er igjen.` };
      case "laast": return { vink: `Se på ${s.d} i ${navn(s.enhet)}. Alle plassene ligger på linje.`, tekst: s.enhet.type === "boks"
        ? `I ${navn(s.enhet)} kan ${s.d} bare stå i ${navn(s.til)}. Da må ${best[s.til.type]} få sin ${s.d} der, og ${s.d} kan strykes fra resten av ${navn(s.til)}.`
        : `I ${navn(s.enhet)} kan ${s.d} bare stå innenfor ${navn(s.til)}. Da må boksen få sin ${s.d} der, og ${s.d} kan strykes fra de andre rutene i ${navn(s.til)}.` };
      case "nakentPar": return { vink: `Se på ${navn(s.enhet)}. To ruter har de samme to kandidatene.`, tekst: `I ${navn(s.enhet)} har to ruter bare ${og(s.tall)}. De to tallene må stå der, så de kan strykes fra resten av ${best[s.enhet.type]}.` };
      case "skjultPar": return { vink: `Se på ${navn(s.enhet)}. To tall har bare de samme to rutene å velge mellom.`, tekst: `I ${navn(s.enhet)} kan ${og(s.tall)} bare stå i de samme to rutene. Da er det ikke plass til noe annet der, og de andre kandidatene i de to rutene kan strykes.` };
      case "nakenTrippel": return { vink: `Se på ${navn(s.enhet)}. Tre ruter deler tre kandidater.`, tekst: `I ${navn(s.enhet)} har tre ruter til sammen bare ${og(s.tall)}. De tre tallene må stå der, så de kan strykes fra resten av ${best[s.enhet.type]}.` };
      case "xwing": return { vink: `Se bare på tallet ${s.d}, i ${og(s.linjer.map(navn))}.`, tekst: `I ${og(s.linjer.map(navn))} kan ${s.d} bare stå i ${og(s.tvers.map(navn))}. De fire rutene danner et rektangel. Uansett hvordan de fordeles, får begge ${s.tvers[0].type === "rad" ? "radene" : "kolonnene"} sin ${s.d} der, så ${s.d} kan strykes fra resten av dem.` };
      case "xywing": return { vink: `Se på ruta i ${r(s.midt)}. Den har to kandidater og ser to andre ruter med to kandidater.`, tekst: `Midtruta er ${r(s.midt)}. Uansett hvilket av de to tallene den får, må én av vingene, ${r(s.vinger[0])} eller ${r(s.vinger[1])}, bli ${s.z}. Ruter som ser begge vingene, kan derfor ikke være ${s.z}.` };
    }
  }

  root.Motor = { lag, kandidater, alle, neste, forklar, tall, bit, POP, og, navn, rute, NAVN, REKKE: REKKE.map(r => r[0]) };
  if (typeof module !== "undefined") module.exports = root.Motor;
})(typeof globalThis !== "undefined" ? globalThis : this);
