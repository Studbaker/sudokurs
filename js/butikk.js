/* Nettbutikken. Virker som på valdresbok.no: kurven ligger i nettleseren, «Til kassen» sender bare bok-id og antall
   til et Apps Script, som regner ut prisen, oppretter betalingen hos Stripe og svarer med adressen til kassen.
   Prisene her er bare til visning. Det er prisene i Apps Script-et som trekkes. */
const BUTIKK = {
  aapen: false,            // false skjuler priser, kurv og kjøpsvilkår. Sett til true når prisene og kassen er klare
  kasseUrl: null,          // Apps Script-adressen (…/exec). null = forslag, ingen kan bestille
  eksempelpris: true,      // sett til false når prisene er bestemt
  frakt: 65, maks: 8,      // som på valdresbok.no
  epost: ["post", "valdresbok.no"],
};
const BOKER = [
  { id: "valdres-sudoku", tittel: "Valdres-sudoku", under: "200 oppgaver med Valdres-quiz som hint", pris: 249, bilde: "img/valdres-sudoku.jpg",
    fakta: [["200", "oppgaver"], ["4", "nivåer"], ["2", "per side"]],
    tekst: ["Femti oppgaver på hvert nivå, fra Lett til Ekspert, to på hver side med god plass til notater. Teknikkene lærer du gratis her på siden, og boka har en QR-kode til kurset for hvert nivå.", "Står du fast, slår du opp et spørsmål om Valdres bak i boka. Svarer du riktig, får du et tall. Hintene er frivillige, og alle oppgavene kan løses uten.", "Alle oppgavene kan også løses her på siden. Skann QR-koden ved oppgaven, så åpner den på mobilen."] },
  { id: "valdres-sudoku-junior", tittel: "Valdres-sudoku junior", under: "144 oppgaver i 6 × 6, fra lett til vanskelig", pris: 179, bilde: "img/junior.jpg",
    fakta: [["144", "oppgaver"], ["3", "nivåer"], ["A4", "store ruter"]],
    tekst: ["Seks rader, seks kolonner og tallene 1 til 6. En fin start for barn, og for voksne som vil ha noe kort til kaffen.", "Reglene står først i boka og fasiten bakerst. QR-koder åpner hver oppgave her på siden, og et eget lite kurs lærer bort teknikkene."] },
];
