/* Nettbutikken. Kurven ligger i nettleseren, «Til kassen» sender bare bok-id og antall til Apps Script-et for sudokurs.no
   (bygg/sudokurs-apps-script.js). Det regner ut prisen, oppretter betalingen hos Stripe og svarer med adressen til kassen.
   Prisene her er bare til visning. Det er prisene i Apps Script-et som trekkes, så de må endres begge steder. */
const BUTIKK = {
  kasseUrl: null,          // Apps Script-adressen (…/exec). null = ingen kan bestille
  frakt: 65, maks: 8,      // som på valdresbok.no
  epost: ["post", "valdresbok.no"],
};
const BOKER = [      // pris: null = ikke bestemt. Alle er i A4 med spiral
  { id: "valdres-sudoku", tittel: "Valdres-sudoku", under: "200 oppgaver med Valdres-quiz som hint", pris: null, bilde: "img/valdres-sudoku.jpg",
    fakta: [["200", "oppgaver"], ["4", "nivåer"], ["2", "per side"], ["130", "sider"]],
    tekst: ["Femti oppgaver på hvert nivå, fra lett til ekspert, med god plass til notater.", "Står du fast, slår du opp et spørsmål om Valdres bak i boka. Svarer du riktig, får du et tall. Hintene er frivillige, og alle oppgavene kan løses uten."] },
  { id: "valdres-sudoku-stor-skrift", tittel: "Valdres-sudoku stor skrift", under: "100 oppgaver med Valdres-quiz som hint", pris: null, bilde: "img/stor-skrift.jpg",
    fakta: [["100", "oppgaver"], ["4", "nivåer"], ["1", "per side"], ["140", "sider"]],
    tekst: ["Hver sudoku fyller hele bredden av siden, med store tall som er lette å lese og plass til egne notater under.", "Boka går fra lett til ekspert, og også her kan du svare på spørsmål om Valdres for å få et tall."] },
  { id: "valdres-sudoku-junior", tittel: "Valdres-sudoku junior", under: "144 oppgaver i 6 × 6, fra lett til vanskelig", pris: null, bilde: "img/junior.jpg",
    fakta: [["144", "oppgaver"], ["3", "nivåer"], ["6", "per side"], ["44", "sider"]],
    tekst: ["Seks rader, seks kolonner og tallene 1 til 6. En fin start for barn, og for voksne som vil ha noe kort til kaffen.", "Reglene står først i boka, og et eget lite kurs her på siden lærer bort teknikkene."] },
  { id: "hytte-sudoku", tittel: "Hytte-sudoku", under: "120 oppgaver fra lett til ekspert", pris: null, bilde: "img/hytte.jpg",
    fakta: [["120", "oppgaver"], ["4", "nivåer"], ["2", "per side"], ["76", "sider"]],
    tekst: ["Til dager da tåka ligger tett, eller kaffen er varm. De første oppgavene klarer de fleste, og de siste kan ta en hel regnværsdag.", "Bakerst er det en liste der alle på hytta kan føre opp hva de har løst."] },
  { id: "sudoku-for-eksperter", tittel: "Sudoku for eksperter", under: "120 vanskelige oppgaver", pris: null, bilde: "img/eksperter.jpg",
    fakta: [["120", "oppgaver"], ["3", "typer"], ["2", "per side"], ["74", "sider"]],
    tekst: ["Her er det ingen oppvarming. Førti klassiske, førti diagonale der også diagonalene skal ha tallene 1 til 9, og førti killer-sudokuer der bare summene er gitt.", "Alle kan løses med logikk. Teknikkene lærer du gratis i kurset for mester, diagonal og killer."] },
  { id: "arets-sudoku-utfordring", tittel: "Årets sudoku-utfordring", under: "365 oppgaver, én for hver dag", pris: null, bilde: "img/arets-utfordring.jpg",
    fakta: [["365", "oppgaver"], ["4", "nivåer"], ["4", "per side"], ["134", "sider"]],
    tekst: ["Hver uke begynner lett og ender med ukas nøtt, og oppgavene blir vanskeligere utover året.", "Dagene har nummer og ikke dato, så du kan begynne når som helst. Du krysser av i årsoversikten, og bakerst ligger diplomet."] },
];
BUTIKK.aapen = !!BUTIKK.kasseUrl && BOKER.some(b => b.pris);      // priser, kurv og kjøpsvilkår vises først når kassen er koblet til
