/* sudokurs.no – visning: forside, kurs, leksjoner, oppgaver, butikk. Alt lagres i nettleseren til brukeren. */
{
const M = Motor, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ut = $("#innhold"), NOKKEL = "sudokurs.v1";
let lager = {};
try { lager = JSON.parse(localStorage.getItem(NOKKEL) || "{}") || {}; } catch (e) {}
for (const k of ["leksjoner", "lost", "spill", "kurv", "bok", "merket", "stat", "topp"]) if (!lager[k] || typeof lager[k] !== "object") lager[k] = {};
for (const n in lager.aar || {}) lager.merket["aar:" + n] = 1;      // dager merket før oversiktene ble felles for alle bøkene
delete lager.aar;
const lagre = () => { try { localStorage.setItem(NOKKEL, JSON.stringify(lager)); } catch (e) {} };
/* Et brett til skjermen. x: { n, diagonal, bur, sett }. sett er navnet på en bildeserie i BILDER, der bilde 1 står for tallet 1. */
const lagBrett = ({ n = 9, diagonal, bur, sett }) => { const S = sett && BILDER[sett]; const B = M.lag(diagonal || bur || S ? { n, diagonal, bur, ord: S && S.map(b => b.navn) } : n); return S ? { ...B, bilder: S.map(b => b.svg) } : B; };
const T = (B, d) => B.ord ? B.ord[d - 1] : d, tegnet = (B, d) => B.bilder ? `<span class="bilde">${B.bilder[d - 1]}</span>` : d;
const taster = B => [...Array(B.n)].map((_, i) => `<button type="button" data-d="${i + 1}" aria-pressed="false"${B.ord ? ` aria-label="${B.ord[i]}"` : ""}>${tegnet(B, i + 1)}</button>`).join("");
const klasse = n => ({ 6: "seks", 4: "fire" })[n] || "";
let LN = M.lag(9);      // brettet i leksjonen som vises: 9 x 9, 6 x 6 for Junior, 4 x 4 for de minste, eller en variant
const og = M.og, rute = i => M.rute(LN, i), stor = s => s[0].toUpperCase() + s.slice(1);
const enhet = (n, e) => M.lag(n).enheter.find(x => x.type === e.type && x.nr === e.nr).ruter;
const best = { boks: "boksen", rad: "raden", kolonne: "kolonnen", diagonal: "diagonalen" };

/* ---------- Rutenettet ---------- */
/* v: {g: tall, gitt: tall fra start, kand: masker, strek: masker som vises overstrøket, merk: {rute: "klasser"}} */
function Rutenett(brett, trykk) {
  const B0 = M.lag(brett), n = B0.n, B = { ...B0, plass: { 4: [2, 3, 0, 1], 6: [3, 4, 5, 0, 1, 2], 9: [6, 7, 8, 3, 4, 5, 0, 1, 2] }[n] }, el = document.createElement("div");   // plass: 1 nede til venstre, som på talltastaturet
  el.className = "brett " + klasse(n) + (B.bur ? " killer" : ""); el.style.setProperty("--n", n); el.setAttribute("role", "group"); el.setAttribute("aria-label", B.bur ? "Killer-sudoku" : B.diagonal ? "Diagonal-sudoku" : "Sudoku");
  const fast = Array(B.N).fill("");        // det som ligger fast i ruta: diagonalstrek, og burkant med sum
  if (B.diagonal) B.enheter.filter(e => e.type === "diagonal").forEach(e => e.ruter.forEach(i => fast[i] += `<span class="dia d${e.nr}"></span>`));
  for (const b of B.bur || []) { const har = new Set(b.ruter), f = Math.min(...b.ruter);
    for (const i of b.ruter) { const k = [i < n || !har.has(i - n), i % n === n - 1 || !har.has(i + 1), !har.has(i + n), i % n === 0 || !har.has(i - 1)];
      fast[i] += `<span class="bur ${k.map((x, j) => x ? "ohnv"[j] : "").join(" ")}"></span>${i === f ? `<b class="sum">${b.sum}</b>` : ""}`; } }
  const sist = [];
  const kn = [...Array(B.N).keys()].map(i => {
    const b = document.createElement("button"), r = B.rad(i), k = B.kol(i);
    b.type = "button"; b.tabIndex = i ? -1 : 0;
    b.dataset.k = [(k + 1) % B.bb === 0 && k + 1 < n && "th", (r + 1) % B.bh === 0 && r + 1 < n && "tb", k + 1 === n && "hk", r + 1 === n && "bk"].filter(Boolean).join(" ");
    b.onclick = () => { fokus(i, false); trykk && trykk(i); };
    el.append(b); return b;
  });
  const fokus = (i, flytt = true) => { kn.forEach((b, j) => b.tabIndex = j === i ? 0 : -1); if (flytt) kn[i].focus(); };
  el.addEventListener("keydown", e => {
    const i = kn.indexOf(document.activeElement), d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (i < 0 || !d) return; e.preventDefault();
    const j = i + d; if (j < 0 || j >= B.N || Math.abs(d) === 1 && B.rad(j) !== B.rad(i)) return;
    fokus(j); el.dispatchEvent(new CustomEvent("flytt", { detail: j }));
  });
  function tegn({ g, gitt, kand, strek = {}, merk = {} }) {
    const alle = kand && !gitt ? kand.reduce((a, m) => a | m, 0) : 0, ettTall = M.POP(alle) === 1;   // bare ett tall vises: gjør det større
    kn.forEach((b, i) => {
      const v = g[i], m = kand ? kand[i] : 0, s = strek[i] || 0, bu = B.burI?.[i];
      b.className = b.dataset.k + (gitt && v && !gitt[i] ? " egen" : "") + " " + (merk[i] || "");
      const inn = fast[i] + (v ? "" + tegnet(B, v) : m && ettTall ? `<u${s ? ' class="vekk"' : ""}>${M.tall(m)[0]}</u>` : m ? `<span class="kand">${B.plass.map(d => `<i${s >> d & 1 ? ' class="vekk"' : ""}>${m >> d & 1 ? d + 1 : ""}</i>`).join("")}</span>` : "");
      if (sist[i] !== inn) b.innerHTML = sist[i] = inn;
      const kl = merk[i] || "";
      b.setAttribute("aria-label", `Rad ${B.rad(i) + 1}, kolonne ${B.kol(i) + 1}: ${v ? T(B, v) : m ? "kandidater " + og(M.tall(m)) : "tom"}${bu ? `, bur med sum ${bu.sum}` : ""}${/valgt/.test(kl) ? ", valgt" : ""}${/mal/.test(kl) ? ", markert" : ""}`);
    });
  }
  return { el, tegn, fokus };
}
const legg = (o, ruter, k) => { for (const i of ruter) o[i] = (o[i] ? o[i] + " " : "") + k; return o; };

/* ---------- Eksempler: gjør om et kontrollert eksempel til forklaringssteg og oppgaver ---------- */
function data(x) {
  LN = lagBrett({ ...x, n: Math.sqrt(x.g.length) });
  const g = [...x.g].map(Number), st = g.map((_, i) => x.k[i] || 0), s = x.s;
  const c = M.kandidater(LN, g, st), kun = ruter => { const t = new Set(ruter); return c.map((m, i) => t.has(i) ? m : 0); };
  const kunTall = d => c.map(m => m & M.bit(d)), B = LN;
  const E = s.enhet && enhet(LN, s.enhet), str = Object.fromEntries(s.stryk || []);
  return { g, c, s, kun, kunTall, B, E, str, mister: (s.stryk || []).map(a => a[0]) };
}
/* Hvem sperrer: for hver sperret rute i enheten, ett tall d den ser */
function sperrer(D) {
  const { g, s, E, B } = D, ledige = E.filter(i => !g[i] && i !== s.sett[0]), sp = new Set();
  for (const i of ledige) { const kilder = [...B.ser[i]].filter(j => g[j] === s.d); if (!kilder.some(j => sp.has(j)) && kilder.length) sp.add(kilder[0]); }
  return { ledige, sp: [...sp] };
}
const etter = (D, i, v) => { const g = D.g.slice(); g[i] = v; return g; };

const vis = (B, l) => og(l.map(d => T(B, d)));
/* De minste, 4 x 4: korte setninger som en voksen kan lese høyt, med bildenavn eller tall */
function forklarBarn(D) {
  const { g, s, E, B } = D, [i, v] = s.sett, t = T(B, v), e = s.enhet && M.navn(s.enhet), ferdig = { t: "Ferdig", g: etter(D, i, v), tekst: `${stor("" + t)} skal stå der.`, merk: legg({}, [i], "svar") };
  if (s.t === "siste") return [
    { t: `Se på ${best[s.enhet.type]}`, g, tekst: `${{ rad: "En rad går bortover", kolonne: "En kolonne går nedover", boks: "En boks er fire ruter med tykk strek rundt" }[s.enhet.type]}. I ${e} er én rute tom.`, merk: legg(legg({}, E, "enh"), [i], "mal") },
    { t: B.ord ? "Hvilket bilde mangler?" : "Hvilket tall mangler?", g, tekst: `Vi ser ${vis(B, E.map(j => g[j]).filter(Boolean).sort())}. Da mangler ${t}.`, merk: legg(legg({}, E, "enh"), [i], "mal") }, ferdig];
  if (s.t === "skjultSingel") { const { sp, ledige } = sperrer(D); return [
    { t: `Hvor skal ${t} stå?`, g, tekst: `Vi leter etter plassen til ${t} i ${e}.`, merk: legg({}, E, "enh") },
    { t: `Finn ${t} andre steder`, g, tekst: `Det er ${t} i de mørke rutene. Samme ${B.ord ? "bilde" : "tall"} kan ikke stå to ganger i en rad eller kolonne.`, merk: legg(legg({}, E, "enh"), sp, "sperr") },
    { t: "Kryss ut", g, tekst: "Rutene med kryss er sperret. Bare én rute er igjen.", merk: legg(legg(legg(legg({}, E, "enh"), sp, "sperr"), ledige, "kryss"), [i], "mal") }, ferdig]; }
  const del = type => enhet(B, { type, nr: B[{ kolonne: "kol" }[type] || type](i) + 1 }), u = [], sett = new Set();
  for (const type of ["rad", "kolonne", "boks"]) { const r = del(type), h = [...new Set(r.map(j => g[j]).filter(Boolean))].sort(); if (!h.length) continue; h.forEach(d => sett.add(d));
    u.push({ t: stor(best[type]), g, tekst: `${stor(best[type])} har ${vis(B, h)}. ${sett.size === 3 ? `Nå er ${vis(B, [...sett].sort())} brukt.` : ""}`, merk: legg(legg({}, r, "enh"), [i], "mal") }); if (sett.size === 3) break; }
  return [...u, ferdig];
}
function oppgaveBarn(D) {
  const { g, s, E, B } = D, [i, v] = s.sett, t = T(B, v), e = s.enhet && M.navn(s.enhet), hva = B.ord ? "bilde" : "tall";
  if (s.t === "siste") return [{ type: "siffer", fasit: [v], rute: i, g, merk: legg(legg({}, E, "enh"), [i], "mal"), sp: `Hvilket ${hva} mangler i ${e}?`, vink: `Vi ser ${vis(B, E.map(j => g[j]).filter(Boolean).sort())}. Hva er det vi ikke ser?`, bra: `Riktig. ${stor("" + t)} manglet.` }];
  if (s.t === "skjultSingel") { const { sp } = sperrer(D); return [{ type: "ruter", fasit: [i], sett: v, g, merk: legg({}, E, "enh"), sp: `Hvor skal ${t} stå i ${e}? Trykk på ruta.`, vink: `De mørke rutene har ${t} fra før.`, vinkMerk: legg({}, sp, "sperr"), bra: `Riktig. Der skal ${t} stå.`,
    hvorfor: j => !E.includes(j) ? "Den ruta er utenfor det gule feltet." : g[j] ? "Den ruta er opptatt. Trykk på en tom rute." : `Den ruta har ${t} i samme rad eller kolonne fra før.` }]; }
  return [{ type: "siffer", fasit: [v], rute: i, g, merk: legg(legg({}, [...B.ser[i]], "enh"), [i], "mal"), sp: "Hva skal stå i ruta med rød ramme?", vink: `Se på alle de gule rutene. Hvilket ${hva} mangler?`, bra: `Riktig. ${stor("" + t)} skal stå der.` }];
}

function forklaring(x) {
  const D = data(x), { g, s, E, c, kun, kunTall, str, mister, B } = D, f = ["feil", "kand", "burtall"].includes(s.t) ? null : M.forklar(LN, s).tekst;
  if (B.n === 4) return forklarBarn(D);
  switch (s.t) {
    case "feil": { const [a, b] = s.ruter; return [
      { t: "En rad", g, tekst: "Her er rad 2 markert. Hvert tall fra 1 til 9 skal stå én gang i raden.", merk: legg({}, enhet(LN, { type: "rad", nr: 2 }), "enh") },
      { t: "En kolonne", g, tekst: "Det samme gjelder hver kolonne. Her er kolonne 5.", merk: legg({}, enhet(LN, { type: "kolonne", nr: 5 }), "enh") },
      { t: "En boks", g, tekst: "Og det gjelder hver boks på tre ganger tre ruter. De tykke strekene viser boksene. Dette er boks 5, i midten.", merk: legg({}, enhet(LN, { type: "boks", nr: 5 }), "enh") },
      { t: "Finn feilen", g, tekst: `Her har noen gjort en feil. Tallet ${s.d} står to ganger i ${M.navn(s.enhet)}. Én av dem må være feil.`, merk: legg(legg({}, E.filter(i => i !== a && i !== b), "enh"), [a, b], "feil") }]; }
    case "siste": { const har = E.map(i => g[i]).filter(Boolean).sort(); return [
      { t: "Se på enheten", g, tekst: `I ${M.navn(s.enhet)} er det bare én ledig rute.`, merk: legg(legg({}, E, "enh"), s.ruter, "mal") },
      { t: "Tell", g, tekst: `Tallene ${og(har)} står der. Da mangler ${s.sett[1]}.`, merk: legg(legg({}, E, "enh"), s.ruter, "mal") },
      { t: "Fyll inn", g: etter(D, ...s.sett), tekst: f, merk: legg(legg({}, E.filter(i => i !== s.sett[0]), "enh"), s.ruter, "svar") }]; }
    case "skjultSingel": { const { ledige, sp } = sperrer(D); const e = M.navn(s.enhet); return [
      { t: "Velg et tall", g, tekst: `Vi ser etter ${s.d} i ${e}. Tallet står ikke der ennå.`, merk: legg({}, E, "enh") },
      { t: `Finn de andre ${s.d}-tallene`, g, tekst: `Hver ${s.d} utenfor ${best[s.enhet.type]} sperrer sin rad, kolonne og boks${B.diagonal ? ", og diagonalen hvis den står på en" : ""}. Her er de som betyr noe.`, merk: legg(legg({}, E, "enh"), sp, "sperr") },
      { t: "Kryss ut", g, tekst: `Rutene med kryss ser en ${s.d}. Der kan det ikke stå en til. Bare én ledig rute er igjen.`, merk: legg(legg(legg(legg({}, E, "enh"), sp, "sperr"), ledige, "kryss"), s.ruter, "mal") },
      { t: "Fyll inn", g: etter(D, ...s.sett), tekst: `${s.d} må stå i ${rute(s.sett[0])}.`, merk: legg(legg(legg({}, E.filter(i => i !== s.sett[0]), "enh"), sp, "sperr"), s.ruter, "svar") }]; }
    case "kand": case "nakenSingel": { const i = s.ruter[0], ser = [...B.ser[i]].filter(j => g[j]);
      const del = (typ, nr) => { const r = enhet(LN, { type: typ, nr }); return { r, h: [...new Set(r.map(j => g[j]).filter(Boolean))].sort() }; };
      const r = del("rad", B.rad(i) + 1), k = del("kolonne", B.kol(i) + 1), b = del("boks", B.boks(i) + 1), igjen = M.tall(c[i]);
      const ute = (h, l) => l.length ? `${h} utelukker også ${og(l)}.` : `${h} utelukker ingen flere tall.`; const nyK = k.h.filter(d => !r.h.includes(d)), nyB = b.h.filter(d => !r.h.includes(d) && !nyK.includes(d));
      const mal = o => legg(o, [i], "mal");
      const u = [
        { t: "Raden", g, tekst: `Vi ser på ruta i ${rute(i)}. Raden har ${og(r.h)} fra før. De er utelukket.`, merk: mal(legg({}, r.r, "enh")) },
        { t: "Kolonnen", g, tekst: ute("Kolonnen", nyK), merk: mal(legg({}, k.r, "enh")) },
        { t: "Boksen", g, tekst: ute("Boksen", nyB), merk: mal(legg({}, b.r, "enh")) }];
      if (B.diagonal) { const har = new Set([...r.h, ...k.h, ...b.h]); for (const e of B.enheter.filter(e => e.type === "diagonal" && e.ruter.includes(i))) { const ny = [...new Set(e.ruter.map(j => g[j]).filter(d => d && !har.has(d)))].sort(); ny.forEach(d => har.add(d)); u.push({ t: "Diagonalen", g, tekst: `Ruta ligger på ${M.navn(e)}. ${ute("Diagonalen", ny)}`, merk: mal(legg({}, e.ruter, "enh")) }); } }
      u.push(s.t === "kand" ? { t: "Kandidatene", g, kand: kun([i]), tekst: `Da er ${og(igjen)} igjen. Det er kandidatene i ruta, og vi skriver dem med små tall.`, merk: mal({}) }
        : { t: "Fyll inn", g: etter(D, i, s.sett[1]), tekst: `Bare ${s.sett[1]} er igjen. Da må ${s.sett[1]} stå her.`, merk: legg(legg({}, ser, "enh"), [i], "svar") });
      return u; }
    case "laast": { const T = enhet(LN, s.til), felles = [...new Set([...E, ...T])], e = M.navn(s.enhet), t = M.navn(s.til); return [
      { t: `Se på ${s.d} i ${e}`, g, kand: kunTall(s.d), tekst: `De små tallene viser hvor ${s.d} kan stå. I ${e} ligger alle plassene i ${t}.`, merk: legg(legg({}, E, "enh"), s.ruter, "pat") },
      { t: "Tallet er låst", g, kand: kunTall(s.d), tekst: `En av de markerte rutene må bli ${s.d}. Da har også ${t} fått sin ${s.d}, og ingen andre ruter der kan ha den.`, merk: legg(legg({}, felles, "enh"), s.ruter, "pat") },
      { t: "Stryk", g, kand: kunTall(s.d), strek: str, tekst: f, merk: legg(legg(legg({}, felles, "enh"), s.ruter, "pat"), mister, "mal") }]; }
    case "nakentPar": case "nakenTrippel": { const e = M.navn(s.enhet), par = s.t === "nakentPar"; return [
      { t: "Skriv kandidater", g, kand: kun(E), tekst: `Vi har skrevet inn kandidatene i ${e}. Let etter ${par ? "to ruter med de samme to kandidatene" : "tre ruter som til sammen bare har tre ulike kandidater"}.`, merk: legg({}, E, "enh") },
      { t: par ? "Finn paret" : "Finn trippelen", g, kand: kun(E), tekst: par ? `De to gule rutene har begge bare ${og(s.tall)}. Den ene får det ene tallet, den andre får det andre.` : `De tre gule rutene har til sammen bare ${og(s.tall)}. De må dele de tre tallene mellom seg.`, merk: legg(legg({}, E, "enh"), s.ruter, "pat") },
      { t: "Stryk", g, kand: kun(E), strek: str, tekst: f, merk: legg(legg(legg({}, E, "enh"), s.ruter, "pat"), mister, "mal") }]; }
    case "skjultPar": { const e = M.navn(s.enhet); return [
      { t: "Skriv kandidater", g, kand: kun(E), tekst: `Dette er kandidatene i ${e}. Tell hvor mange ruter hvert tall kan stå i.`, merk: legg({}, E, "enh") },
      { t: "Finn paret", g, kand: kun(E), tekst: `${og(s.tall)} finnes bare i de to markerte rutene. Da må de to tallene stå der, ett i hver.`, merk: legg(legg({}, E, "enh"), s.ruter, "pat") },
      { t: "Stryk", g, kand: kun(E), strek: str, tekst: `Det er ikke plass til flere tall i de to rutene. Alt annet enn ${og(s.tall)} kan strykes der.`, merk: legg(legg({}, E, "enh"), s.ruter, "pat") }]; }
    case "xwing": { const L = s.linjer.flatMap(e => enhet(LN, e)), T = s.tvers.flatMap(e => enhet(LN, e)), l = og(s.linjer.map(M.navn)), t = og(s.tvers.map(M.navn)), a = s.ruter, m = i => M.lag(LN).rad(i) === M.lag(LN).rad(a[0]);
      return [
      { t: "Velg ett tall", g, kand: kunTall(s.d), tekst: `Vi ser bare på ${s.d}. De små tallene viser hvor ${s.d} fortsatt kan stå.`, merk: {} },
      { t: "Finn to like linjer", g, kand: kunTall(s.d), tekst: `I ${l} har ${s.d} bare to plasser, og de ligger i de samme to kolonnene: ${t}.`, merk: legg(legg({}, L, "enh"), a, "pat") },
      { t: "Mulighet 1", g: a.reduce((q, i, n) => (n === 0 || n === 3 ? q[i] = s.d : 0, q), g.slice()), tekst: `Står ${s.d} til venstre i den øverste raden, må den stå til høyre i den nederste. Begge kolonnene har fått sin ${s.d}.`, merk: legg(legg({}, T, "enh"), [a[0], a[3]], "svar") },
      { t: "Mulighet 2", g: a.reduce((q, i, n) => (n === 1 || n === 2 ? q[i] = s.d : 0, q), g.slice()), tekst: `Står den til høyre øverst, må den stå til venstre nederst. Også da har begge kolonnene fått sin ${s.d}.`, merk: legg(legg({}, T, "enh"), [a[1], a[2]], "svar") },
      { t: "Stryk", g, kand: kunTall(s.d), strek: str, tekst: `Uansett er ${s.d} brukt opp i ${t}. Den kan strykes fra alle de andre rutene der.`, merk: legg(legg(legg({}, T, "enh"), a, "pat"), mister, "mal") }]; }
    case "xywing": { const [q, r] = s.vinger, [a, b] = M.tall(c[s.midt]), vq = c[q] & M.bit(a) ? q : r, vr = vq === q ? r : q, z = s.z, vis3 = kun([...s.ruter, ...mister]), tre = kun(s.ruter);
      return [
      { t: "Finn midtruta", g, kand: tre, tekst: `Midtruta er i ${rute(s.midt)} og har kandidatene ${a} og ${b}.`, merk: legg({}, [s.midt], "pat") },
      { t: "Finn vingene", g, kand: tre, tekst: `Den ser to ruter som også har to kandidater: én med ${og(M.tall(c[vq]))} og én med ${og(M.tall(c[vr]))}. Begge vingene har ${z}.`, merk: legg(legg({}, [s.midt], "pat"), s.vinger, "enh mal") },
      { t: `Hvis midtruta er ${a}`, g: etter({ g: etter(D, s.midt, a) }, vq, z), kand: kun([vr]), tekst: `Da kan ikke vingen i ${rute(vq)} være ${a}. Den må bli ${z}.`, merk: legg(legg({}, [s.midt], "pat"), [vq], "svar") },
      { t: `Hvis midtruta er ${b}`, g: etter({ g: etter(D, s.midt, b) }, vr, z), kand: kun([vq]), tekst: `Da må vingen i ${rute(vr)} bli ${z}. En av vingene blir altså alltid ${z}.`, merk: legg(legg({}, [s.midt], "pat"), [vr], "svar") },
      { t: "Stryk", g, kand: vis3, strek: str, tekst: `Rutene med rød ramme ser begge vingene. Ingen av dem kan være ${z}.`, merk: legg(legg(legg({}, [s.midt], "pat"), s.vinger, "enh"), mister, "mal") }]; }
    case "xyzwing": { const z = s.z, tre = kun(s.ruter), P = legg(legg({}, [s.midt], "pat"), s.vinger, "enh mal"); return [
      { t: "Finn midtruta", g, kand: tre, tekst: `Midtruta er i ${rute(s.midt)} og har tre kandidater: ${og(M.tall(c[s.midt]))}.`, merk: legg({}, [s.midt], "pat") },
      { t: "Finn vingene", g, kand: tre, tekst: `Den ser to ruter som har to av de tre kandidatene. Den ene har ${og(M.tall(c[s.vinger[0]]))}, den andre har ${og(M.tall(c[s.vinger[1]]))}. ${z} finnes i alle tre rutene.`, merk: P },
      { t: `Prøv uten ${z}`, g, kand: tre, tekst: `Tenk deg at ingen av vingene er ${z}. Da bruker de opp de to andre tallene, og midtruta må bli ${z}. En av de tre rutene er altså alltid ${z}.`, merk: P },
      { t: "Stryk", g, kand: kun([...s.ruter, ...mister]), strek: str, tekst: `${mister.length === 1 ? "Ruta" : "Rutene"} med rød ramme ser alle tre. Der kan ${z} strykes. I XY-wing holder det å se vingene, men her må ruta også se midtruta.`, merk: legg(legg(legg({}, [s.midt], "pat"), s.vinger, "enh"), mister, "mal") }]; }
    case "sverdfisk": { const L = s.linjer.flatMap(e => enhet(LN, e)), Tv = s.tvers.flatMap(e => enhet(LN, e)), l = og(s.linjer.map(M.navn)), t = og(s.tvers.map(M.navn)); return [
      { t: "Velg ett tall", g, kand: kunTall(s.d), tekst: `Vi ser bare på ${s.d}. De små tallene viser hvor ${s.d} fortsatt kan stå.`, merk: {} },
      { t: "Finn tre linjer", g, kand: kunTall(s.d), tekst: `I ${l} har ${s.d} bare to eller tre plasser hver. Alle ligger i ${t}.`, merk: legg(legg({}, L, "enh"), s.ruter, "pat") },
      { t: "Tre og tre", g, kand: kunTall(s.d), tekst: `De tre linjene trenger hver sin ${s.d}, og ingen kan stå i samme ${s.tvers[0].type}. Da bruker de opp ${s.d} i alle tre på tvers. Det er en X-wing med tre linjer i stedet for to.`, merk: legg(legg({}, Tv, "enh"), s.ruter, "pat") },
      { t: "Stryk", g, kand: kunTall(s.d), strek: str, tekst: `${s.d} kan strykes fra alle andre ruter i ${t}.`, merk: legg(legg(legg({}, Tv, "enh"), s.ruter, "pat"), mister, "mal") }]; }
    case "farge": { const to = legg(legg({}, s.fargeA, "pat"), s.fargeB, "blaa"), a = s.fargeA[0]; return [
      { t: "Velg ett tall", g, kand: kunTall(s.d), tekst: `Vi ser bare på ${s.d}. Let etter rader, kolonner og bokser der ${s.d} har nøyaktig to plasser.`, merk: {} },
      { t: "Fargelegg den første", g, kand: kunTall(s.d), tekst: `Begynn i ${rute(a)} og gi ruta en gul farge. Der ${s.d} bare har to plasser, må den andre ruta få motsatt farge.`, merk: legg({}, [a], "pat") },
      { t: "Følg kjeden", g, kand: kunTall(s.d), tekst: `Fortsett slik, annenhver gul og blå. Enten er alle de gule ${s.d}, eller alle de blå.`, merk: to },
      { t: "Stryk", g, kand: kunTall(s.d), strek: str, tekst: `${mister.length === 1 ? "Ruta" : "Rutene"} med rød ramme ser både en gul og en blå rute. En av dem er ${s.d}, så ${s.d} kan strykes her.`, merk: legg({ ...to }, mister, "mal") }]; }
    case "burrest": { const andre = s.bur.ruter.filter(i => g[i]), v = s.sett[1]; return [
      { t: "Se på buret", g, tekst: `Den stiplede streken viser et bur. Tallet i hjørnet sier at rutene i buret skal bli ${s.bur.sum} til sammen.`, merk: legg({}, s.bur.ruter, "enh") },
      { t: "Trekk fra", g, tekst: `${og(andre.map(i => g[i]))} står der fra før. ${s.bur.sum} − ${andre.map(i => g[i]).join(" − ")} = ${v}.`, merk: legg(legg({}, s.bur.ruter, "enh"), s.ruter, "mal") },
      { t: "Fyll inn", g: etter(D, ...s.sett), tekst: `${v} må stå i den siste ruta.`, merk: legg(legg({}, andre, "enh"), s.ruter, "svar") }]; }
    case "burtall": { const k = s.ruter.length; return [
      { t: "Se på summen", g, tekst: `Buret har ${["", "", "to", "tre", "fire"][k]} ruter og skal bli ${s.bur.sum}. Tallene må være ulike.`, merk: legg({}, s.ruter, "enh") },
      { t: "Prøv deg fram", g, tekst: s.bur.sum < k * 5 ? `Summen er lav, så tallene må være små. Eneste mulighet er ${s.tall.join(" + ")} = ${s.bur.sum}.` : `Summen er høy, så tallene må være store. Eneste mulighet er ${s.tall.join(" + ")} = ${s.bur.sum}.`, merk: legg({}, s.ruter, "pat") },
      { t: "Skriv kandidater", g, kand: g.map((_, i) => s.ruter.includes(i) ? s.tall.reduce((a, d) => a | M.bit(d), 0) : 0), tekst: `Vi vet ikke rekkefølgen ennå. Men ${og(s.tall)} er brukt opp, og de kan ikke stå i andre ruter som ser hele buret.`, merk: legg({}, s.ruter, "pat") }]; }
    case "regel45": { const o = s.omraade, R = enhet(LN, { type: o.type, nr: o.fra }), N = M.omrnavn(o), inne = s.hvor === "inne", bu = B.bur.filter(b => inne ? b.ruter.every(i => R.includes(i)) : b.ruter.some(i => R.includes(i))), rr = bu.flatMap(b => b.ruter); return [
      { t: "Alt blir 45", g, tekst: `1 + 2 + 3 + 4 + 5 + 6 + 7 + 8 + 9 = 45. Derfor blir hver rad, kolonne og boks 45 til sammen. Her er ${N}.`, merk: legg({}, R, "enh") },
      { t: "Legg sammen burene", g, tekst: inne ? `De gule burene ligger helt inne i ${N}. ${bu.map(b => b.sum).join(" + ")} = ${s.bursummer}. Én rute er til overs.` : `De gule burene dekker hele ${N}, og én rute stikker utenfor. ${bu.map(b => b.sum).join(" + ")} = ${s.bursummer}.`, merk: legg(legg(legg({}, R.filter(i => !rr.includes(i)), "enh"), rr.filter(i => !s.ruter.includes(i)), "pat"), s.ruter, "mal") },
      { t: "Trekk fra", g: etter(D, ...s.sett), tekst: `${inne ? `45 − ${s.bursummer}` : `${s.bursummer} − 45`} = ${s.sett[1]}. Tallet må stå i ruta ${inne ? "som er til overs" : "utenfor"}.`, merk: legg(legg({}, rr.filter(i => !s.ruter.includes(i)), "pat"), s.ruter, "svar") }]; }
  }
}

/* Oppgave = liste av deler. type "ruter": trykk på riktige ruter. "siffer": ett tall. "tall": flere tall. */
function oppgave(x) {
  const D = data(x), { g, s, E, c, kun, kunTall, str, mister, B } = D, e = s.enhet && M.navn(s.enhet);
  const ferdig = { g, merk: {} };
  const tomFeil = i => g[i] ? "Der står det et tall fra før. Trykk på en ledig rute." : null;
  if (B.n === 4) return oppgaveBarn(D);
  switch (s.t) {
    case "feil": return [{ type: "ruter", fasit: s.ruter, g, merk: {}, sp: `Ett tall står to ganger i samme ${s.enhet.type}. Trykk på de to rutene.`, vink: `Se nøye på ${e}.`, bra: `Riktig. ${s.d} står to ganger i ${e}, og det er ikke lov.` }];
    case "siste": return [{ type: "siffer", fasit: [s.sett[1]], rute: s.sett[0], g, merk: legg(legg({}, E, "enh"), s.ruter, "mal"), sp: `Hvilket tall mangler i ${e}?`, vink: `Tell fra 1 til ${LN.n} og se hvilket tall som ikke står i ${best[s.enhet.type]}.`, bra: M.forklar(LN, s).tekst }];
    case "skjultSingel": { const { ledige, sp } = sperrer(D); return [{ type: "ruter", fasit: s.ruter, sett: s.d, g, merk: legg({}, E, "enh"), sp: `Hvor må ${s.d} stå i ${e}? Trykk på ruta.`,
      vink: `De svarte rutene viser ${s.d}-tallene som sperrer.`, vinkMerk: legg({}, sp, "sperr"), bra: `Riktig. ${stor(rute(s.sett[0]))} er den eneste ruta i ${e} som kan ta ${s.d}.`,
      hvorfor: i => { if (!E.includes(i)) return `Den ruta ligger utenfor ${e}.`; if (g[i]) return tomFeil(i); const k = [...B.ser[i]].find(j => g[j] === s.d); return `Den ruta ser ${s.d}-tallet i ${rute(k)}, så der kan det ikke stå en til.`; } }]; }
    case "kand": return [{ type: "tall", fasit: s.tall, rute: s.ruter[0], g, merk: legg(legg({}, [...B.ser[s.ruter[0]]], "enh"), s.ruter, "mal"), sp: "Hvilke tall er kandidater i ruta med rød ramme?", vink: `Ruta har ${s.tall.length} kandidater. Stryk alle tall du ser i det gule feltet.`, bra: `Riktig. Bare ${og(s.tall)} er mulige her.`, ka: kun(s.ruter) }];
    case "nakenSingel": return [{ type: "siffer", fasit: [s.sett[1]], rute: s.sett[0], g, merk: legg(legg({}, [...B.ser[s.sett[0]]], "enh"), s.ruter, "mal"), sp: "Hvilket tall må stå i ruta med rød ramme?", vink: "Alle tallene unntatt ett står i det gule feltet.", bra: `Riktig. Ruta ser alle andre tall enn ${s.sett[1]}.` }];
    case "laast": { const T = enhet(LN, s.til), begge = [...new Set([...E, ...T])], k = kun(begge); return [
      { type: "ruter", fasit: s.ruter, g, kand: k, merk: legg({}, E, "enh"), sp: `I ${e} er ${s.d} låst. Trykk på rutene i ${e} som har ${s.d} som kandidat.`, vink: `Det er ${s.ruter.length} ruter.`, bra: `Riktig. Alle ligger i ${M.navn(s.til)}.` },
      { type: "ruter", fasit: mister, stryk: str, g, kand: k, merk: legg(legg({}, begge, "enh"), s.ruter, "pat"), sp: `Hvilke ruter mister da kandidaten ${s.d}?`, vink: `Se etter ${s.d} i resten av ${M.navn(s.til)}. Det er ${mister.length} ${mister.length === 1 ? "rute" : "ruter"}.`, bra: M.forklar(LN, s).tekst }]; }
    case "nakentPar": case "nakenTrippel": { const par = s.t === "nakentPar"; return [
      { type: "ruter", fasit: s.ruter, g, kand: kun(E), merk: legg({}, E, "enh"), sp: `Finn ${par ? "det nakne paret" : "den nakne trippelen"} i ${e}. Trykk på de ${par ? "to" : "tre"} rutene.`, vink: `${par ? "Paret" : "Trippelen"} er ${og(s.tall)}.`, bra: `Riktig. De har bare ${og(s.tall)}.` },
      { type: "ruter", fasit: mister, stryk: str, g, kand: kun(E), merk: legg(legg({}, E, "enh"), s.ruter, "pat"), sp: `Hvilke andre ruter i ${e} mister kandidater nå?`, vink: `Se etter ${og(s.tall)} i de andre rutene. ${mister.length} ruter har minst ett av dem.`, bra: M.forklar(LN, s).tekst }]; }
    case "skjultPar": return [
      { type: "tall", fasit: s.tall, g, kand: kun(E), merk: legg({}, E, "enh"), sp: `I ${e} gjemmer det seg et skjult par. Hvilke to tall er det?`, vink: `Se på rutene i ${og(s.ruter.map(rute)).replace(" og ", " og i ")}.`, bra: `Riktig. ${og(s.tall)} har bare to mulige ruter.` },
      { type: "ruter", fasit: s.ruter, stryk: str, g, kand: kun(E), merk: legg({}, E, "enh"), sp: "Trykk på de to rutene paret står i.", vink: `Finn rutene med ${og(s.tall)}.`, bra: `Riktig. Alle andre kandidater i de to rutene kan strykes.` }];
    case "xwing": { const l = og(s.linjer.map(M.navn)); return [
      { type: "ruter", fasit: s.ruter, g, kand: kunTall(s.d), merk: {}, sp: `${s.d} danner en X-wing i to ${s.linjer[0].type === "rad" ? "rader" : "kolonner"}. Trykk på de fire hjørnene.`, vink: `Se på ${l}.`, bra: `Riktig. I ${l} har ${s.d} bare disse plassene.` },
      { type: "ruter", fasit: mister, stryk: str, g, kand: kunTall(s.d), merk: legg({}, s.ruter, "pat"), sp: `Hvor kan ${s.d} strykes? Trykk på alle rutene.`, vink: `Se i ${og(s.tvers.map(M.navn))}. Det er ${mister.length} ${mister.length === 1 ? "rute" : "ruter"}.`, vinkMerk: legg({}, s.tvers.flatMap(t => enhet(LN, t)), "enh"), bra: M.forklar(LN, s).tekst }]; }
    case "xywing": { const toer = c.flatMap((m, i) => M.POP(m) === 2 ? [i] : []); return [
      { type: "ruter", fasit: s.vinger, g, kand: kun(toer), merk: legg({}, [s.midt], "pat"), sp: "Bare ruter med to kandidater er vist. Midtruta er gul. Trykk på de to vingene.", vink: `Begge vingene har ${s.z} som kandidat, og begge ser midtruta.`, bra: `Riktig. En av dem må bli ${s.z}.` },
      { type: "ruter", fasit: mister, stryk: str, g, kand: kunTall(s.z).map((m, i) => s.ruter.includes(i) ? c[i] : m), merk: legg(legg({}, [s.midt], "pat"), s.vinger, "enh"), sp: `Hvor kan ${s.z} strykes? Trykk på alle ledige ruter som ser begge vingene og har ${s.z}.`, vink: `Det er ${mister.length} ${mister.length === 1 ? "rute" : "ruter"}.`, bra: M.forklar(LN, s).tekst }]; }
    case "xyzwing": { const små = c.flatMap((m, i) => M.POP(m) === 2 ? [i] : []); return [
      { type: "ruter", fasit: s.vinger, g, kand: kun([...små, s.midt]), merk: legg({}, [s.midt], "pat"), sp: `Midtruta er gul og har ${og(M.tall(c[s.midt]))}. Trykk på de to vingene.`, vink: `Begge ser midtruta, har to av de tre kandidatene, og begge har ${s.z}.`, bra: `Riktig. En av de tre rutene må bli ${s.z}.` },
      { type: "ruter", fasit: mister, stryk: str, g, kand: kunTall(s.z).map((m, i) => s.ruter.includes(i) ? c[i] : m), merk: legg(legg({}, [s.midt], "pat"), s.vinger, "enh"), sp: `Hvor kan ${s.z} strykes? Trykk på alle ledige ruter som ser alle tre og har ${s.z}.`, vink: `Det er ${mister.length} ${mister.length === 1 ? "rute" : "ruter"}, i samme boks, rad eller kolonne som midtruta.`, bra: M.forklar(LN, s).tekst }]; }
    case "sverdfisk": { const l = og(s.linjer.map(M.navn)), L = s.linjer.flatMap(e => enhet(LN, e)); return [
      { type: "ruter", fasit: s.ruter, g, kand: kunTall(s.d), merk: legg({}, L, "enh"), sp: `${s.d} danner en sverdfisk i ${l}. Trykk på alle rutene i de tre linjene som kan ha ${s.d}.`, vink: `Det er ${s.ruter.length} ruter.`, bra: `Riktig. Alle ligger i ${og(s.tvers.map(M.navn))}.` },
      { type: "ruter", fasit: mister, stryk: str, g, kand: kunTall(s.d), merk: legg({}, s.ruter, "pat"), sp: `Hvor kan ${s.d} strykes? Trykk på alle rutene.`, vink: `Se i ${og(s.tvers.map(M.navn))}. Det er ${mister.length} ${mister.length === 1 ? "rute" : "ruter"}.`, vinkMerk: legg({}, s.tvers.flatMap(t => enhet(LN, t)), "enh"), bra: M.forklar(LN, s).tekst }]; }
    case "farge": return [
      { type: "ruter", fasit: s.fargeB, blaa: true, g, kand: kunTall(s.d), merk: legg({}, s.fargeA, "pat"), sp: `De gule rutene er ferdig fargelagt for ${s.d}. Trykk på rutene som skal ha den andre fargen.`, vink: `Finn rader, kolonner og bokser der ${s.d} har nøyaktig to plasser, og den ene er gul. Det er ${s.fargeB.length} ${s.fargeB.length === 1 ? "rute" : "ruter"}.`, bra: `Riktig. Enten er alle de gule ${s.d}, eller alle de andre.` },
      { type: "ruter", fasit: mister, stryk: str, g, kand: kunTall(s.d), merk: legg(legg({}, s.fargeA, "pat"), s.fargeB, "blaa"), sp: `Hvilke ruter utenfor kjeden ser begge fargene? Der kan ${s.d} strykes.`, vink: `Det er ${mister.length} ${mister.length === 1 ? "rute" : "ruter"}.`, bra: M.forklar(LN, s).tekst }];
    case "burrest": return [{ type: "siffer", fasit: [s.sett[1]], rute: s.sett[0], g, merk: legg(legg({}, s.bur.ruter, "enh"), s.ruter, "mal"), sp: "Hvilket tall mangler i det gule buret?", vink: `Buret skal bli ${s.bur.sum}. Trekk fra tallene som står der.`, bra: M.forklar(LN, s).tekst }];
    case "burtall": return [{ type: "tall", fasit: s.tall, g, merk: legg({}, s.ruter, "enh"), sp: `Det gule buret skal bli ${s.bur.sum}. Hvilke ${["", "", "to", "tre", "fire"][s.ruter.length]} tall står der?`, vink: s.bur.sum < s.ruter.length * 5 ? "Summen er lav. Begynn med de minste tallene." : "Summen er høy. Begynn med de største tallene.", bra: `Riktig. ${s.tall.join(" + ")} = ${s.bur.sum}, og det er eneste mulighet.` }];
    case "regel45": { const o = s.omraade, R = enhet(LN, { type: o.type, nr: o.fra }), inne = s.hvor === "inne"; return [{ type: "siffer", fasit: [s.sett[1]], rute: s.sett[0], g, merk: legg(legg({}, R.filter(i => i !== s.sett[0]), "enh"), s.ruter, "mal"), sp: `Se på ${M.omrnavn(o)}. Hvilket tall må stå i ruta med rød ramme?`, vink: inne ? "Legg sammen burene som ligger helt inne i det gule feltet, og trekk summen fra 45." : "Legg sammen alle burene som har ruter i det gule feltet, og trekk fra 45.", bra: M.forklar(LN, s).tekst }]; }
  }
}
const paa = o => { for (const k of ["t", "tekst", "sp", "vink", "bra"]) if (o[k]) o[k] = M.paa(o[k]); return o; };
const lagOppgave = x => oppgave(x).map(o => paa({ ...o, B: LN }));

/* Viser én oppgave i el. ferdig() kalles når alle delene er løst. */
function Prove(el, deler, ferdig) {
  let d = 0, valgt = new Set(), forsok = 0, lost = false, vinkPaa = false;
  LN = deler[0].B || LN; const n = LN.n; let D = deler[0];
  el.innerHTML = `<div class="duo"><div class="stabel" data-b></div><div class="stabel"><h3 data-sp aria-live="polite"></h3><div class="tast" data-t></div><div class="rekke"><button class="knapp hoved" type="button" data-sjekk>Sjekk</button><button class="knapp" type="button" data-vink>Gi meg et vink</button><button class="knapp" type="button" data-vis hidden>Vis svaret</button></div><p class="melding" data-m role="status"></p><div class="rekke" data-neste></div></div></div>`;
  const b = Rutenett(LN, i => { if (lost || D.type !== "ruter") return;
    if (D.g[i]) { if (!deler[0].fasit.some(f => D.g[f])) return si("Der står det et tall fra før. Trykk på en ledig rute.", "nei"); }
    if (D.fasit.length === 1) { valgt = new Set([i]); tegn(); return sjekk(); }
    valgt.has(i) ? valgt.delete(i) : valgt.add(i); si(""); tegn(); });
  $("[data-b]", el).append(b.el);
  const si = (t, k = "") => { const m = $("[data-m]", el); m.textContent = t; m.className = "melding " + k; };
  const tast = $("[data-t]", el); if (klasse(n)) tast.classList.add(klasse(n));
  tast.innerHTML = taster(LN);
  tast.onclick = e => { const k = e.target.closest("[data-d]"); if (!k || lost) return; const v = +k.dataset.d;
    if (D.type === "siffer") { valgt = new Set([v]); sjekk(); } else { valgt.has(v) ? valgt.delete(v) : valgt.add(v); si(""); tegn(); } };
  function tegn() {
    const merk = { ...D.merk }; if (vinkPaa && D.vinkMerk) for (const i in D.vinkMerk) legg(merk, [i], D.vinkMerk[i]);
    let g = D.g, kand = D.kand, strek;
    if (D.type === "ruter" && !lost) legg(merk, valgt, "valgt");
    if (lost) { if (D.sett) { g = g.slice(); g[D.fasit[0]] = D.sett; } if (D.type === "siffer") { g = g.slice(); g[D.rute] = D.fasit[0]; merk[D.rute] = "svar"; }
      if (D.type === "ruter") D.fasit.forEach(i => merk[i] = D.stryk ? merk[i] + " mal" : D.g[i] ? "feil" : D.blaa ? "blaa" : D.kand ? "pat" : "svar");
      if (D.ka) { kand = D.ka; } strek = D.stryk; }
    b.tegn({ g, kand, strek, merk });
    $("[data-sp]", el).textContent = D.sp; tast.hidden = D.type === "ruter"; tast.style.display = D.type === "ruter" ? "none" : "";
    $$("[data-d]", tast).forEach(k => k.setAttribute("aria-pressed", valgt.has(+k.dataset.d) && D.type !== "ruter"));
    $("[data-sjekk]", el).hidden = lost || D.type === "siffer" || D.fasit.length === 1 && D.type === "ruter"; $("[data-sjekk]", el).disabled = !valgt.size;
    $("[data-vink]", el).hidden = lost || vinkPaa; $("[data-vis]", el).hidden = lost || forsok < 2 && !vinkPaa;
  }
  function sjekk() {
    const riktige = [...valgt].filter(v => D.fasit.includes(v)).length, alt = riktige === D.fasit.length && valgt.size === riktige;
    if (alt) return klar(D.bra);
    forsok++; let t;
    if (D.type === "siffer") { const v = [...valgt][0], j = [...M.lag(LN).ser[D.rute]].find(j => D.g[j] === v); t = j != null ? `${stor("" + T(LN, v))} står allerede i ${rute(j)}, som ruta ser.` : `Ikke ${T(LN, v)}. Prøv igjen.`; }
    else if (D.fasit.length === 1) t = D.hvorfor ? D.hvorfor([...valgt][0]) : "Ikke den ruta. Prøv igjen.";
    else { const gal = valgt.size - riktige, mg = D.fasit.length - riktige, ord = D.type === "tall" ? ["tall", "tall"] : ["rute", "ruter"], o = a => `${a} ${ord[a === 1 ? 0 : 1]}`;
      t = "Ikke helt. " + [riktige && `${o(riktige)} er riktig${riktige > 1 && D.type !== "tall" ? "e" : ""}`, gal && `${o(gal)} skal ikke være med`, mg && `${o(mg)} mangler`].filter(Boolean).join(", ") + "."; }
    si(t, "nei"); if (D.type !== "tall" && D.fasit.length === 1) valgt.clear(); tegn();
  }
  function klar(t, vist) {
    lost = true; si(vist ? D.bra.replace(/^Riktig\. /, "") : t, "ok"); tegn();
    const N = $("[data-neste]", el), siste = d === deler.length - 1;
    if (siste) return ferdig(N);
    N.innerHTML = `<button class="knapp hoved" type="button">Neste steg</button>`;
    N.firstChild.onclick = () => { d++; D = deler[d]; valgt = new Set(); forsok = 0; lost = vinkPaa = false; N.innerHTML = ""; si(""); tegn(); b.el.scrollIntoView({ block: "nearest" }); };
  }
  $("[data-sjekk]", el).onclick = sjekk;
  $("[data-vink]", el).onclick = () => { vinkPaa = true; si(D.vink); tegn(); };
  $("[data-vis]", el).onclick = () => { valgt = new Set(D.fasit); klar("", true); };
  tegn();
}

/* ---------- Forside ---------- */
const nivlenke = (l, i) => `<li><a href="#leksjon-${l.id}"><span class="hak">${lager.leksjoner[l.id] ? "✓" : ""}</span>${l.navn}</a></li>`;
const stige = () => `<div class="stige">${NIVAA.map((v, i) => `<div class="trinn n${i}" style="--i:${i}"><h3>${v.navn}</h3><p>${v.kort}</p><ol>${LEKSJONER.filter(l => l.nivaa === i).map(nivlenke).join("")}</ol></div>`).join("")}</div>`;
const nesteLeksjon = () => LEKSJONER.find(l => !lager.leksjoner[l.id]);
const bokband = () => `<section class="band mork"><div class="inn boker"><div class="stabel"><h2>Ta med sudokuen på hytta</h2><p>Seks bøker i A4 med spiral, fra små oppgaver i 6 × 6 til killer-sudoku for eksperter. Oppgavene i bøkene er andre enn de 60 du finner her.</p><div class="rekke"><a class="knapp" href="#butikk">Se bøkene</a><a class="lysl" href="#boka">Har du boka? Løs oppgavene på nett</a></div></div><a class="omslag" href="#butikk"><img src="img/hytte.jpg" width="658" height="931" alt="Omslaget til Hytte-sudoku"><img src="img/valdres-sudoku.jpg" width="658" height="931" alt="Omslaget til Valdres-sudoku"></a></div></section>`;
const blyant = `<svg class="blyant" viewBox="0 0 640 90" aria-hidden="true"><g transform="rotate(-2 320 45)"><rect x="0" y="20" width="52" height="50" rx="10" fill="#e88a8f"/><rect x="40" y="20" width="44" height="50" fill="#b9bec4"/><path d="M50 20v50M60 20v50M70 20v50" stroke="#868d95" stroke-width="3"/><rect x="84" y="20" width="430" height="17" fill="#e2503f"/><rect x="84" y="37" width="430" height="17" fill="#cf3a2a"/><rect x="84" y="54" width="430" height="16" fill="#a52b1e"/><path d="M514 20l92 25-92 25q-9-8 0-17-9-8 0-16-9-8 0-17z" fill="#f3d9ae"/><path d="M514 53q-9 8 0 17l92-25z" fill="#dcb988"/><path d="M578 37l30 8-30 8q-4-8 0-16z" fill="#22282f"/></g></svg>`;

function hjem() {
  const n = nesteLeksjon(), ny = !Object.keys(lager.leksjoner).length;
  ut.innerHTML = `<section class="hero gul band"><div class="inn"><div class="stabel tekst"><h1 tabindex="-1">Lær sudoku, steg for steg</h1><p>Gratis kurs på norsk, fra din aller første rute til ekspert. Du lærer én teknikk om gangen, prøver den selv med en gang, og får vite hvorfor når noe er feil.</p><div class="rekke"><a class="knapp hoved" href="#${n ? "leksjon-" + n.id : "oppgaver"}">${ny ? "Start med reglene" : n ? "Fortsett: " + n.navn : "Løs flere oppgaver"}</a><a class="knapp" href="#oppgaver">Rett til oppgavene</a></div>${dagensLenke()}</div><div class="provboks" data-prov></div></div>${blyant}</section>
  <section class="band"><div class="inn"><h2>Fjorten leksjoner på fem nivåer</h2><p style="margin-top:12px">Begynn nederst på stigen, eller gå rett til det du lurer på.</p>${stige()}</div></section>
  <section class="band papir"><div class="inn stabel"><h2>Slik lærer du</h2><div class="tre"><div><h3>Se det</h3><p>Hver teknikk vises på et ekte rutenett, ett steg om gangen.</p></div><div><h3>Prøv det</h3><p>Tre små oppgaver per teknikk. Trykker du feil, får du vite hvilken rute som sperrer.</p></div><div><h3>Bruk det</h3><p>60 hele sudokuer, tolv på hvert nivå. Hintknappen gir først et vink og så forklaringen.</p></div></div></div></section>${bokband()}`;
  LN = M.lag(9);
  // Smaksprøven: et ekte steg i den første lette oppgaven
  const g = [...OPPGAVER.lett[0][0]].map(Number), c = M.kandidater(9, g), tom = s => enhet(9, s.enhet).filter(i => !g[i]).length;
  const s = M.alle(9, g, c, "skjultSingel").filter(s => s.enhet.type === "boks").sort((a, b) => tom(b) - tom(a))[0], o = oppgave({ g: g.join(""), k: {}, s })[0];
  const el = $("[data-prov]"), b = Rutenett(9, i => {
    if (klar) return; const ok = i === o.fasit[0]; if (ok) { klar = true; const h = g.slice(); h[i] = s.d; b.tegn({ g: h, gitt: g, merk: { ...o.merk, [i]: "svar" } }); }
    m.className = "melding " + (ok ? "ok" : "nei"); m.innerHTML = ok ? `Riktig! Teknikken heter skjult singel. <a href="#leksjon-skjult-singel-i-boks">Lær mer om den</a>` : ""; if (!ok) m.textContent = o.hvorfor(i); });
  let klar = false; const m = document.createElement("p"); m.className = "melding"; m.setAttribute("role", "status"); m.innerHTML = `<b>Prøv med en gang:</b> Hvor må ${s.d} stå i ${M.navn(s.enhet)}, det gule feltet?`;
  el.append(m, b.el); b.tegn({ g, merk: o.merk });
}

function kurs() {
  const f = LEKSJONER.filter(l => lager.leksjoner[l.id]).length;
  ut.innerHTML = `<section class="band"><div class="inn"><h1 tabindex="-1">Kurset</h1><p style="margin-top:14px">Teknikkene bygger på hverandre, så begynn der du kjenner deg igjen. ${f ? `Du har fullført ${f} av ${LEKSJONER.length}.` : "Fremgangen huskes i nettleseren din, uten innlogging."}</p>${stige()}</div></section><section class="band papir"><div class="inn stabel"><h2>Andre typer sudoku</h2><ul class="nivliste">${Object.entries(SPOR).map(([id, k]) => `<li><a href="#kurs-${id}"><b>${k.navn}</b><span>${k.kort}</span></a></li>`).join("")}</ul></div></section>${bokband()}`;
}

const ovelser = id => `<div class="valgliste">${EKSTRA[id].map((_, j) => { const k = id + "-" + (j + 1), lo = lager.lost[k], sp = lager.spill[k]; return `<a href="#oppgave-${k}" class="${lo ? "lost" : ""}" aria-label="Oppgave ${j + 1}${lo ? ", løst" : sp ? ", påbegynt" : ""}">${j + 1}${lo ? "<small>løst</small>" : sp ? "<small>i gang</small>" : ""}</a>`; }).join("")}</div>`;
/* Kurset for ett nivå eller én type sudoku. Trykt som QR-koder i bøkene, så adressene må aldri endres:
   #kurs-lett, #kurs-middels, #kurs-vanskelig, #kurs-ekspert, #kurs-junior, #kurs-forste, #kurs-mester, #kurs-diagonal og #kurs-killer. */
function nivaakurs(id) {
  const K = Object.hasOwn(SPOR, id) && SPOR[id], vi = K ? K.farge : NIVAA.findIndex(v => v.id === id), V = NIVAA[vi]; if (!V) return kurs();
  const l = K ? K.leksjoner : LEKSJONER.filter(l => l.nivaa === vi), ov = K ? K.ov : `#oppgave-${id}-1`, n = l.find(l => !lager.leksjoner[l.id]), igang = l.some(l => lager.leksjoner[l.id]);
  ut.innerHTML = `<section class="nivtopp band n${vi}"><div class="inn"><p><a href="#kurs">Hele kurset</a></p><h1 tabindex="-1">${K ? K.tittel : vi ? "Teknikkene du trenger på " + V.navn : "Kurs for nybegynnere"}</h1></div></section>
  <section class="band"><div class="inn stabel">${K ? K.regel.map(t => `<p>${t}</p>`).join("") : ""}<p>${["Ingen", "Én", "To", "Tre", "Fire"][l.length]} gratis leksjoner med eksempler du løser selv.</p>
    <ol class="nivliste">${l.map(l => `<li><a href="#leksjon-${l.id}"><b>${l.navn}</b>${lager.leksjoner[l.id] ? "<small>Fullført</small>" : ""}<span>${l.ingress}</span></a></li>`).join("")}</ol>
    <div class="rekke">${n ? `<a class="knapp hoved" href="#leksjon-${n.id}">${igang ? "Fortsett" : "Start"}: ${n.navn}</a><a class="knapp" href="${ov}">Prøv en oppgave</a>` : `<a class="knapp hoved" href="${ov}">Prøv en oppgave</a>`}</div>
    ${K && EKSTRA[id] ? `<h2 class="n${vi}" style="margin-top:14px">Øv her</h2><div class="n${vi}">${ovelser(id)}</div>` : ""}
    ${!K && vi ? `<p>Teknikkene bygger på dem fra nivåene under. Er du ny, <a href="#${vi > 1 ? "kurs-" + NIVAA[vi - 1].id : "leksjon-reglene"}">${vi > 1 ? "tar du " + NIVAA[vi - 1].navn + " først" : "begynner du med reglene"}</a>.</p>` : ""}</div></section>${bokinfo()}`;
}

/* ---------- Leksjon ---------- */
function serOppgaver() {      // «ser»-leksjonen: hvilke av seks merkede ruter ser ruta?
  const B = M.lag(9), tom = Array(81).fill(0);
  return [[40, [4, 44, 30, 20, 60, 76]], [12, [14, 22, 66, 3, 34, 9]], [70, [16, 61, 80, 63, 50, 24]]].map(([i, l]) => {
    const f = l.filter(j => B.ser[i].has(j)), m = legg(legg({}, l, "enh"), [i], "sperr");
    return [{ type: "ruter", fasit: f, g: tom, merk: m, sp: "Hvilke av de gule rutene ser den svarte?", vink: `Det er ${f.length} ruter. Sjekk rad, kolonne og boks.`, bra: "Riktig. De deler rad, kolonne eller boks med den svarte ruta." }]; });
}
function leksjon(id) {
  const spor = Object.keys(SPOR).find(k => SPOR[k].leksjoner.some(l => l.id === id)), K = SPOR[spor], REKKE = K ? K.leksjoner : LEKSJONER, nr = REKKE.findIndex(l => l.id === id), L = REKKE[nr]; if (!L) return kurs(); LN = M.lag(K ? K.n : 9);
  const vi = K ? K.farge : L.nivaa, V = NIVAA[vi], neste = REKKE[nr + 1], nivslutt = !neste || neste.nivaa !== L.nivaa;
  const videre = `${neste ? `<a class="knapp hoved" href="#leksjon-${neste.id}">Neste: ${neste.navn}</a>` : ""}${nivslutt ? `<a class="knapp${neste ? "" : " hoved"}" href="${K ? K.ov : "#oppgaver"}">${K ? "Løs en hel oppgave" : "Øv på " + V.navn.toLowerCase()}</a>` : ""}`;
  ut.innerHTML = `<section class="nivtopp band n${vi}"><div class="inn"><p><a href="#${K ? "kurs-" + spor : "kurs"}">${K ? K.navn : "Kurset"}</a>, leksjon ${nr + 1} av ${REKKE.length}${K ? "" : ", " + V.navn.toLowerCase()}</p><h1 tabindex="-1">${L.navn}</h1><p>${L.ingress}</p></div></section>
  <section class="band"><div class="inn" data-lek></div></section>`;
  const el = $("[data-lek]");
  if (!L.eks) return avslutning(el, L);
  el.innerHTML = `<div class="stabel" style="margin-bottom:28px">${L.tekst.map(t => `<p>${t}</p>`).join("")}</div><div class="duo"><div data-b></div><div class="stabel"><div class="steg" aria-live="polite"><b></b><p></p></div><div class="rekke"><button class="knapp" type="button" data-f>Forrige</button><button class="knapp hoved" type="button" data-n>Neste steg</button></div><p class="liten" data-nr></p><h3>Slik leter du</h3><ul>${L.tips.map(t => `<li>${t}</li>`).join("")}</ul></div></div>`;
  const ser = L.eks === "ser", x = ser ? null : EKSEMPLER[L.eks];
  if (ser) { const B = M.lag(9), g = Array(81).fill(0), vis = i => { b.tegn({ g, merk: legg(legg({}, B.ser[i], "enh"), [i], "sperr") }); $(".steg b").textContent = stor(rute(i)); $(".steg p").textContent = `Ruta ser de 20 gule rutene: 8 i raden, 8 i kolonnen og 4 til i boks ${B.boks(i) + 1}. Trykk på en annen rute for å se hva den ser.`; };
    const b = Rutenett(9, vis); b.el.addEventListener("flytt", e => vis(e.detail)); $("[data-b]", el).append(b.el); vis(40); $("[data-f]").parentNode.remove(); $("[data-nr]").remove();
  } else {
    const steg = x.slice(0, L.demo || 1).flatMap((y, i) => forklaring(y).map(s => paa({ ...s, B: LN, ...(L.demo > 1 && { ex: i + 1 }) }))); let k = 0, b, Bn;
    const vis = () => { const s = steg[k]; if (s.B !== Bn) { b = Rutenett(Bn = s.B); $("[data-b]", el).replaceChildren(b.el); } b.tegn(s); $(".steg b").textContent = (s.ex ? `Eksempel ${s.ex}: ` : "") + s.t; $(".steg p").textContent = s.tekst; $("[data-nr]").textContent = `Steg ${k + 1} av ${steg.length}`; $("[data-f]").disabled = !k; $("[data-n]").textContent = k === steg.length - 1 ? "Prøv selv" : "Neste steg"; };
    vis();
    $("[data-f]").onclick = () => { k--; vis(); }; $("[data-n]").onclick = () => { if (k < steg.length - 1) { k++; vis(); } else $("#prov").scrollIntoView(); };
  }
  const oppg = ser ? serOppgaver() : x.slice(L.demo).map(lagOppgave), gjort = new Set();
  const P = document.createElement("section"); P.className = "band papir"; P.id = "prov";
  P.innerHTML = `<div class="inn stabel"><div class="rekke" style="justify-content:space-between"><h2>Prøv selv</h2><div class="prikker" role="group" aria-label="Oppgaver">${oppg.map((_, i) => `<button type="button" aria-label="Oppgave ${i + 1}">${i + 1}</button>`).join("")}</div></div><div data-p></div></div>`;
  ut.append(P);
  const pr = $$(".prikker button", P);
  const start = i => { pr.forEach((b, j) => { b.toggleAttribute("aria-current", j === i); b.classList.toggle("ok", gjort.has(j)); });
    Prove($("[data-p]", P), oppg[i], N => { gjort.add(i); pr[i].classList.add("ok"); const igjen = oppg.findIndex((_, j) => !gjort.has(j));
      if (igjen < 0) { if (!lager.leksjoner[L.id]) tell("leksjon", L.navn); lager.leksjoner[L.id] = 1; lagre(); N.innerHTML = `<p style="width:100%"><b>Leksjonen er fullført.</b></p>${videre}`; }
      else { N.innerHTML = `<button class="knapp hoved" type="button">Neste oppgave</button>`; N.firstChild.onclick = () => { start(igjen); $("#prov").scrollIntoView(); }; } }); };
  pr.forEach((b, i) => b.onclick = () => start(i)); start(0);
  const S = document.createElement("section"); S.className = "band"; S.innerHTML = `<div class="inn rekke">${nr ? `<a class="knapp" href="#leksjon-${REKKE[nr - 1].id}">Forrige: ${REKKE[nr - 1].navn}</a>` : ""}${neste ? `<a class="knapp" href="#leksjon-${neste.id}">Neste: ${neste.navn}</a>` : ""}</div>`; ut.append(S);
}
function avslutning(el, L) {
  const l = { siste: "siste-ledige-rute", skjultSingel: "skjult-singel-i-boks", nakenSingel: "naken-singel", laast: "laaste-kandidater", nakentPar: "nakent-par", skjultPar: "skjult-par", nakenTrippel: "naken-trippel", xwing: "x-wing", xywing: "xy-wing" };
  const lk = t => `<a href="#leksjon-${l[t]}">${M.NAVN[t].replace(/^[A-ZÅ](?!Y?-)/, c => c.toLowerCase())}</a>`;
  el.innerHTML = `<div class="tre" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr))"><div class="stabel"><h2>Rekkefølgen</h2><ol><li>Fyll inn alle ${lk("siste")}, ${lk("skjultSingel")} og ${lk("nakenSingel")} du finner.</li><li>Skriv kandidater i alle ledige ruter.</li><li>Se etter ${lk("laast")} i hver boks.</li><li>Se etter ${lk("nakentPar")}, ${lk("skjultPar")} og ${lk("nakenTrippel")}.</li><li>Se etter ${lk("xwing")}, ett tall om gangen.</li><li>Se etter ${lk("xywing")} blant ruter med to kandidater.</li><li><b>Har noe endret seg? Begynn på punkt 1 igjen.</b></li></ol></div>
  <div class="stabel"><h2>Gode vaner</h2><ul>${L.tips.map(t => `<li>${t}</li>`).join("")}</ul><h3 style="margin-top:12px">Eksamen</h3><p>Løs en hel ekspertoppgave. Bruk hintknappen så mye du vil. Den følger akkurat denne rekkefølgen.</p><div class="rekke"><a class="knapp hoved" href="#oppgave-ekspert-1">Start eksamen</a></div></div></div>`;
}

/* ---------- Oppgavene i boka: åpnes bare med QR-koden ved oppgaven (sudokurs.no/#<15 siffer>) ---------- */
const hyller = {};      // bok/0.json til bok/f.json, hentes bare når en QR-kode åpnes
const bokhylle = h => hyller[h] ||= fetch(`bok/${h}.json`).then(r => { if (!r.ok) throw Error("nett"); return r.json(); }).catch(e => { delete hyller[h]; throw e; });
async function bokoppgave(kode) {         // gir { nokkel, nr, tittel, nivaa, farge, par: [oppgave, løsning], … } eller null
  if (!/^\d{15}$/.test(kode)) return null;
  // PBKDF2 med 300 000 runder gjør det for tregt å prøve seg fram til en kode. Må stemme med bygg/laas_bok.py.
  const e = t => new TextEncoder().encode(t), base = await crypto.subtle.importKey("raw", e(kode), "PBKDF2", false, ["deriveBits"]);
  const nokkel = [...new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: e("sudokurs.no/valdres-sudoku"), iterations: 300000 }, base, 256))].map(x => x.toString(16).padStart(2, "0")).join("");
  const sha = async t => new Uint8Array(await crypto.subtle.digest("SHA-256", e(t + nokkel)));
  const id = [...(await sha("id-")).slice(0, 8)].map(x => x.toString(16).padStart(2, "0")).join(""), hylle = await bokhylle(id[0]), laast = Object.hasOwn(hylle, id) && hylle[id]; if (!laast) return null;
  const strom = (await Promise.all([...Array(Math.ceil(laast.length / 64)).keys()].map(i => sha(i + "-")))).flatMap(a => [...a]);
  const klar = laast.match(/../g).map((x, i) => parseInt(x, 16) ^ strom[i]), [nr, ...r] = klar;
  if (nr === 255) {       // de nyere bøkene: JSON. b: bok, t: tittel, n: nr, v: nivå, f: farge, p og l: oppgave og løsning, d: diagonal, u: bur, s: bildeserie, x: eget navn
    const o = JSON.parse(new TextDecoder().decode(new Uint8Array(r)));
    return { nokkel: o.b + ":" + o.n, id: `bok.${o.b}-${o.n}`, serie: o.b, nr: o.n, tittel: o.t, nivaa: o.v, farge: o.f, par: [o.p, o.l], diagonal: o.d, bur: o.u?.map(([sum, ruter]) => ({ sum, ruter })), sett: o.s, navn: o.x };
  }
  const jr = r.length === 36, farge = Math.ceil(nr / (jr ? 48 : 50));
  return { nokkel: (jr ? "j" : "") + nr, id: (jr ? "junior-" : "bok-") + nr, serie: jr ? "junior" : "bok", nr, tittel: "Valdres-sudoku" + (jr ? " junior" : ""), nivaa: NIVAA[farge].navn, farge, par: [r.map(x => x > 15 ? x - 16 : 0).join(""), r.map(x => x % 16).join("")] };
}
const rens = t => String(t).replace(/[<>&"]/g, "");
/* ---------- Oversikten for hver bok: #oversikt-<bok>, #oversikt-<bok>-<nr>, og #aar for Årets sudoku-utfordring ---------- */
/* #aar er trykt i boka og må aldri endres. Løst på nett: lager.lost. Markert av leseren selv: lager.merket["bok:nr"]. Hint og sjekk på løste oppgaver: lager.stat = { h, s, n }. */
const bokNokkel = (id, n) => ({ bok: "", junior: "j" }[id] ?? id + ":") + n, spillId = (id, n) => (id === "bok" || id === "junior" ? "" : "bok.") + id + "-" + n;
const oppgavenavn = (id, n) => id === "aar" ? "Dag " + n : id === "jul" ? n + ". desember" : "Oppgave " + n;
const HJELP = ["h", "s", "n"], hjelpAv = o => Object.fromEntries(HJELP.map(k => [k, +o?.[k] || 0])), hjelpSum = l => l.reduce((a, o) => { for (const k of HJELP) a[k] += +o?.[k] || 0; return a; }, hjelpAv());
const brukte = o => HJELP.some(k => o?.[k] > 0), antallTekst = o => `${o.h || 0} hint, ${o.s || 0} sjekk og ${o.n || 0} «Alle notater»`;      // h: hint, s: sjekk, n: alle notater
function status(id, n) {        // t: uten (løst uten hjelp), hjelp (løst med hint eller sjekk), merket, aapen eller "" (ikke begynt)
  const k = spillId(id, n), lost = lager.lost[k], sp = lager.spill[k], st = lost ? lager.stat[k] : sp && hjelpAv(sp);
  return { t: lost ? brukte(st) ? "hjelp" : "uten" : lager.merket[id + ":" + n] ? "merket" : sp || lager.bok[bokNokkel(id, n)] ? "aapen" : "", st, igang: !!sp, kode: lager.bok[bokNokkel(id, n)] };
}
const begynt = id => [...Array(BOKLISTE[id].n)].some((_, i) => status(id, i + 1).t);
const ovLenke = (id, n) => id === "aar" && !n ? "#aar" : `#oversikt-${id}${n ? "-" + n : ""}`;
function oversikt(id, forst) {
  const K = Object.hasOwn(BOKLISTE, id) && BOKLISTE[id]; if (!K) return oppgaver();
  const aar = id === "aar", alle = [...Array(K.n)].map((_, i) => i + 1), ord = aar ? "dager" : "oppgaver", ekstra = n => !aar ? "" : n === K.n ? "Finalen" : n % 7 ? "" : "Ukas nøtt";
  const grupper = aar ? [...Array(13)].map((_, i) => [`Etappe ${i + 1}`, `uke ${i * 4 + 1} til ${i * 4 + 4}`, i * 28 + 1, i * 28 + 28]).concat([["Finalen", "dag 365", 365, 365]]) : K.g.map(([t, fra, til]) => [t, `${fra} til ${til}`, fra, til]);
  ut.innerHTML = `<section class="nivtopp band n1"><div class="inn"><p><a href="#boka">Bøkene mine</a></p><h1 tabindex="-1">${K.t}</h1><p data-antall></p><div class="fremdrift" aria-hidden="true"><i></i></div></div></section>
  <section class="band"><div class="inn stabel"><ul class="fargekart"><li class="uten">Løst uten hjelp</li><li class="hjelp">Løst med hjelp</li><li class="merket">Markert som utført</li><li class="aapen">Åpnet, ikke løst</li>${aar ? `<li class="nott">Ukas nøtt</li>` : ""}</ul><p>${aar ? "Dager" : "Oppgaver"} du løser her på siden, får farge av seg selv. Har du løst ${aar ? "en dag" : "en oppgave"} i boka, trykker du på ${aar ? "dagen" : "nummeret"} og markerer den som utført.</p><p data-stat></p><div class="rekke"><button class="knapp hoved" type="button" data-neste-dag></button></div><p class="liten">Oversikten huskes i nettleseren på denne enheten, uten innlogging. Den følger ikke med til en annen mobil eller PC.</p></div></section>
  <section class="band papir"><div class="inn aar">${grupper.map(([t, u, fra, til]) => `<section><h2>${t} <small>${u}</small></h2><div class="dager">${alle.slice(fra - 1, til).map(n => `<button type="button" data-dag="${n}">${n}</button>`).join("")}</div></section>`).join("")}</div></section><div class="dagvalg" data-valg role="region" aria-label="Valgt oppgave" hidden></div>`;
  let valgt = forst >= 1 && forst <= K.n ? forst : 0; const kn = $$("[data-dag]", ut), P = $("[data-valg]"), N = $("[data-neste-dag]");
  const navn = n => oppgavenavn(id, n) + (ekstra(n) ? ", " + ekstra(n).toLowerCase() : ""), vis = n => kn[n - 1].scrollIntoView({ block: "center" });
  const tegn = () => {
    const S = alle.map(n => status(id, n)), ferdig = S.map(x => ["uten", "hjelp", "merket"].includes(x.t)), lost = ferdig.filter(Boolean).length, neste = ferdig.indexOf(false) + 1;
    $("[data-antall]").textContent = lost === K.n ? `Alle de ${K.n} ${aar ? "dagene" : "oppgavene"} er løst. Gratulerer!` : lost ? `${lost} av ${K.n} ${ord} er løst.` : `Ingen ${ord} er løst ennå.`;
    $(".fremdrift i").style.width = lost / K.n * 100 + "%";
    const uten = S.filter(x => x.t === "uten").length;
    $("[data-stat]").innerHTML = `<b>Statistikk:</b> ${uten} løst uten hjelp på nett. ${antallTekst(hjelpSum(S.map(x => x.st)))} brukt til sammen.`;
    N.hidden = !neste; if (neste) { N.textContent = `Gå til ${oppgavenavn(id, neste).replace(/^[OD]/, c => c.toLowerCase())}`; N.onclick = () => { velg(neste); vis(neste); kn[neste - 1].focus({ preventScroll: true }); }; }
    kn.forEach((b, i) => { const n = i + 1, x = S[i]; b.className = x.t || (ekstra(n) ? "nott" : ""); b.setAttribute("aria-pressed", valgt === n); b.setAttribute("aria-label", navn(n) + ({ uten: ", løst uten hjelp", hjelp: ", løst med hjelp", merket: ", markert som utført", aapen: ", åpnet" }[x.t] || "")); });
    P.hidden = !valgt; if (!valgt) return;
    const x = S[valgt - 1], paaNett = x.t === "uten" || x.t === "hjelp", brukt = x.st ? ` ${antallTekst(x.st)} brukt.` : "";
    P.innerHTML = `<div class="inn"><p><b>${navn(valgt)}</b> ${paaNett ? "er løst på nett." : x.t === "merket" ? "er markert som utført." : x.igang ? "er påbegynt." : x.kode ? "er åpnet, men ikke løst." : "er ikke løst."}${brukt}${x.kode || x.t ? "" : " Skann QR-koden i boka for å løse den her."}</p><div class="rekke">${paaNett ? "" : `<button class="knapp${x.t === "merket" ? "" : " hoved"}" type="button" data-merk>${x.t === "merket" ? "Fjern markeringen" : "Marker som utført"}</button>`}${/^\d{15}$/.test(x.kode) ? `<a class="knapp" href="#${x.kode}">Åpne oppgaven</a>` : ""}<button class="knapp" type="button" data-lukkdag>Lukk</button></div></div>`;
  };
  const velg = n => { valgt = n; tegn(); };
  kn.forEach((b, i) => b.onclick = () => velg(valgt === i + 1 ? 0 : i + 1));
  P.onclick = e => { const n = valgt, k = id + ":" + n; if (e.target.closest("[data-merk]")) { if (lager.merket[k]) delete lager.merket[k]; else lager.merket[k] = 1; lagre(); tegn(); $("[data-merk]").focus({ preventScroll: true }); } else if (e.target.closest("[data-lukkdag]")) { velg(0); kn[n - 1].focus({ preventScroll: true }); } };
  tegn(); if (valgt) setTimeout(() => kn[0].isConnected && vis(valgt));
}
const mineBoker = () => Object.keys(BOKLISTE).filter(begynt);
const bokinfo = () => { const mine = mineBoker(); return `<section class="band gul" id="boka"><div class="inn stabel"><h2>Har du boka?</h2><p>Ved hver oppgave i sudokubøkene våre står det en QR-kode. Skann den med kameraet på mobilen, så åpner den samme oppgaven her.</p>${mine.length ? `<h3>Bøkene mine</h3><div class="mineboker">${mine.map(id => { const n = [...Array(BOKLISTE[id].n)].filter((_, i) => ["uten", "hjelp", "merket"].includes(status(id, i + 1).t)).length; return `<a href="${ovLenke(id)}"><b>${BOKLISTE[id].t}</b><span>${n} av ${BOKLISTE[id].n} løst. Se oversikten.</span></a>`; }).join("")}</div>` : ""}${mine.includes("aar") ? "" : `<p>Har du Årets sudoku-utfordring? <a href="#aar">Se årsoversikten</a>.</p>`}</div></section>`; };
async function bokside(kode) {
  ut.innerHTML = `<section class="band"><div class="inn stabel"><h1 tabindex="-1">Åpner oppgaven …</h1></div></section>`;
  let o = null, nett = false; try { o = await bokoppgave(kode); } catch (e) { nett = true; }
  if (location.hash.slice(1) !== kode) return;      // leseren har gått videre
  if (o) { if (!lager.bok[o.nokkel]) tell("aapnet", o.tittel); lager.bok[o.nokkel] = kode; delete lager.titler; lagre(); spill(null, o.nr, o); }
  else if (nett) { ut.innerHTML = `<section class="band"><div class="inn stabel"><h1 tabindex="-1">Fikk ikke hentet oppgaven</h1><p>Sjekk at du er på nett, og prøv igjen.</p><div class="rekke"><button class="knapp hoved" type="button" data-igjen>Prøv igjen</button></div></div></section>`; $("[data-igjen]").onclick = () => bokside(kode); }
  else ut.innerHTML = `<section class="band"><div class="inn stabel"><h1 tabindex="-1">Fant ikke oppgaven</h1><p>QR-koden ble ikke lest riktig. Skann den en gang til, i godt lys og med hele koden i bildet.</p><div class="rekke"><a class="knapp hoved" href="#oppgaver">Se de andre oppgavene</a></div></div></section>`;
  tittel();
}

/* ---------- Oppgaver ---------- */
const egenStat = () => {      // de egne oppgavene på siden, ikke bøkene
  const ids = [...NIVAA.flatMap(v => OPPGAVER[v.id].map((_, j) => v.id + "-" + (j + 1))), ...Object.keys(EKSTRA).flatMap(k => EKSTRA[k].map((_, j) => k + "-" + (j + 1)))], lost = ids.filter(k => lager.lost[k]);
  const st = ids.map(k => lager.lost[k] ? lager.stat[k] : lager.spill[k]).filter(Boolean), sum = hjelpSum(st); return lost.length || brukte(sum) ? `<p style="margin-bottom:18px"><b>Statistikk:</b> ${lost.length} av ${ids.length} løst. ${antallTekst(sum)} brukt til sammen.</p>` : ""; };
function oppgaver() {
  ut.innerHTML = `<section class="band"><div class="inn"><h1 tabindex="-1">Oppgaver</h1><p style="margin:14px 0 18px">60 egne sudokuer, tolv på hvert nivå. De blir litt vanskeligere for hvert nummer. Du kan stoppe når du vil og fortsette senere på samme maskin.</p>${dagensLenke()}${egenStat()}<p style="margin-bottom:34px">Har du boka? <a href="#boka">Skann QR-koden ved oppgaven</a>.</p>${NIVAA.map((v, i) => { const l = OPPGAVER[v.id], n = l.filter((_, j) => lager.lost[v.id + "-" + (j + 1)]).length;
    return `<div class="nivaa n${i}"><h2>${v.navn}</h2><p>${v.over} ${n ? `<b>${n} av ${l.length} løst.</b>` : ""}</p><div class="valgliste">${l.map((_, j) => { const id = v.id + "-" + (j + 1), lo = lager.lost[id], sp = lager.spill[id]; return `<a href="#oppgave-${id}" class="${lo ? "lost" : ""}" aria-label="${v.navn} ${j + 1}${lo ? ", løst" : sp ? ", påbegynt" : ""}">${j + 1}${lo ? "<small>løst</small>" : sp ? "<small>i gang</small>" : ""}</a>`; }).join("")}</div></div>`; }).join("")}<h2 style="margin:20px 0">Andre typer sudoku</h2>${Object.keys(EKSTRA).map(id => `<div class="nivaa n${SPOR[id].farge}"><h2>${SPOR[id].navn}</h2><p>${SPOR[id].kort} <a href="#kurs-${id}">Lær hvordan</a>.</p>${ovelser(id)}</div>`).join("")}</div></section>${bokinfo()}${bokband()}`;
}

const fargeruter = `<svg viewBox="0 0 22 22" width="22" height="22" aria-hidden="true"><rect x="1" y="1" width="9" height="9" rx="2" fill="#3c7a4c"/><rect x="12" y="1" width="9" height="9" rx="2" fill="#e9ab2e"/><rect x="1" y="12" width="9" height="9" rx="2" fill="#2f6fb0"/><rect x="12" y="12" width="9" height="9" rx="2" fill="#fff" stroke="#22282f" stroke-width="1.5"/></svg>`;
/* ---------- Dagens sudoku: #dagens (bygdemoro.no lenker hit, så adressen må ikke endres) ---------- */
/* En av de egne oppgavene stokket om etter datoen i Norge: tall, rader, kolonner og speiling. Da blir den ny hver dag, lik for alle, og like vanskelig som før. */
const DAGNIVAA = [4, 1, 1, 2, 2, 3, 3];      // søndag ekspert, mandag og tirsdag lett, onsdag og torsdag middels, fredag og lørdag vanskelig
const iDag = () => new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Oslo" }).format(new Date());
function dagens(dato) {
  const d = new Date(dato + "T12:00:00Z"), farge = DAGNIVAA[d.getUTCDay()]; let a = Math.round(d / 864e5) * 2654435761 >>> 0;
  const slump = k => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) % k; };
  const stokk = l => { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = slump(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const linjer = () => stokk([0, 1, 2]).flatMap(b => stokk([0, 1, 2]).map(i => b * 3 + i)), grunn = OPPGAVER[NIVAA[farge].id][slump(12)], tall = [0, ...stokk([1, 2, 3, 4, 5, 6, 7, 8, 9])], R = linjer(), K = linjer(), snu = slump(2);
  const par = grunn.map(o => R.flatMap(q => K.map(k => tall[o[snu ? k * 9 + q : q * 9 + k]])).join(""));
  return { dagens: true, id: "dagens-" + dato, farge, par, tittel: "Dagens sudoku", navn: "Dagens sudoku", nivaa: NIVAA[farge].navn, dato: new Intl.DateTimeFormat("nb-NO", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(d) };
}
const dagensLenke = () => { const o = dagens(iDag()); return `<a class="dagens" href="#dagens"><b>Dagens sudoku</b><span>${stor(o.dato)}. ${o.nivaa}.${lager.lost[o.id] ? " Du har løst den." : lager.spill[o.id] ? " Fortsett der du slapp." : ""}</span></a>`; };
/* ---------- Tid og Topplista ---------- */
/* Lista er felles og ligger i et Google-regneark (samme skript som spillene på bygdemoro.no). Nøkkelen er bok og nummer, aldri QR-koden.
   Svarer ikke lista, brukes lager.topp[id], de fem beste tidene på denne enheten: { n, t (sekunder) }. */
const TOPPURL = "https://script.google.com/macros/s/AKfycbwexIGA0HtRvzStUYHEL94_z9m4KcoHWOB97R_r9f1G1EaenoeWFnuBWZsIYRahg-f-/exec";
const toppNokkel = (id, bok, nr) => bok?.dagens ? "d" + id.slice(7).replaceAll("-", "") : bok ? `b-${bok.serie}-${nr}` : id;
async function hentTopp(o, mer = {}) {      // de fem beste, eller null når lista ikke svarer
  const c = new AbortController(), t = setTimeout(() => c.abort(), 12000);
  try { const d = await (await fetch(TOPPURL + "?" + new URLSearchParams({ spill: "sudoku", o, ...mer }), { signal: c.signal })).json(); return Array.isArray(d.topp) ? d.topp.filter(x => x && x.t > 0).slice(0, 5).map(x => ({ n: rens(x.n), t: +x.t })) : null; } catch (e) { return null; } finally { clearTimeout(t); }
}
const TOPPNAVN = "Topplista", tidTekst = t => { const h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s = String(Math.floor(t) % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`; };
const toppliste = (l, ny) => `<ol class="topp">${l.map(x => `<li${x === ny ? ` class="ny"` : ""}><b>${rens(x.n ?? x.navn)}</b><span>${tidTekst(x.t)}</span></li>`).join("")}</ol>`;
let tastlytter = null, stoppKlokke = null;
function spill(niv, nr, bok) {              // bok: oppgaven fra bokoppgave() når den er åpnet med QR-koden
  const E = !bok && Object.hasOwn(EKSTRA, niv) && EKSTRA[niv], x = E && E[nr - 1], vi = bok ? bok.farge : E ? SPOR[niv].farge : NIVAA.findIndex(v => v.id === niv), V = NIVAA[vi], par = bok ? bok.par : E ? x && [x.p, x.l] : V && OPPGAVER[niv][nr - 1]; if (!par) return oppgaver();
  const [p, l] = par, n = Math.sqrt(p.length), B = lagBrett({ ...(bok || x), n }), liten = n === 4, id = bok ? bok.id : niv + "-" + nr, dg = !!bok?.dagens, iBok = bok && !dg, gitt = [...p].map(Number), los = [...l].map(Number), tomt = () => Array(B.N).fill(0), antallNiv = E ? E.length : 12;
  const regel = B.bur ? "Tallet i hjørnet av et bur er summen av rutene i buret. Samme tall kan ikke stå to ganger i et bur." : B.diagonal ? "De to lange diagonalene skal også ha tallene 1 til 9." : liten ? `Hver rad, kolonne og boks skal ha ${B.ord ? "alle fire bildene" : "tallene 1 til 4"}.` : "";
  let S = lager.spill[id]; if (!S || !Array.isArray(S.v) || S.v.length !== B.N) S = { v: gitt.slice(), not: tomt(), strek: tomt(), auto: false };
  const bruk = hjelpAv(S);      // hint, sjekk og alle notater på denne sudokuen. Angre og ny start på en uløst oppgave nullstiller dem ikke
  let valgt = -1, tallmodus = !!lager.tallforst, valgtTall = -1, notat = false, hist = [], hint = null, feil = new Set(), ferdig = false;
  ut.innerHTML = `<section class="nivtopp band n${vi}"><div class="inn${iBok ? " medknapp" : ""}"><p>${dg ? `${stor(bok.dato)}, ${bok.nivaa.toLowerCase()}` : bok ? `<a href="#boka">Fra boka ${rens(bok.tittel)}</a>, ${rens(bok.nivaa).toLowerCase()}` : E ? `<a href="#kurs-${niv}">${SPOR[niv].navn}</a>` : `<a href="#oppgaver">Oppgaver</a>`}</p><h1 tabindex="-1">${bok ? rens(bok.navn || "Oppgave " + nr) : E ? "Oppgave " + nr : V.navn + " " + nr}</h1>${iBok ? `<a class="knapp tiloversikt" href="${ovLenke(bok.serie, nr)}">${fargeruter}Se oversikten</a>` : ""}</div></section><section class="band spillside"><div class="inn duo"><div class="stabel" data-b></div><div class="stabel"><div class="tast" data-t></div><div class="verktoy">${liten ? "" : `<button type="button" data-a="notat" aria-pressed="false">Notat</button>`}<button type="button" data-a="visk">Visk ut</button><button type="button" data-a="angre">Angre</button>${liten ? "" : `<button type="button" data-a="kand">Alle notater</button>`}<button type="button" data-a="sjekk">Sjekk</button><button type="button" class="hint" data-a="hint">Hint</button></div><div class="modus" role="group" aria-label="Rekkefølge"><button type="button" data-modus="0">Rute først</button><button type="button" data-modus="1">${B.ord ? "Bilde" : "Tall"} først</button></div><div class="svarfelt" data-svar><button type="button" class="ned" data-ned aria-label="Lukk meldingen">×</button><p class="melding" role="status" data-m></p><div class="rekke" data-h></div></div><p class="bruk" data-bruk></p><div data-topp></div>${regel ? `<p>${regel}</p>` : ""}${liten ? "" : `<p class="liten">Med «Rute først» velger du en rute og så tallet. Med «Tall først» velger du et tall og trykker på alle rutene som skal ha det. Med Notat på skriver du små kandidater. På tastatur bruker du piltaster, tall, N for notat og Backspace for å viske ut.</p>`}<button type="button" class="lenke" data-a="ny" style="justify-self:start">Start oppgaven på nytt</button></div></div></section>`;
  const m = $("[data-m]"), H = $("[data-h]"), si = (t, k = "") => { m.textContent = t; m.className = "melding " + k; };
  /* På mobil ligger tallene rett under sudokuen og meldingen under knappene. Hint, sjekk og «Løst» legges derfor nederst på skjermen til leseren trykker et annet sted. */
  const svar = $("[data-svar]"), senk = () => svar.classList.remove("flyt");
  const flyt = () => { if (!m.textContent || !matchMedia("(max-width:860px)").matches) return senk(); svar.classList.add("flyt"); const r = b.el.getBoundingClientRect(), over = r.bottom + 6 - svar.getBoundingClientRect().top; if (over > 0) scrollBy(0, over); else if (r.top < 4) scrollBy(0, Math.max(r.top - 4, over)); };
  $(".duo").addEventListener("click", e => { if (!svar.contains(e.target)) senk(); }, true);
  svar.addEventListener("click", e => e.target.closest("[data-ned]") ? senk() : flyt());
  const hvaer = B.ord ? "bilde" : "tall", valgtTekst = v => `${stor("" + T(B, v))} er valgt. Trykk på rutene som skal ha ${hvaer}et.`;
  const velg = i => {
    if (!tallmodus || ferdig) { valgt = valgt === i ? -1 : i; return tegn(); }
    valgt = -1;
    if (gitt[i]) { valgtTall = gitt[i]; si(valgtTekst(gitt[i])); return tegn(); }   // trykk på et fast tall velger det tallet
    if (valgtTall < 0) { si(`Velg et ${hvaer} først, og trykk så på rutene.`); return tegn(); }
    valgt = i; if (valgtTall) tall(valgtTall); else visk(); valgt = -1; tegn();
  };
  const settModus = m => { tallmodus = m; lager.tallforst = m; lagre(); valgt = -1; valgtTall = -1; hint = null; H.innerHTML = ""; si(m ? `Velg et ${hvaer}, og trykk på alle rutene som skal ha det.` : `Velg en rute, og så ${hvaer}et.`); tegn(); };
  const velgTall = v => { if (ferdig) return; valgtTall = valgtTall === v ? -1 : v; valgt = -1; if (hint) { hint = null; H.innerHTML = ""; } si(valgtTall < 0 ? `Velg et ${hvaer}.` : v ? valgtTekst(v) : "Trykk på rutene du vil viske ut."); tegn(); };
  const b = Rutenett(B, velg); b.el.addEventListener("flytt", e => { if (tallmodus) return; valgt = e.detail; tegn(); }); $("[data-b]").append(b.el);
  if (klasse(n)) $("[data-t]").classList.add(klasse(n)); $("[data-t]").innerHTML = taster(B) + `<div class="klokke${n === 9 ? "" : " rad"}" role="timer" aria-label="Tid" data-klokke></div>`;
  const kopi = () => ({ v: S.v.slice(), not: S.not.slice(), strek: S.strek.slice(), auto: S.auto });
  const husk = () => { hist.push(kopi()); if (hist.length > 300) hist.shift(); hint = null; H.innerHTML = ""; feil.clear(); };
  // Tiden går bare mens siden er synlig. Sudokuer som ble påbegynt før klokka kom, har ingen tid (null).
  let tid = lager.spill[id] ? lager.spill[id].tid ?? null : 0, sist = performance.now(), lagret = tid;
  const klokke = $("[data-klokke]"), visTid = () => { klokke.textContent = tid === null ? "" : tidTekst(tid); };
  const tikk = () => { const na = performance.now(), d = (na - sist) / 1000; sist = na; if (ferdig || tid === null || document.hidden) return; tid += Math.min(d, 2); visTid(); if (lager.spill[id] && tid - lagret > 5) lagreTid(); };
  const lagreTid = () => { if (ferdig || !lager.spill[id]) return; lagret = tid; lager.spill[id].tid = tid; lagre(); };
  const synlig = () => { if (document.hidden) { const d = (performance.now() - sist) / 1000; if (!ferdig && tid !== null) tid += Math.min(d, 2); lagreTid(); } sist = performance.now(); };
  const ur = setInterval(tikk, 500); document.addEventListener("visibilitychange", synlig); addEventListener("pagehide", lagreTid);
  stoppKlokke = () => { tikk(); lagreTid(); clearInterval(ur); document.removeEventListener("visibilitychange", synlig); removeEventListener("pagehide", lagreTid); stoppKlokke = null; };
  const tn = toppNokkel(id, bok, nr); let topp = null, svarer = null;      // topp: den felles lista. svarer: null mens den hentes
  const lista = () => svarer === false ? lager.topp[id] || [] : topp || [];
  const visTopp = ny => { const boks = $("[data-topp]"); if (!boks || !klokke.isConnected) return; const l = lista(); boks.innerHTML = `<h2 class="topptittel">${TOPPNAVN}</h2>${svarer === null ? "<p>Henter lista …</p>" : l.length ? toppliste(l, ny) : `<p>Ingen tider ennå. Bli den første.</p>`}<p class="liten">${svarer === false ? "Den felles lista svarer ikke nå, så du ser bare tidene fra denne enheten." : "De fem beste tidene på denne sudokuen, fra alle som løser den."} Bare den første gangen du løser den teller, og uten Hint.</p>`; };
  const hent = async () => { const l = await hentTopp(tn); svarer = !!l; if (l) topp = l; visTopp(); };
  const paaLista = () => forsteLosning && tid !== null && !bruk.h && (!dg || id === "dagens-" + iDag()) && (lista().length < 5 || Math.floor(tid) < lista()[4].t);
  let forsteLosning = !lager.lost[id];
  // Neste oppgave for den som ikke vil føre navn: [adresse, tekst]. I bøkene er det neste nummer, åpnet hvis leseren har skannet den før, ellers i oversikten.
  const neste = () => {
    if (iBok) { const n = nr + 1; if (n > BOKLISTE[bok.serie].n) return [ovLenke(bok.serie, nr), "gå til oversikten"]; const k = lager.bok[bokNokkel(bok.serie, n)]; return [/^\d{15}$/.test(k) ? "#" + k : `#oversikt-${bok.serie}-${n}`, "gå til neste"]; }
    const v = dg ? NIVAA[bok.farge].id : niv, l = dg ? OPPGAVER[v].findIndex((_, i) => !lager.lost[v + "-" + (i + 1)]) + 1 : nr < antallNiv ? nr + 1 : 0;
    return l ? [`#oppgave-${v}-${l}`, "gå til neste"] : ["#oppgaver", "gå til oppgavene"]; };
  const spoerNavn = () => { const kan = paaLista(); forsteLosning = false; if (!kan) return; const f = document.createElement("form"), t = Math.max(1, Math.floor(tid)); f.className = "navn";
    f.innerHTML = `<label for="kallenavn"><b>Tiden din kommer på ${TOPPNAVN}!</b> Hvilket kallenavn vil du bruke?</label><div class="rekke"><input id="kallenavn" maxlength="16" required autocomplete="nickname" enterkeyhint="done"><button class="knapp hoved">OK</button></div><small data-om>Alle kan se kallenavnet, så ikke bruk fullt navn.</small><a class="knapp" data-uten href="${neste()[0]}">Ikke registrer navn, ${neste()[1]}</a>`;
    f.elements[0].value = typeof lager.navn === "string" ? lager.navn : "";
    f.onsubmit = async e => { e.preventDefault(); const n = rens(f.elements[0].value).trim().slice(0, 16), ok = f.elements[1], om = $("[data-om]", f); if (!n || ok.disabled) return; lager.navn = n; lagre(); ok.disabled = true; om.textContent = "Sender …";
      const l = await hentTopp(tn, { h: "tid", n, t }); if (!l) { ok.disabled = false; om.textContent = "Lista svarte ikke, så tiden er ikke sendt. Prøv OK en gang til."; return; }
      topp = l; svarer = true; const ny = l.find(x => x.t === t && x.n === n) || l.find(x => x.t === t); visTopp(ny);
      const p = document.createElement("div"); p.className = "navn"; p.innerHTML = `<p role="status"><b>${ny ? `Du er nummer ${l.indexOf(ny) + 1} på ${TOPPNAVN}.` : "Noen andre rakk å bli raskere, så tiden kom ikke på lista."}</b></p>${toppliste(l, ny)}`; f.replaceWith(p); if (svar.classList.contains("flyt")) flyt(); };
    H.prepend(f); };
  const lagreSpill = () => { lager.spill[id] = { ...S, ...bruk, tid }; lagre(); };
  const visBruk = () => { $("[data-bruk]").innerHTML = `Hint: <b>${bruk.h}</b> Sjekk: <b>${bruk.s}</b>${liten ? "" : ` Alle notater: <b>${bruk.n}</b>`}`; };
  const tellBruk = k => { bruk[k]++; visBruk(); lagreSpill(); };
  const mulig = () => M.kandidater(B, S.v, S.strek);
  /* Kandidater brukeren selv har strøket i notatene regnes med, men aldri riktig tall */
  const strekFull = () => S.strek.map((s, i) => { let r = s; if (S.auto && !S.v[i] && S.not[i]) r |= M.kandidater(B, S.v)[i] & ~S.not[i]; return r & ~M.bit(los[i]); });
  function tegn() {
    const merk = {}, d = tallmodus ? valgtTall : valgt >= 0 && S.v[valgt];
    if (hint) { for (const i in hint.merk) legg(merk, [i], hint.merk[i]); }
    else if (tallmodus) { if (d > 0) S.v.forEach((v, i) => { if (v === d || S.not[i] & M.bit(d)) legg(merk, [i], v ? "lik" : "enh"); }); }
    else if (valgt >= 0) { legg(merk, B.ser[valgt], "enh"); if (d) legg(merk, S.v.flatMap((v, i) => v === d ? [i] : []), "lik"); }
    S.v.forEach((v, i) => { if (feil.has(i) || v && !gitt[i] && [...B.ser[i]].some(j => S.v[j] === v)) legg(merk, [i], "feil"); });
    if (valgt >= 0 && !ferdig && !tallmodus) legg(merk, [valgt], "valgt");
    b.tegn({ g: S.v, gitt, kand: S.not, strek: hint?.strek, merk });
    $$("[data-modus]").forEach(k => k.setAttribute("aria-pressed", !!+k.dataset.modus === tallmodus));
    $("[data-a=visk]").setAttribute("aria-pressed", tallmodus && valgtTall === 0);
    $$("[data-d]").forEach(k => k.setAttribute("aria-pressed", tallmodus && valgtTall === +k.dataset.d));
    $$("[data-d]").forEach(k => k.classList.toggle("ferdig", S.v.filter(v => v === +k.dataset.d).length >= n));
    $("[data-a=notat]")?.setAttribute("aria-pressed", notat); $("[data-a=angre]").disabled = !hist.length;
  }
  function sett(i, v) { S.v[i] = v; S.not[i] = 0; for (const j of B.ser[i]) S.not[j] &= ~M.bit(v); }
  function tall(v) {
    if (ferdig) return; if (valgt < 0) return si("Velg en rute først."); if (gitt[valgt]) return si("Den ruta var fylt fra start.");
    if (v > n) return; husk();
    if (notat && !S.v[valgt]) { S.not[valgt] ^= M.bit(v); si(""); }
    else if (notat) { hist.pop(); si("Visk ut tallet før du skriver notater i ruta."); }
    else if (S.v[valgt] === v) visk(true); else { if (S.v[valgt]) visk(true); sett(valgt, v); si([...B.ser[valgt]].some(j => S.v[j] === v) ? `${stor("" + T(B, v))} står allerede i en rute som denne ser.` : "", "nei"); if (!m.textContent) si(""); }
    lagreSpill(); tegn(); slutt();
  }
  function visk(stille) { if (valgt < 0 || gitt[valgt] || ferdig) return; if (!stille) { husk(); si(""); } S.v[valgt] = 0; S.not[valgt] = 0;
    if (S.auto) { const c = mulig(); S.not[valgt] = c[valgt]; } if (!stille) { lagreSpill(); tegn(); } }
  function slutt() {
    if (S.v.includes(0)) return;
    const gale = S.v.flatMap((v, i) => v !== los[i] ? [i] : []);
    if (gale.length) { feil = new Set(gale); si(`Alle rutene er fylt, men ${gale.length} ${gale.length === 1 ? "tall stemmer" : "tall stemmer"} ikke. De er røde.`, "nei"); flyt(); return tegn(); }
    tikk(); ferdig = true; hint = null; valgt = -1; if (!lager.lost[id]) { lager.stat[id] = { ...bruk }; tell("lost", bok ? bok.tittel : "På nett, " + (E ? SPOR[niv].navn : V.navn).toLowerCase(), { hint: bruk.h, sjekk: bruk.s, notater: bruk.n }); } lager.lost[id] = 1; delete lager.spill[id]; if (id === "ekspert-1") lager.leksjoner.arbeidsrekkefolge = 1; lagre(); tegn();
    si(id === "ekspert-1" ? "Løst! Du har bestått eksamen, og du kan nå alle teknikkene i kurset." : (liten ? "Bra jobbet! Alt er riktig." : "Løst! Alle tallene er riktige.") + (tid === null ? "" : ` Tiden ble ${tidTekst(tid)}.`) + (brukte(bruk) ? ` Du brukte ${antallTekst(bruk)}.` : " Du klarte det uten hjelp."), "ok");
    H.innerHTML = dg ? `<p>I morgen kommer det en ny.</p><a class="knapp hoved" href="#oppgaver">Flere oppgaver</a>` : bok ? `<p>Skann QR-koden ved neste oppgave i boka for å fortsette.</p><a class="knapp hoved" href="${ovLenke(bok.serie, nr)}">Se oversikten</a><a class="knapp" href="#oppgaver">Flere oppgaver på nett</a>` : nr < antallNiv ? `<a class="knapp hoved" href="#oppgave-${niv}-${nr + 1}">Neste oppgave</a><a class="knapp" href="#oppgaver">Alle oppgaver</a>` : `<a class="knapp hoved" href="#oppgaver">Velg et nytt nivå</a><a class="knapp" href="#butikk">200 til i boka</a>`;
    spoerNavn(); flyt();
  }
  function gi() {
    if (ferdig) return;
    const gale = S.v.flatMap((v, i) => v && v !== los[i] ? [i] : []);
    if (gale.length) { if (!hint?.gale) tellBruk("h"); hint = { gale: true, merk: legg({}, gale, "feil") }; si(`${gale.length === 1 ? `${B.ord ? "Bildet" : "Tallet"} i ${M.rute(n, gale[0])} stemmer` : `${gale.length} tall stemmer`} ikke. Rett det før du går videre.`, "nei"); H.innerHTML = `<button class="knapp" type="button">Fjern for meg</button>`; H.firstChild.onclick = () => { husk(); gale.forEach(i => { S.v[i] = 0; S.not[i] = 0; }); if (S.auto) { const c = mulig(); gale.forEach(i => S.not[i] = c[i]); } si(""); lagreSpill(); tegn(); }; return tegn(); }
    if (!hint || !hint.s) {
      const st = strekFull(), s = M.neste(B, S.v, M.kandidater(B, S.v, st)); if (!s) { if (!S.v.includes(0)) return; const c = mulig(), i = S.v.flatMap((v, i) => v ? [] : [i]).sort((a, b) => M.POP(c[a]) - M.POP(c[b]))[0];
        si("Alt stemmer så langt, men jeg finner ikke noe steg jeg kan forklare her. Vil du ha ett tall, så kommer du videre?"); H.innerHTML = `<button class="knapp hoved" type="button">Gi meg ett tall</button>`;
        H.firstChild.onclick = () => { tellBruk("h"); husk(); sett(i, los[i]); valgt = -1; si(`${stor("" + T(B, los[i]))} skal stå i ${M.rute(n, i)}.`); lagreSpill(); tegn(); slutt(); }; return; }
      tellBruk("h"); const f = M.forklar(B, s), E = s.bur ? s.bur.ruter : s.omraade ? s.omraade.ruter : s.enhet ? enhet(B, s.enhet) : s.linjer ? s.linjer.flatMap(e => enhet(B, e)) : s.fargeA ? [] : [s.midt ?? s.ruter[0]];
      hint = { s, f, st, merk: legg({}, E, s.enhet || s.linjer || s.bur || s.omraade ? "enh" : "pat") }; valgt = -1;
      si(f.vink); H.innerHTML = `<button class="knapp hoved" type="button">Forklar</button>`; H.firstChild.onclick = gi; return tegn();
    }
    if (hint.full) return; hint.full = true; const s = hint.s;
    if (s.stryk && !S.auto) { S.auto = true; }
    if (s.stryk) { S.strek = hint.st.slice(); const c = mulig(); S.not = S.v.map((v, i) => v ? 0 : c[i]); }
    if (s.fargeA) legg(legg(hint.merk, s.fargeA, "pat"), s.fargeB, "blaa"); else legg(hint.merk, s.ruter, s.sett ? "mal" : "pat"); if (s.stryk) { hint.strek = Object.fromEntries(s.stryk); legg(hint.merk, s.stryk.map(a => a[0]), "mal"); }
    m.className = "melding"; m.innerHTML = `<b>${M.NAVN[s.t]}.</b> `; m.append(hint.f.tekst);
    H.innerHTML = `<button class="knapp hoved" type="button">${s.sett ? `Sett inn ${T(B, s.sett[1])}` : "Stryk for meg"}</button>`;
    H.firstChild.onclick = () => { husk(); if (s.sett) sett(...s.sett); else for (const [i, k] of s.stryk) { S.strek[i] |= k; S.not[i] &= ~k; } si(""); lagreSpill(); tegn(); slutt(); };
    lagreSpill(); tegn();
  }
  const A = {
    notat() { notat = !notat; tegn(); }, visk() { tallmodus ? velgTall(0) : visk(); }, hint() { gi(); if (!ferdig) flyt(); },
    angre() { if (!hist.length || ferdig) return; S = hist.pop(); hint = null; feil.clear(); H.innerHTML = ""; si(""); lagreSpill(); tegn(); },
    kand() { if (ferdig) return; tellBruk("n"); husk(); S.auto = true; S.not = mulig(); si("Alle mulige kandidater er skrevet inn. Stryk etter hvert som du finner mønstre."); lagreSpill(); tegn(); },
    sjekk() { if (ferdig) return; if (S.v.some((v, i) => v && !gitt[i])) tellBruk("s"); hint = null; H.innerHTML = ""; feil = new Set(S.v.flatMap((v, i) => v && v !== los[i] ? [i] : [])); si(feil.size ? `${feil.size} tall stemmer ikke. ${feil.size === 1 ? "Det er rødt" : "De er røde"}.` : S.v.some((v, i) => v && !gitt[i]) ? "Alt stemmer så langt." : "Du har ikke fylt inn noe ennå.", feil.size ? "nei" : "ok"); flyt(); tegn(); },
    ny() { husk(); S = { v: gitt.slice(), not: tomt(), strek: tomt(), auto: false }; if (ferdig || tid === null) { tid = lagret = 0; sist = performance.now(); visTid(); } if (ferdig) { ferdig = false; Object.assign(bruk, hjelpAv()); } si("Oppgaven er nullstilt. Trykk Angre hvis du ikke mente det."); delete lager.spill[id]; if (brukte(bruk)) lagreSpill(); lagre(); visBruk(); tegn(); },
  };
  $(".duo").onclick = e => { const d = e.target.closest("[data-d]"), a = e.target.closest("[data-a]"), mo = e.target.closest("[data-modus]"); if (mo) settModus(!!+mo.dataset.modus); else if (d) (tallmodus ? velgTall : tall)(+d.dataset.d); else if (a) A[a.dataset.a](); };
  tastlytter = e => { if (e.ctrlKey || e.metaKey || e.altKey || $("#kurv").open || e.target.closest?.("input")) return; if (/^[1-9]$/.test(e.key) && +e.key <= n) { (tallmodus ? velgTall : tall)(+e.key); e.preventDefault(); } else if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") { A.visk(); e.preventDefault(); } else if ((e.key === "n" || e.key === "N") && !liten) A.notat(); };
  visTid(); visTopp(); hent(); visBruk(); si(lager.lost[id] && !lager.spill[id] ? `Du har løst denne før${lager.stat[id] ? `, med ${antallTekst(lager.stat[id])}` : ""}. Prøv gjerne igjen.` : lager.merket[iBok ? bok.serie + ":" + nr : ""] ? "Du har markert denne som utført." : lager.spill[id] ? "Velkommen tilbake. Fortsett der du slapp." : tallmodus ? `Velg et ${hvaer}, og trykk på alle rutene som skal ha det.` : "Trykk på en ledig rute for å begynne."); tegn();
}

/* ---------- Butikk ---------- */
const kr = n => n.toLocaleString("nb-NO") + " kr", epost = () => BUTIKK.epost.join("@");
function butikk() {
  const kjop = b => !BUTIKK.aapen || !b.pris ? `${b.pris ? `<p class="pris">${kr(b.pris)}</p>` : ""}<p><b>Boka kan snart bestilles her.</b> Spørsmål kan sendes til ${epost()}.</p>` : `<div class="rekke"><span class="pris">${kr(b.pris)}</span><button class="knapp hoved" type="button" data-kjop="${b.id}">Legg i kurven</button></div><p class="liten">Frakt ${kr(BUTIKK.frakt)} per bestilling, uansett antall. Betal med kort eller Vipps.</p>`;
  ut.innerHTML = `<section class="band"><div class="inn"><h1 tabindex="-1">Sudokubøkene</h1><p style="margin:14px 0 24px">Laget av Erik Eggum. Alle bøkene er i A4 med spiral, så de ligger flatt på bordet. Hver oppgave har én løsning, kan løses uten å gjette, og har en QR-kode som åpner den her på siden.</p><div class="hylle">${BOKER.map(b => `<button type="button" data-hylle="${b.id}"><img src="${b.bilde}" width="658" height="931" alt=""><span>${b.tittel}</span></button>`).join("")}</div>${BOKER.map(b => `<article class="vare" id="bok-${b.id}"><img src="${b.bilde}" width="658" height="931" alt="Omslaget til ${b.tittel}" loading="lazy"><div class="stabel"><h2 tabindex="-1">${b.tittel}</h2><p><b>${b.under}</b></p><ul class="fakta">${b.fakta.map(([a, c]) => `<li><b>${a}</b>${c}</li>`).join("")}</ul>${b.tekst.map(t => `<p>${t}</p>`).join("")}${kjop(b)}</div></article>`).join("")}</div></section>
  ${BUTIKK.aapen ? `<section class="band papir"><div class="inn stabel"><h2>Slik handler du</h2><div class="tre"><div><h3>Legg i kurven</h3><p>Opptil ${BUTIKK.maks} bøker i samme pakke. Vil du ha flere, send en e-post til ${epost()}.</p></div><div><h3>Betal hos Stripe</h3><p>Du skriver inn adressen og betaler med kort eller Vipps. Vi ser aldri kortnummeret ditt.</p></div><div><h3>Få boka i posten</h3><p>Bøkene sendes med Posten fra Leira i Valdres, til adresser i Norge.</p></div></div><p><a href="#vilkar">Les kjøpsvilkårene</a></p></div></section>` : ""}`;
}
const dlg = $("#kurv"), antall = () => Object.values(lager.kurv).reduce((a, n) => a + n, 0);
for (const k in lager.kurv) if (!BOKER.some(b => b.id === k && b.pris) || !(lager.kurv[k] > 0)) delete lager.kurv[k];
function kurvknapp() { $("#kurvant").textContent = antall(); $("#kurvknapp").setAttribute("aria-label", `Handlekurv, ${antall()} ${antall() === 1 ? "bok" : "bøker"}`); }
function visKurv(t = "", k = "") {
  const l = BOKER.filter(b => lager.kurv[b.id]), sum = l.reduce((a, b) => a + b.pris * lager.kurv[b.id], 0), n = antall();
  dlg.innerHTML = `<div class="kurvinn"><h2 id="kurvtittel">Handlekurv</h2>${l.length ? l.map(b => `<div class="linje"><img src="${b.bilde}" alt="" width="52" height="74"><div><b>${b.tittel}</b><br><span class="liten">${kr(b.pris)} per stk.</span><br><button class="lenke liten" type="button" data-fjern="${b.id}">Fjern</button></div><div class="antall" role="group" aria-label="Antall av ${b.tittel}"><button type="button" data-minus="${b.id}" aria-label="Én færre"${lager.kurv[b.id] < 2 ? " disabled" : ""}>−</button>${lager.kurv[b.id]}<button type="button" data-pluss="${b.id}" aria-label="Én til"${n >= BUTIKK.maks ? " disabled" : ""}>+</button></div></div>`).join("") + `<div class="sum"><span>${n} ${n === 1 ? "bok" : "bøker"}</span><span>${kr(sum)}</span><span>Frakt med Posten</span><span>${kr(BUTIKK.frakt)}</span><span class="tot">Å betale</span><span class="tot">${kr(sum + BUTIKK.frakt)}</span></div>` : "<p>Kurven er tom.</p>"}<div class="rekke">${l.length ? `<button class="knapp hoved" type="button" data-kasse>Til kassen</button>` : ""}<button class="knapp" type="button" data-lukk>${l.length ? "Handle mer" : "Lukk"}</button></div><p class="melding ${k}" role="status">${t}</p></div>`;
  if (!dlg.open) dlg.showModal();
}
async function kasse(knapp) {
  knapp.disabled = true;
  try {
    const r = await fetch(BUTIKK.kasseUrl, { method: "POST", body: new URLSearchParams({ type: "kasse", kurv: JSON.stringify(Object.entries(lager.kurv).map(([id, antall]) => ({ id, antall }))) }) }), d = await r.json();
    if (!/^https:\/\/checkout\.stripe\.com\//.test(d.url || "")) throw 0; location.href = d.url;
  } catch (e) { visKurv(`Kassen svarer ikke akkurat nå. Prøv igjen om litt, eller bestill på e-post til ${epost()}.`, "nei"); }
}
document.addEventListener("click", e => {
  const t = e.target, q = a => t.closest(`[data-${a}]`), K = lager.kurv; let x;
  if (t.closest("#hopp")) { e.preventDefault(); return ut.focus(); }
  if (t.closest("#kurvknapp")) return visKurv();
  if (x = q("hylle")) { const v = $("#bok-" + x.dataset.hylle); v.scrollIntoView(); return $("h2", v).focus({ preventScroll: true }); }
  if (x = q("kjop")) { if (antall() < BUTIKK.maks) K[x.dataset.kjop] = (K[x.dataset.kjop] || 0) + 1; lagre(); kurvknapp(); return visKurv(); }
  if (!dlg.contains(t)) return;
  if (t === dlg || q("lukk")) return dlg.close(); if (x = q("kasse")) return kasse(x);
  if (x = q("pluss")) K[x.dataset.pluss]++; else if (x = q("minus")) K[x.dataset.minus]--; else if (x = q("fjern")) delete K[x.dataset.fjern]; else return;
  lagre(); kurvknapp(); visKurv();
});
function tilbakeFraStripe() {
  const q = new URLSearchParams(location.search), k = q.get("kjopt"), a = q.has("avbrutt"); if (!k && !a) return;
  history.replaceState(null, "", location.pathname + location.hash);
  if (a) return visKurv();
  if (/^cs_(test|live)_[A-Za-z0-9]+$/.test(k)) { lager.kurv = {}; lagre(); kurvknapp();
    if (BUTIKK.kasseUrl && navigator.sendBeacon) navigator.sendBeacon(BUTIKK.kasseUrl, new URLSearchParams({ type: "kjopt", session: k }));
    dlg.innerHTML = `<div class="kurvinn"><h2 id="kurvtittel">Takk for bestillingen</h2><p>Betalingen er på plass, og kvitteringen er på vei til e-posten din. Bøkene sendes med Posten innen tre virkedager.</p><div class="rekke"><button class="knapp hoved" type="button" data-lukk>Tilbake til siden</button></div></div>`; dlg.showModal(); }
}
const selger = "Eggum AS, org.nr. 991&nbsp;554&nbsp;750, Garlivegen 311, 2920 Leira i Valdres";
function vilkar() {
  ut.innerHTML = `<section class="band"><div class="inn"><h1 tabindex="-1">Kjøpsvilkår</h1><div class="jus"><div><h3>Selger</h3><p>${selger}. E-post: ${epost()}.</p></div><div><h3>Pris og betaling</h3><p>Prisene står i norske kroner. Frakten er ${kr(BUTIKK.frakt)} per bestilling og vises i kurven før du betaler. Du betaler med kort eller Vipps i Stripes kasse.</p></div><div><h3>Levering</h3><p>Bøkene sendes med Posten fra Leira innen tre virkedager, til adresser i Norge. Du får kvittering på e-post.</p></div><div><h3>Angrerett</h3><p>Du har 14 dagers angrerett fra du mottar boka (angrerettloven). Gi beskjed på e-post og send boka tilbake i samme stand. Du betaler returporto. Vi betaler tilbake hele kjøpesummen, også frakten ut, innen 14 dager etter at vi har fått beskjed.</p></div><div><h3>Feil og skader</h3><p>Er boka skadet eller trykket feil, sender vi en ny uten kostnad for deg. Du har reklamasjonsrett etter forbrukerkjøpsloven. Blir vi ikke enige, kan du klage til <a href="https://www.forbrukertilsynet.no">Forbrukertilsynet</a>.</p></div></div></div></section>`;
}
function personvern() {
  ut.innerHTML = `<section class="band"><div class="inn"><h1 tabindex="-1">Personvern</h1><div class="jus"><div><h3>Hvem er ansvarlig</h3><p>${selger}. Spørsmål sendes til ${epost()}.</p></div><div><h3>Kurset og oppgavene</h3><p>Fremgangen din, påbegynte oppgaver, tidene og kallenavnet ditt${BUTIKK.aapen ? " og kurven" : " og valg"} lagres bare i din egen nettleser, og du trenger ingen konto. Sletter du nettleserdata, forsvinner det.${TELLER.url ? "" : " Ingenting av det sendes til oss, bortsett fra det du selv fører på Topplista."}</p></div><div><h3>Topplista</h3><p>Lista med de beste tidene er felles, og alle kan se den. Fører du opp tiden din, lagrer vi kallenavnet du skriver, tiden og hvilken sudoku det gjelder, i et regneark hos Google. Lista hentes fra Google når du åpner en sudoku, og da ser Google IP-adressen din. Vil du ha et navn fjernet, send en e-post til ${epost()}.</p></div>${TELLER.url ? `<div><h3>Teller</h3><p>Vi teller besøk, fullførte leksjoner og hvor mange oppgaver som blir åpnet og løst, med antall hint, sjekk og «Alle notater». For hvert besøk noterer vi tidspunktet, siden, hvor du kom fra, og om du bruker mobil, nettbrett eller PC. Vi lagrer ikke IP-adressen, og ingenting kjenner deg igjen til neste besøk. Tallene føres i et regneark hos Google.</p></div>` : ""}${BUTIKK.aapen ? `<div><h3>Når du kjøper en bok</h3><p>Stripe tar imot betalingen og sender oss navn, adresse, e-post og telefonnummer. Vi bruker opplysningene til å sende boka og svare på spørsmål. Bestillingen føres i et regneark hos Google. Opplysninger i regnskapet oppbevares så lenge bokføringsloven krever.</p></div>` : ""}<div><h3>Nettsiden</h3><p>Siden bruker ingen informasjonskapsler. Den driftes av GitHub Pages, og skrifttypene hentes fra Google Fonts. Begge ser IP-adressen din når siden lastes.</p></div><div><h3>Dine rettigheter</h3><p>Du kan be om innsyn, retting og sletting ved å sende en e-post. Du kan klage til <a href="https://www.datatilsynet.no">Datatilsynet</a>.</p></div></div></div></section>`;
}

/* ---------- Ruting ---------- */
let forste = true;
const tittel = () => { const h = location.hash.slice(1), t = $("h1", ut); document.title = h && h !== "hjem" && t ? t.textContent + " – Sudokurs.no" : "Sudokurs.no"; };
function gaa() {
  const h = location.hash.slice(1), o = h.match(/^oppgave-([a-z]+)-(\d+)$/), bk = /^\d{6,}$/.test(h), ov = h.match(/^oversikt-([a-z]+)(?:-(\d+))?$/); if (h === "prov" || h === "innhold") return;
  tastlytter = null; if (stoppKlokke) stoppKlokke(); if (dlg.open) dlg.close();
  if (h.startsWith("leksjon-")) leksjon(h.slice(8)); else if (h.startsWith("kurs-")) nivaakurs(h.slice(5)); else if (o) spill(o[1], +o[2]); else if (bk) bokside(h);
  else if (ov) oversikt(ov[1], +ov[2] || 0); else ({ kurs, oppgaver, aar: () => oversikt("aar"), boka: oppgaver, dagens: () => { const o = dagens(iDag()); spill("", 0, o); }, butikk, vilkar: BUTIKK.aapen ? vilkar : butikk, personvern }[h] || hjem)();
  const aktiv = /^(kurs|leksjon)/.test(h) ? "#kurs" : bk || /^(oppgave|boka|oversikt|dagens$|aar$)/.test(h) ? "#oppgaver" : h === "butikk" ? "#butikk" : "";
  $$("header nav a").forEach(a => a.getAttribute("href") === aktiv ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const t = $("h1", ut); tittel();
  if (!forste) { scrollTo(0, 0); t && t.focus({ preventScroll: true }); }
  if (h === "boka") $("#boka").scrollIntoView(); forste = false;
}
document.addEventListener("keydown", e => tastlytter && tastlytter(e));
addEventListener("hashchange", gaa);
$("#kurvknapp").hidden = $("#vilkarlenke").hidden = !BUTIKK.aapen;
kurvknapp(); gaa(); if (BUTIKK.aapen) tilbakeFraStripe();
}
