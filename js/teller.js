/* Aktivitetsteller, på samme måte som på valdresbok.no: korte signaler til et Apps Script, som teller opp i et Google-regneark.
   Bare hva som skjedde: besøk, leksjon fullført, oppgave åpnet med QR-kode og oppgave løst. Ingen informasjonskapsler,
   ingen IP-adresse, ingenting som kjenner igjen leseren, og aldri koden fra boka. Skriptet ligger i bygg/sudokurs-apps-script.js.
   Egne besøk telles ikke etter at du én gang har åpnet sudokurs.no/?ikketell i nettleseren. sudokurs.no/?tell slår det på igjen. */
const TELLER = { url: null };      // Apps Script-adressen (…/exec). null = ingenting sendes
const tell = (() => {
  let av = false;
  try {
    const q = new URLSearchParams(location.search);
    if (q.has("ikketell")) localStorage.setItem("sudokurs_ikketell", "1");
    if (q.has("tell")) localStorage.removeItem("sudokurs_ikketell");
    av = !!localStorage.getItem("sudokurs_ikketell");
  } catch (e) {}
  return (type, hva, mer = {}) => { if (!av && TELLER.url && navigator.sendBeacon) navigator.sendBeacon(TELLER.url, new URLSearchParams({ type, hva, ...mer })); };
})();
{
  const ua = navigator.userAgent, h = location.hash.slice(1); let fra = "";
  try { fra = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
  if (fra === location.hostname) fra = "";
  tell("besok", /^\d{6,}$/.test(h) ? "QR-kode i boka" : /^[a-z0-9-]{1,60}$/.test(h) ? h : "hjem", {
    fra: /FBAN|FBAV|FB_IAB/.test(ua) || /(^|\.)(facebook|fb|messenger)\.com$/.test(fra) ? "Facebook" : /Instagram/.test(ua) || /(^|\.)instagram\.com$/.test(fra) ? "Instagram" : /(^|\.)google\./.test(fra) ? "Google" : fra || "Direkte/ukjent",
    enhet: /iPad|Tablet/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 1 ? "Nettbrett" : /Mobi|iPhone|Android/.test(ua) ? "Mobil" : "PC" });
}
