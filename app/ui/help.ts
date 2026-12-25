import { $ } from "./dom";

const MOUSE: [string, string][] = [
  ["Glisare stânga", "Rotire în jurul mașinii"],
  ["Rotiță", "Apropiere / depărtare"],
  ["Buton central / dreapta", "Panoramare"],
  ["Mouse peste piesă", "Numele ei și ce face dublu clicul"],
  ["Click", "Selectează piesa; deasupra ei apar acțiunile (Deschide, Centrează, Izolează, Ascunde). Izolează apăsat din nou readuce tot; ce ascunzi revine cu „Arată tot”"],
  ["Dublu click", "Deschide / închide ușile, capota, portbagajul, geamurile; altfel centrează"],
  ["Butonul Diagnoză", "Alegi simptomul; vezi cauzele din manual (cap. 17), cine le poate rezolva și piesele implicate"],
];

const KEYS: [string, string][] = [
  ["W A S D", "Deplasare (Shift = rapid, Q / Z = sus / jos)"],
  ["F", "Centrează pe selecție"],
  ["E", "Acționează: deschide / închide"],
  ["O", "Deschide / închide tot"],
  ["H", "Ascunde selecția"],
  ["X", "Transparență X-Ray"],
  ["M", "Puncte de întreținere"],
  ["L", "Lumini"],
  ["R", "Vedere implicită"],
  ["1 … 8", "Vederi: perspectivă, față, profil, spate, sus, dedesubt, habitaclu, motor"],
  ["Spațiu", "Pornește / oprește rotirea automată"],
  ["/", "Căutare"],
  ["Tab", "Ascunde / arată panoul lateral"],
  ["Ctrl + Z", "Anulează ultima acțiune"],
  ["F8", "Captură 1920×1080"],
  ["F11", "Ecran complet"],
  ["Esc", "Înapoi / închide fișa"],
];

const rows = (list: [string, string][]) =>
  `<table>${list.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${v}</td></tr>`).join("")}</table>`;

export function initHelp() {
  $("#help-body").innerHTML = `
    <section><h4>Mouse</h4>${rows(MOUSE)}
      <h4 style="margin-top:16px">Statut de precizie</h4>
      <table>
        <tr><td><span class="badge documentat">Documentat</span></td><td>confirmat de un document tehnic citat</td></tr>
        <tr><td><span class="badge reconstituit">Reconstituit</span></td><td>estimat din fotografii calibrate</td></tr>
        <tr><td><span class="badge didactic">Didactic</span></td><td>simplificat pentru explicație</td></tr>
        <tr><td><span class="badge neverificat">Neverificat</span></td><td>necesită documentare</td></tr>
      </table>
    </section>
    <section><h4>Tastatură</h4>${rows(KEYS)}</section>
    <p class="note">Proiect educațional neoficial, fără legătură cu Automobile Dacia sau Renault.
    Datele tehnice sunt afișate numai cu sursă; ce nu este documentat este marcat ca atare.
    Fotografiile de referință provin de pe Wikimedia Commons, sub licențele autorilor.</p>`;
}

export function toggleHelp() {
  const d = $<HTMLDialogElement>("#help");
  if (d.open) d.close();
  else d.showModal();
}
