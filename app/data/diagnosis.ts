/**
 * Fault finding: symptom → causes → remedy, from the manual's Chapter 17 tables
 * (Tab. 17.1–17.7, pp. 182–220). Texts are short paraphrases; every symptom and cause
 * carries its page. `owner` mirrors the table's column "Poate fi executat de posesor":
 * true when the owner can do it, false when the table says workshop only.
 *
 * Only systems that exist in the model are listed (the horn, heater motor and
 * cut-out relay tables are left out). Parts that v0.3 will model are named in PLANNED.
 */
import type { ManualRef } from "./workshop";

export type System =
  | "motor"
  | "racire"
  | "alimentare"
  | "aprindere"
  | "electric"
  | "ambreiaj"
  | "cutie"
  | "directie"
  | "frane"
  | "suspensie";

export const SYSTEM_LABEL: Record<System, string> = {
  motor: "Motor",
  racire: "Răcire",
  alimentare: "Alimentare",
  aprindere: "Aprindere",
  electric: "Instalație electrică",
  ambreiaj: "Ambreiaj",
  cutie: "Cutie de viteze și transmisie",
  directie: "Direcție",
  frane: "Frâne",
  suspensie: "Punți și suspensie",
};

export interface Cause {
  text: string;
  fix: string;
  /** the owner can do it (table column "posesor" = Da) */
  owner: boolean;
  /** parts to highlight; the first one is where a click on the cause goes */
  parts: string[];
  ref: ManualRef;
}

export interface Symptom {
  id: string;
  system: System;
  title: string;
  /** extra words people may type when searching */
  aliases?: string[];
  ref: ManualRef;
  causes: Cause[];
}

const pair = (b: string, axle: "f" | "s") => [`${b}_${axle}s`, `${b}_${axle}d`];

/** Ids of parts v0.3 still has to model; a unit test checks the rest exist. */
export const PLANNED = ["frana_mana", "conducte_frana", "esapament"] as const;

const WHEELS = ["roata_fs", "roata_fd", "roata_ss", "roata_sd"];
const FRONT_WHEELS = ["roata_fs", "roata_fd"];
const FRONT_ARMS = [...pair("brat_inf", "f"), ...pair("brat_sup", "f")];
const SHOCKS = [...pair("amortizor", "f"), ...pair("amortizor", "s")];
const CALIPERS = pair("etrier", "f");
const DISCS = pair("disc_frana", "f");
const DRUMS = pair("tambur", "s");
const WHEEL_CYL = pair("cilindru_roata", "s");
const STUBS = pair("fuzeta", "f");
const IGNITION = ["distribuitor", "bobina", "fise_bujii", "bujii"];

const c = (text: string, fix: string, owner: boolean, parts: string[], p: number): Cause => ({
  text,
  fix,
  owner,
  parts,
  ref: { p },
});

export const SYMPTOMS: Symptom[] = [
  // ------------------------------------------------------------- Tab. 17.1 engine
  {
    id: "nu_porneste_demaror",
    system: "motor",
    title: "Demarorul nu rotește motorul",
    aliases: ["nu pornește", "nu porneste", "nu se învârte", "cheia nu face nimic"],
    ref: { p: 182, fig: "tab. 17.1" },
    causes: [
      c("Baterie descărcată (sub 9 V)", "Reîncărcare", true, ["baterie"], 182),
      c(
        "Baterie cu elemente sulfatate sau scurtcircuitate",
        "Verificare, înlocuire elemente sau baterie",
        false,
        ["baterie"],
        182,
      ),
      c(
        "Contacte baterie–demaror slăbite, murdare sau oxidate",
        "Curățare, strângere cleme și borne",
        true,
        ["baterie", "demaror"],
        182,
      ),
      c("Contactele comutatorului demarorului uzate", "Înlocuire", false, ["demaror"], 182),
      c(
        "Pinionul (bendixul) nu cuplează pe coroana volantului",
        "Reglarea cursei pinionului sau înlocuire",
        false,
        ["demaror"],
        182,
      ),
      c("Solenoidul demarorului ars", "Înlocuire", false, ["demaror"], 183),
    ],
  },
  {
    id: "fara_scanteie",
    system: "aprindere",
    title: "Demarorul merge, dar nu e scânteie la bujii",
    aliases: ["nu pornește", "nu porneste", "fără scânteie", "nu face scânteie"],
    ref: { p: 183, fig: "tab. 17.1" },
    causes: [
      c(
        "Fișa centrală bobină–distribuitor desfăcută, udă, oxidată sau ruptă",
        "Rebranșare, uscare, curățare",
        true,
        ["fise_bujii", "bobina", "distribuitor"],
        183,
      ),
      c(
        "Circuitul de înaltă tensiune face masă",
        "Înlăturarea contactului cu masa; bobina se înlocuiește dacă defectul e în ea",
        true,
        ["bobina", "fise_bujii"],
        183,
      ),
      c(
        "Rotorul sau capacul distribuitorului face masă ori e fisurat",
        "Curățare ploturi, înlocuire capac sau rotor",
        true,
        ["distribuitor"],
        183,
      ),
    ],
  },
  {
    id: "scanteie_slaba",
    system: "aprindere",
    title: "Demarorul merge, scânteia e slabă",
    aliases: ["pornește greu", "porneste greu"],
    ref: { p: 183, fig: "tab. 17.1" },
    causes: [
      c("Contactele ruptorului oxidate sau cu crater", "Curățare sau înlocuire", false, ["distribuitor"], 183),
      c(
        "Legături slăbite sau oxidate în circuitul primar",
        "Curățare, strângere",
        true,
        ["bobina", "distribuitor"],
        183,
      ),
      c("Condensator defect", "Înlocuire", true, ["distribuitor"], 183),
      c("Bujii ancrasate sau cu electrozii prea depărtați", "Curățare, distanța 0,6–0,7 mm", true, ["bujii"], 183),
      c("Bobina nu dă scânteie la pornire", "Verificare la banc, înlocuire", false, ["bobina"], 183),
      c("Contactele ruptorului prea depărtate", "Reglare la 0,4–0,5 mm", false, ["distribuitor"], 183),
    ],
  },
  {
    id: "fara_benzina",
    system: "alimentare",
    title: "Demarorul merge, nu vine benzină (sau prea puțină)",
    aliases: ["nu pornește", "nu porneste", "nu trage benzină"],
    ref: { p: 183, fig: "tab. 17.1" },
    causes: [
      c(
        "Conducta înfundată sau rezervorul gol",
        "Suflare cu aer, alimentare",
        false,
        ["pompa_benzina", "buson_rezervor"],
        183,
      ),
      c("Pompa de benzină defectă", "Reparare sau înlocuire", false, ["pompa_benzina"], 184),
      c("Aer la racordurile pompei", "Fixarea racordurilor", false, ["pompa_benzina"], 184),
    ],
  },
  {
    id: "amestec_sarac_pornire",
    system: "alimentare",
    title: "Nu pornește: amestec prea sărac",
    ref: { p: 184, fig: "tab. 17.1" },
    causes: [
      c("Jiclor principal sau de ralanti înfundat", "Suflare", true, ["carburator"], 184),
      c(
        "Aer fals între carburator, galerie și chiulasă",
        "Strângere piulițe, garnituri noi",
        true,
        ["carburator", "galerie"],
        184,
      ),
      c("Apă în benzină", "Înlocuirea benzinei cu cea prescrisă", true, ["buson_rezervor", "carburator"], 184),
    ],
  },
  {
    id: "motor_inecat",
    system: "alimentare",
    title: "Nu pornește: amestec prea bogat (motor „înecat”)",
    aliases: ["înecat", "inecat", "miroase a benzină"],
    ref: { p: 184, fig: "tab. 17.1" },
    causes: [
      c(
        "Motor înecat după șoc și pedală",
        "Demaror câte cel mult 5 s cu pauze de 10 s, șocul împins, pedala apăsată complet",
        true,
        ["carburator"],
        184,
      ),
      c("Cuiul obturator din camera plutitorului nu închide", "Curățare sau înlocuire", false, ["carburator"], 185),
      c("Nivel prea ridicat în camera de nivel constant", "Reglarea nivelului", false, ["carburator"], 185),
    ],
  },
  {
    id: "lichid_in_cilindri",
    system: "motor",
    title: "Lichid de răcire în cilindri",
    aliases: ["fum alb", "scade antigelul", "garnitură chiulasă"],
    ref: { p: 185, fig: "tab. 17.1" },
    causes: [
      c(
        "Chiulasa nestrânsă",
        "Strângere la cald și reglarea jocului la culbutori (valori în manual)",
        false,
        ["chiulasa"],
        185,
      ),
      c("Garnitura de chiulasă arsă", "Înlocuire", false, ["chiulasa"], 185),
    ],
  },
  {
    id: "esapament_infundat",
    system: "motor",
    title: "Nu pornește deși scânteia și carburația sunt bune",
    ref: { p: 185, fig: "tab. 17.1" },
    causes: [
      c("Eșapament înfundat", "Desfundare colector, țeavă, tobă", false, ["esapament", "toba_finala", "galerie"], 185),
    ],
  },
  {
    id: "ralanti_neregulat",
    system: "motor",
    title: "Merge neregulat la ralanti",
    aliases: ["ralanti", "se îneacă la relanti", "tremură"],
    ref: { p: 185, fig: "tab. 17.1" },
    causes: [
      c("Jiclor de ralanti înfundat", "Scoatere și suflare", true, ["carburator"], 185),
      c(
        "Aer fals la carburator sau colector, garnitură arsă",
        "Strângere, garnitură nouă",
        false,
        ["carburator", "galerie"],
        185,
      ),
      c("Ralanti dereglat", "Reglare", false, ["carburator"], 185),
      c("Electrozii bujiilor prea apropiați", "Distanța 0,6–0,7 mm", true, ["bujii"], 186),
      c("Joc prea mic la culbutori", "Reglare la cald", false, ["capac_culbutori"], 186),
      c("Supape neetanșe sau arc de supapă rupt", "Șlefuire, înlocuire", false, ["chiulasa"], 186),
      c("Cilindri și segmenți uzați", "Reparație cămăși–pistoane", false, ["bloc_motor"], 186),
    ],
  },
  {
    id: "rateuri_carburator_evacuare",
    system: "aprindere",
    title: "Rateuri în carburator și la evacuare, sub sarcină",
    aliases: ["rateuri", "pocnește", "se oprește"],
    ref: { p: 186, fig: "tab. 17.1" },
    causes: [
      c(
        "Avans prea mic, regulatoarele de avans defecte",
        "Punerea la punct a aprinderii, verificarea curbelor de avans",
        false,
        ["distribuitor"],
        186,
      ),
      c(
        "Scântei slabe: bobina sau contactele ruptorului",
        "Curățare ruptor, verificare sau înlocuire bobină",
        false,
        ["bobina", "distribuitor"],
        187,
      ),
    ],
  },
  {
    id: "rateuri_carburator",
    system: "alimentare",
    title: "Rateuri numai în carburator",
    aliases: ["rateuri", "pocnește în carburator"],
    ref: { p: 187, fig: "tab. 17.1" },
    causes: [
      c(
        "Jiclor principal înfundat, apă sau alimentare insuficientă",
        "Suflare jicloare, curățarea filtrului",
        false,
        ["carburator", "pompa_benzina"],
        187,
      ),
      c(
        "Supapă de admisie sau culbutor gripat, tijă îndoită",
        "Deblocare, înlocuire",
        false,
        ["capac_culbutori", "chiulasa"],
        187,
      ),
      c("Bujii prea calde (alt tip decât cel prescris)", "Bujiile prescrise", true, ["bujii"], 187),
      c(
        "Motor prea rece (fără termostat)",
        "Termostatul e obligatoriu; iarna, husă la radiator",
        true,
        ["termostat", "radiator"],
        187,
      ),
      c(
        "Rezervor gol sau bușonul rezervorului înfundat",
        "Alimentare, desfundarea bușonului",
        true,
        ["buson_rezervor"],
        187,
      ),
      c(
        "Pompa de benzină: aer fals, supape neetanșe, membrană spartă",
        "Înlăturarea cauzei",
        false,
        ["pompa_benzina"],
        187,
      ),
    ],
  },
  {
    id: "rateuri_evacuare",
    system: "aprindere",
    title: "Rateuri numai la evacuare",
    aliases: ["rateuri", "pocnește în eșapament"],
    ref: { p: 188, fig: "tab. 17.1" },
    causes: [
      c(
        "Întreruperi în circuitul de aprindere la turații mari",
        "Verificarea circuitului și a conductorilor",
        false,
        IGNITION,
        188,
      ),
      c("Nu funcționează toate bujiile", "Verificare, înlocuire", false, ["bujii"], 188),
      c(
        "Fișele nu respectă ordinea de aprindere",
        "Fișele în ordinea 1-3-4-2",
        true,
        ["fise_bujii", "distribuitor"],
        188,
      ),
      c("Supape de evacuare arse, fără joc sau gripate", "Șlefuire, înlocuire", false, ["chiulasa"], 188),
      c("Aprinderea nepusă la punct", "Punere la punct", false, ["distribuitor"], 188),
    ],
  },
  {
    id: "aprindere_intermitenta",
    system: "aprindere",
    title: "Aprindere cu întreruperi",
    aliases: ["se taie", "sacadat"],
    ref: { p: 188, fig: "tab. 17.1" },
    causes: [
      c("Contactul mobil al ruptorului blocat sau lamela ruptă", "Contacte noi", false, ["distribuitor"], 188),
      c("Conductori de joasă tensiune slăbiți sau rupți", "Control, înlocuire", false, ["bobina", "distribuitor"], 188),
      c("Capacul distribuitorului sau rotorul fisurat", "Înlocuire", true, ["distribuitor"], 188),
      c("Izolatorul unei bujii străpuns", "Bujii noi", false, ["bujii"], 188),
      c("Came uzate pe axul distribuitorului", "Înlocuirea axului", false, ["distribuitor"], 189),
    ],
  },
  {
    id: "supraincalzire",
    system: "racire",
    title: "Motorul se supraîncălzește",
    aliases: ["fierbe", "temperatură mare", "acul în roșu", "se încinge"],
    ref: { p: 189, fig: "tab. 17.1" },
    causes: [
      c(
        "Cureaua ventilatorului slăbită sau ruptă",
        "Întindere sau înlocuire",
        true,
        ["curea_ventilator", "pompa_apa", "ventilator"],
        189,
      ),
      c("Termostat defect sau montat greșit", "Înlocuire, montare corectă", false, ["termostat"], 189),
      c("Radiator sau circuit înfundat", "Desfundare, aerisire", false, ["radiator", "furtunuri_racire"], 189),
      c(
        "Pierderi de lichid la radiator, racorduri sau vas",
        "Remediere, aerisire",
        false,
        ["radiator", "furtunuri_racire", "vas_expansiune"],
        189,
      ),
      c(
        "Pori în cămăși (vasul de expansiune se umple repede)",
        "Set cămăși–pistoane–garnituri nou",
        false,
        ["bloc_motor", "vas_expansiune"],
        189,
      ),
      c("Aprinderea nepusă la punct, avans dereglat", "Punere la punct, control avans", false, ["distribuitor"], 189),
      c("Amestec prea sărac sau prea bogat", "Control alimentare, jicloare, nivel", false, ["carburator"], 189),
    ],
  },
  {
    id: "lipsa_putere",
    system: "motor",
    title: "Motorul nu are putere",
    aliases: ["nu trage", "slab", "fără putere"],
    ref: { p: 190, fig: "tab. 17.1" },
    causes: [
      c("Filtrul de aer înfundat", "Suflare, element nou", false, ["filtru_aer"], 190),
      c("Pedala de accelerație nu face cursa completă", "Remediere", false, ["carburator"], 190),
      c("Joc greșit la culbutori, came sau tacheți uzați", "Reglare, înlocuire", false, ["capac_culbutori"], 190),
      c("Eșapament parțial înfundat", "Desfundare de la tobă spre colector", false, ["esapament", "toba_finala"], 190),
      c("Benzină cu cifră octanică prea mică", "Benzina prescrisă", true, ["buson_rezervor"], 190),
      c(
        "Aprinderea nu se face la timp (avans, came, bujii)",
        "Punere la punct, curățare bujii",
        false,
        ["distribuitor", "bujii"],
        190,
      ),
      c(
        "Compresie mică: cilindri, segmenți, supape",
        "Măsurarea compresiei, reparație",
        false,
        ["bloc_motor", "chiulasa"],
        191,
      ),
    ],
  },
  {
    id: "zgomot_arbore_cotit",
    system: "motor",
    title: "Lovituri metalice înfundate care cresc cu turația",
    aliases: ["bate motorul", "zgomot motor", "cuzineți"],
    ref: { p: 191, fig: "tab. 17.1" },
    causes: [
      c(
        "Joc la palierele arborelui cotit sau joc axial mare",
        "Cuzineți, rectificare, semiinele",
        false,
        ["bloc_motor"],
        191,
      ),
      c("Volant slab fixat", "Șuruburi noi, strângere la cuplu", false, ["bloc_motor"], 192),
      c(
        "Ungere insuficientă, presiune mică",
        "Revizia pompei de ulei și a canalelor",
        false,
        ["pompa_ulei", "filtru_ulei"],
        192,
      ),
      c("Ulei diluat sau necorespunzător", "Uleiul prescris", true, ["buson_ulei", "joja_ulei"], 192),
    ],
  },
  {
    id: "zgomot_biele",
    system: "motor",
    title: "Bătăi de biele (la trecerea de la turație mare la mică, la rece)",
    aliases: ["bate motorul", "biele"],
    ref: { p: 192, fig: "tab. 17.1" },
    causes: [
      c("Joc la cuzineții de bielă", "Rectificare manetoane, cuzineți noi", false, ["bloc_motor"], 192),
      c("Presiune mică a uleiului", "Revizia circuitului de ungere", false, ["pompa_ulei"], 193),
      c("Ulei diluat", "Uleiul prescris", true, ["buson_ulei", "joja_ulei"], 193),
    ],
  },
  {
    id: "zgomot_pistoane",
    system: "motor",
    title: "Bătăi la turație mică (pistoane, bolțuri)",
    ref: { p: 193, fig: "tab. 17.1" },
    causes: [c("Jocuri la bolț, piston, segmenți", "Set cămăși–pistoane complet", false, ["bloc_motor"], 193)],
  },
  {
    id: "zgomot_distributie",
    system: "motor",
    title: "Țăcănit metalic la distribuție (supape, tacheți, lanț)",
    aliases: ["țăcăne", "taca", "supape", "culbutori"],
    ref: { p: 193, fig: "tab. 17.1" },
    causes: [
      c("Joc foarte mare la culbutori", "Reglare la cald", false, ["capac_culbutori"], 193),
      c("Arcuri de supapă rupte, șurub de reglaj stricat", "Înlocuire", false, ["capac_culbutori", "chiulasa"], 193),
      c("Came uzate, tacheți cu joc", "Arbore cu came, rectificare", false, ["bloc_motor"], 194),
      c("Lanț și pinioane de distribuție uzate", "Înlocuire", false, ["bloc_motor"], 194),
    ],
  },
  {
    id: "detonatie",
    system: "motor",
    title: "Ardere detonantă („țiuie” la accelerare)",
    aliases: ["detonație", "cuie", "bate în cuie"],
    ref: { p: 194, fig: "tab. 17.1" },
    causes: [
      c("Benzină cu cifră octanică mică", "Benzina prescrisă", true, ["buson_rezervor"], 194),
      c("Calamină în camere și pe pistoane", "Rulare în regim normal pentru autocurățare", false, ["chiulasa"], 194),
      c("Avans prea mare", "Punere la punct", false, ["distribuitor"], 194),
    ],
  },
  {
    id: "consum_benzina",
    system: "alimentare",
    title: "Consum exagerat de benzină",
    aliases: ["consumă mult", "consum mare"],
    ref: { p: 194, fig: "tab. 17.1" },
    causes: [
      c(
        "Nivel prea mare în cameră, jicloare decalibrate, pompa de accelerație dereglată",
        "Reglare, înlocuire jicloare",
        false,
        ["carburator"],
        194,
      ),
      c("Clapeta de aer (șocul) nu se deschide complet", "Reglare", false, ["carburator"], 194),
      c("Filtrul de aer înfundat", "Curățare, înlocuire", false, ["filtru_aer"], 195),
      c("Aprinderea întârziată sau intermitentă", "Verificare, reglare", false, IGNITION, 195),
      c("Motor prea rece", "Termostat, husă la radiator", false, ["termostat"], 195),
      c(
        "Joc mare la culbutori, compresie insuficientă",
        "Reglare, reparație",
        false,
        ["capac_culbutori", "bloc_motor"],
        195,
      ),
      c("Mod de conducere neeconomic", "Recomandările din manual", true, [], 195),
    ],
  },
  {
    id: "consum_ulei",
    system: "motor",
    title: "Consum exagerat de ulei",
    aliases: ["mănâncă ulei", "scade uleiul", "fum albastru"],
    ref: { p: 195, fig: "tab. 17.1" },
    causes: [
      c("Pierderi la simeringuri (palierul 1, capacul distribuției)", "Simeringuri noi", false, ["bloc_motor"], 195),
      c("Cilindri, pistoane, segmenți uzați", "Set cămăși–pistoane", false, ["bloc_motor"], 196),
      c("Supape de admisie cu joc în ghiduri", "Supape sau ghiduri noi", false, ["chiulasa"], 196),
      c("Ulei de calitate inferioară", "Uleiul prescris", true, ["buson_ulei"], 196),
      c("Prea puțin sau prea mult ulei", "Nivel la semnul de sus al jojei", true, ["joja_ulei", "buson_ulei"], 196),
    ],
  },
  {
    id: "presiune_ulei",
    system: "motor",
    title: "Presiune mică a uleiului",
    aliases: ["martor ulei", "presiune ulei", "se aprinde uleiul"],
    ref: { p: 196, fig: "tab. 17.1" },
    causes: [
      c("Ulei prea puțin în baie", "Completare cu aceeași marcă", true, ["joja_ulei", "buson_ulei", "baie_ulei"], 196),
      c("Pinioanele pompei de ulei uzate", "Înlocuire", false, ["pompa_ulei"], 196),
      c("Supapa de refulare a pompei blocată", "Curățare, verificarea arcului", false, ["pompa_ulei"], 196),
      c("Motor supraîncălzit", "Înlăturarea cauzei", false, ["radiator", "termostat"], 196),
    ],
  },

  // ------------------------------------------------------------- Tab. 17.2 clutch (workshop only)
  {
    id: "ambreiaj_patineaza",
    system: "ambreiaj",
    title: "Ambreiajul patinează",
    aliases: ["patinează", "turează fără să tragă", "miroase a ars"],
    ref: { p: 197, fig: "tab. 17.2" },
    causes: [
      c("Joc la pedală prea mic sau deloc", "Reglarea jocului", false, ["ambreiaj"], 197),
      c("Plăci supraîncălzite", "Lăsat să se răcească", false, ["ambreiaj"], 197),
      c(
        "Garnituri de fricțiune cu ulei, plăci uzate, diafragmă ruptă",
        "Spălare sau înlocuire",
        false,
        ["ambreiaj"],
        197,
      ),
    ],
  },
  {
    id: "ambreiaj_nu_debreiaza",
    system: "ambreiaj",
    title: "Nu debreiază sau debreiază greu",
    aliases: ["nu intră vitezele", "scrâșnește la schimbare"],
    ref: { p: 197, fig: "tab. 17.2" },
    causes: [
      c("Joc la pedală prea mare", "Reglare", false, ["ambreiaj"], 197),
      c("Disc blocat, bate sau caneluri uzate", "Deblocare, verificare, înlocuire", false, ["ambreiaj"], 197),
      c("Rulment de presiune gripat", "Înlocuire", false, ["ambreiaj"], 197),
    ],
  },
  {
    id: "ambreiaj_socuri",
    system: "ambreiaj",
    title: "Ambreiază cu șocuri",
    ref: { p: 197, fig: "tab. 17.2" },
    causes: [c("Arcuri de amortizare rupte sau caneluri uzate", "Disc nou", false, ["ambreiaj"], 197)],
  },
  {
    id: "ambreiaj_zgomot",
    system: "ambreiaj",
    title: "Zgomot la apăsarea pedalei de ambreiaj",
    ref: { p: 197, fig: "tab. 17.2" },
    causes: [c("Rulment de presiune uzat", "Înlocuire", false, ["ambreiaj"], 197)],
  },

  // ------------------------------------------------------------- Tab. 17.3 gearbox
  {
    id: "cutie_zgomot",
    system: "cutie",
    title: "Zgomot în cutie sau diferențial (șuierat, lovituri)",
    aliases: ["urlă cutia", "zgomot cutie"],
    ref: { p: 198, fig: "tab. 17.3" },
    causes: [
      c("Lipsă de ulei", "Completare cu uleiul prescris", false, ["cutie_viteze"], 198),
      c("Rulmenți uzați, șuruburile coroanei slăbite", "Înlocuire, strângere, reglaje", false, ["cutie_viteze"], 198),
    ],
  },
  {
    id: "cutie_supraincalzire",
    system: "cutie",
    title: "Cutia se încălzește",
    ref: { p: 198, fig: "tab. 17.3" },
    causes: [
      c("Nivel de ulei foarte scăzut", "Completare până la bușonul lateral", true, ["cutie_viteze"], 198),
      c("Joc la pinioane, uzuri, reziduuri metalice", "Reglaje, spălare, reparație", false, ["cutie_viteze"], 198),
    ],
  },
  {
    id: "viteze_greu",
    system: "cutie",
    title: "Vitezele intră greu",
    aliases: ["nu intră viteza", "schimbător greu"],
    ref: { p: 199, fig: "tab. 17.3" },
    causes: [
      c(
        "Comanda montată greșit, selector uzat, furci care culisează greu",
        "Remontare, înlocuire",
        false,
        ["cutie_viteze"],
        199,
      ),
      c("Ambreiaj defect", "Vezi ambreiajul", false, ["ambreiaj"], 199),
    ],
  },
  {
    id: "viteze_sar",
    system: "cutie",
    title: "Vitezele sar singure",
    aliases: ["sare din viteză", "iese viteza"],
    ref: { p: 199, fig: "tab. 17.3" },
    causes: [
      c("Furcă îndoită, bile de zăvorâre uzate, uzuri generale", "Înlocuire", false, ["cutie_viteze"], 199),
      c("Levierul dereglat", "Reglaj", false, ["cutie_viteze"], 200),
    ],
  },
  {
    id: "cutie_pierderi_ulei",
    system: "cutie",
    title: "Pierderi de ulei din cutie",
    ref: { p: 200, fig: "tab. 17.3" },
    causes: [
      c("Prea mult ulei și supapa de suprapresiune blocată", "Nivel corect, supapă nouă", false, ["cutie_viteze"], 200),
      c("Garnituri de etanșare uzate", "Înlocuire", false, ["cutie_viteze"], 200),
      c("Bușonul de golire nestrâns sau cu filetul stricat", "Bușon nou", true, ["cutie_viteze"], 200),
    ],
  },
  {
    id: "smucituri_transmisie",
    system: "cutie",
    title: "Smucituri cu zgomot la plecare și la decelerare",
    aliases: ["planetare", "cuplaje", "tripodă"],
    ref: { p: 200, fig: "tab. 17.3" },
    causes: [
      c("Cuplajele axelor planetare cu joc sau tripodă ruptă", "Axă planetară nouă", false, ["cutie_viteze"], 200),
    ],
  },

  // ------------------------------------------------------------- Tab. 17.4 steering
  {
    id: "directie_batai",
    system: "directie",
    title: "Bătăi în direcție",
    aliases: ["bate volanul", "joc în volan"],
    ref: { p: 201, fig: "tab. 17.4" },
    causes: [
      c("Unghiurile roților din față dereglate", "Controlul unghiurilor", false, [...FRONT_WHEELS, ...STUBS], 201),
      c("Joc la rulmenții roților din față", "Reglarea jocului", false, DISCS, 201),
      c("Roți dezechilibrate", "Echilibrare", false, FRONT_WHEELS, 201),
      c("Rotulele direcției uzate", "Rotule noi", false, ["bielete_directie"], 201),
    ],
  },
  {
    id: "directie_grea",
    system: "directie",
    title: "Direcția e grea sau trage lateral",
    aliases: ["volan greu", "trage stânga", "trage dreapta"],
    ref: { p: 201, fig: "tab. 17.4" },
    causes: [
      c("Presiunea în pneuri greșită", "Față 1,5 at, spate 1,7 at", true, WHEELS, 201),
      c("Joc anormal la angrenajul cremalierei", "Reglare", false, ["caseta_directie"], 201),
      c("Fuzetă sau brațe deformate", "Înlocuire", false, [...STUBS, ...FRONT_ARMS], 201),
    ],
  },
  {
    id: "shimmy",
    system: "directie",
    title: "Roțile din față oscilează (shimmy)",
    aliases: ["vibrează volanul", "joacă roțile"],
    ref: { p: 201, fig: "tab. 17.4" },
    causes: [
      c("Joc la rulmenții roților din față", "Reglare sau înlocuire", false, DISCS, 201),
      c("Roți dezechilibrate sau unghiuri greșite", "Echilibrare, unghiuri", false, FRONT_WHEELS, 201),
      c("Caseta de direcție slăbită sau defectă", "Fixare sau înlocuire", false, ["caseta_directie"], 201),
      c("Jante deformate", "Înlocuire", true, FRONT_WHEELS, 201),
    ],
  },
  {
    id: "directie_zgomot",
    system: "directie",
    title: "Zgomote la rulare, mai ales în viraje",
    aliases: ["scârțâie în viraj", "pneurile fluieră"],
    ref: { p: 201, fig: "tab. 17.4" },
    causes: [
      c("Pneurile fluieră: presiune sau unghiuri greșite", "Presiune, unghiuri", false, WHEELS, 201),
      c("Fuzetă deformată", "Înlocuire", false, STUBS, 201),
      c("Caseta slăbită", "Poziționare, strângere, paralelism", false, ["caseta_directie"], 201),
      c("Lipsă de ulei în casetă", "Completare cu ulei de aceeași calitate", true, ["caseta_directie"], 201),
      c(
        "Articulații sferice slăbite, tampoanele barei stabilizatoare distruse",
        "Înlocuire, strângere",
        false,
        ["bielete_directie", "bara_stab_fata"],
        201,
      ),
    ],
  },

  // ------------------------------------------------------------- Tab. 17.5 brakes
  {
    id: "pedala_elastica",
    system: "frane",
    title: "Pedala de frână e elastică, fără efect",
    aliases: ["pedală moale", "nu frânează", "pedala se duce"],
    ref: { p: 202, fig: "tab. 17.5" },
    causes: [
      c("Aer în circuit", "Aerisire", true, ["pompa_frana", "conducte_frana"], 202),
      c("Furtunuri deteriorate sau umflate", "Înlocuire", false, ["conducte_frana"], 202),
      c(
        "Orificiul de aer din capacul rezervorului înfundat",
        "Curățarea capacului, aerisire",
        true,
        ["pompa_frana"],
        202,
      ),
      c("Lichid necorespunzător (se vaporizează)", "Lichidul prescris", false, ["pompa_frana"], 202),
    ],
  },
  {
    id: "frane_blocate",
    system: "frane",
    title: "Frânele rămân blocate fără apăsarea pedalei",
    aliases: ["frânează singură", "se încing roțile"],
    ref: { p: 202, fig: "tab. 17.5" },
    causes: [
      c("Arcurile de rapel ale saboților spate slabe sau rupte", "Înlocuire", false, DRUMS, 202),
      c("Orificiul compensator al pompei de frână obturat", "Curățare, spălare cu spirt", false, ["pompa_frana"], 202),
      c("Frâna de mână reglată greșit", "Reglare", false, ["frana_mana", ...DRUMS], 202),
      c("Mers cu frâna de mână trasă, saboți blocați", "Deblocare, piese noi", false, DRUMS, 202),
    ],
  },
  {
    id: "pedala_grea",
    system: "frane",
    title: "Pedala de frână e tare",
    ref: { p: 203, fig: "tab. 17.5" },
    causes: [
      c("Frâna de mână trasă", "Eliberare", true, ["frana_mana"], 203),
      c("Pistonul pompei de frână blocat", "Spălarea întregului sistem", false, ["pompa_frana"], 203),
      c("Tija pistonului reglată prea strâns", "Cursa liberă a pedalei 5 mm", false, ["pompa_frana"], 203),
      c("Axul pedalei gripat", "Rectificare, ungere", false, ["pompa_frana"], 203),
    ],
  },
  {
    id: "pedala_lunga",
    system: "frane",
    title: "Cursa pedalei de frână prea lungă",
    ref: { p: 203, fig: "tab. 17.5" },
    causes: [
      c("Rezervorul fără lichid", "Completare", true, ["pompa_frana"], 203),
      c("Aer în circuit", "Aerisire", false, ["pompa_frana", "conducte_frana"], 203),
      c("Cursa liberă prea mare", "Reglare", false, ["pompa_frana"], 203),
      c("Garnitura pompei de frână uzată", "Înlocuire, aerisire", false, ["pompa_frana"], 203),
      c("Tamburi subțiați prin rectificări", "Înlocuire", false, DRUMS, 203),
    ],
  },
  {
    id: "trage_la_franare",
    system: "frane",
    title: "La frânare mașina trage într-o parte",
    aliases: ["trage stânga la frână", "trage dreapta la frână"],
    ref: { p: 203, fig: "tab. 17.5" },
    causes: [
      c("Pistonul unui etrier blocat", "Curățare, ungere specială sau etrier nou", false, CALIPERS, 203),
      c(
        "Plăcuțele dezlipite sau blocate în suporți",
        "Plăcuțe noi, jocul față de suport conform manualului",
        false,
        CALIPERS,
        203,
      ),
      c("Cilindru de roată spate ruginit sau cu pierderi", "Set de garnituri, piese noi", false, WHEEL_CYL, 203),
      c(
        "Conductă metalică lovită, turtită sau înfundată",
        "Curățare sau înlocuire, aerisire",
        false,
        ["conducte_frana"],
        204,
      ),
    ],
  },
  {
    id: "franare_slaba",
    system: "frane",
    title: "Frânare slabă",
    ref: { p: 204, fig: "tab. 17.5" },
    causes: [
      c("Pierderi de lichid la cilindrii de roată", "Curățare, piese noi, aerisire", false, WHEEL_CYL, 204),
      c(
        "Garnituri de fricțiune unsuroase",
        "Curățarea discurilor și tamburilor, plăcuțe sau saboți noi",
        false,
        [...DISCS, ...DRUMS],
        204,
      ),
    ],
  },
  {
    id: "scartait_frana",
    system: "frane",
    title: "Frânele scârțâie",
    aliases: ["scârțâit", "fluieră frâna"],
    ref: { p: 204, fig: "tab. 17.5" },
    causes: [
      c(
        "Plăcuțe noi sau material depus pe suprafețe",
        "Curățarea garniturilor și discurilor",
        false,
        [...CALIPERS, ...DISCS],
        204,
      ),
      c("Plăcuțe uzate de tot, suportul freacă discul", "Plăcuțe noi", false, [...CALIPERS, ...DISCS], 204),
      c("Joc prea mare al etrierului în suporți", "Cale de reglaj", false, CALIPERS, 204),
    ],
  },

  // ------------------------------------------------------------- Tab. 17.6 axles and suspension
  {
    id: "uzura_pneuri",
    system: "suspensie",
    title: "Pneurile din față se uzează anormal",
    aliases: ["uzură pneuri", "mănâncă cauciucurile", "geometrie"],
    ref: { p: 205, fig: "tab. 17.6" },
    causes: [
      c(
        "Uzură pe interior, mașina șerpuiește: cădere prea mică",
        "Reglarea unghiului de cădere",
        false,
        [...FRONT_WHEELS, ...FRONT_ARMS],
        205,
      ),
      c(
        "Uzură pe exterior, direcție instabilă: cădere prea mare",
        "Reglarea unghiului de cădere",
        false,
        [...FRONT_WHEELS, ...FRONT_ARMS],
        205,
      ),
      c(
        "Uzură pe tot exteriorul: roți închise (deschidere negativă)",
        "Valorile prescrise",
        false,
        [...FRONT_WHEELS, "bielete_directie"],
        206,
      ),
      c(
        "Uzură pe interior, mers instabil: deschidere prea mare",
        "Valorile prescrise",
        false,
        [...FRONT_WHEELS, "bielete_directie"],
        206,
      ),
    ],
  },
  {
    id: "suspensie_zgomot",
    system: "suspensie",
    title: "Zgomote în suspensie, mai ales în viraj sau la plecare",
    aliases: ["bocănește", "zgomot roți", "scârțâie suspensia"],
    ref: { p: 206, fig: "tab. 17.6" },
    causes: [
      c("Rulmenții roților fără vaselină, uzați", "Vaselină sau rulmenți noi", false, DISCS, 206),
      c(
        "Bara stabilizatoare slăbită",
        "Strângere, flexiblocuri noi",
        false,
        ["bara_stab_fata", "bara_stab_spate"],
        206,
      ),
      c("Amortizoare cu pierderi de ulei sau slab fixate", "Înlocuire sau fixare", false, SHOCKS, 206),
      c("Brațele nestrânse la cuplu", "Strângere", false, FRONT_ARMS, 207),
      c("Arcuri așezate greșit pe taler", "Repoziționare", false, [...pair("arc", "f"), ...pair("arc", "s")], 207),
    ],
  },
  {
    id: "batai_roti",
    system: "suspensie",
    title: "Bătăi la roți",
    ref: { p: 207, fig: "tab. 17.6" },
    causes: [
      c("Presiune inegală în pneuri", "Presiunea prescrisă", true, WHEELS, 207),
      c("Amortizoare fără ulei", "Înlocuire", false, SHOCKS, 207),
      c("Rotula unui braț uzată sau deformată", "Rotule noi", false, FRONT_ARMS, 207),
      c("Rulmenți uzați sau cu joc", "Înlocuire", false, DISCS, 207),
      c("Unghiurile roților din față dereglate", "Reglare", false, FRONT_WHEELS, 207),
      c("Flexiblocurile brațelor uzate", "Înlocuire", false, FRONT_ARMS, 207),
    ],
  },
  {
    id: "trepidatii",
    system: "suspensie",
    title: "Trepidații la anumite viteze",
    aliases: ["vibrează la 80", "tremură mașina"],
    ref: { p: 207, fig: "tab. 17.6" },
    causes: [
      c("Pneu cu defect (umflătură, vulcanizare)", "Pneu nou", true, WHEELS, 207),
      c("Roți dezechilibrate", "Echilibrare statică și dinamică", false, WHEELS, 207),
      c("Jantă deformată", "Înlocuire", true, WHEELS, 207),
    ],
  },
  {
    id: "trage_in_parte",
    system: "suspensie",
    title: "Mașina trage într-o parte",
    aliases: ["trage stânga", "trage dreapta"],
    ref: { p: 207, fig: "tab. 17.6" },
    causes: [
      c("Presiune neconformă în pneuri", "Presiunea prescrisă", true, WHEELS, 207),
      c("Unghiurile roților din față greșite", "Reglare", false, FRONT_WHEELS, 207),
      c("Brațe inferioare sau fuzetă deformate", "Înlocuire", false, [...pair("brat_inf", "f"), ...STUBS], 207),
      c("O frână blocată", "Deblocare", false, [...CALIPERS, ...DRUMS], 207),
    ],
  },

  // ------------------------------------------------------------- Tab. 17.7 electrical
  {
    id: "aprindere_defecta",
    system: "aprindere",
    title: "Aprinderea nu funcționează sau funcționează prost",
    ref: { p: 208, fig: "tab. 17.7" },
    causes: [
      c("Condensator rău izolat sau scurtcircuitat", "Condensator nou", true, ["distribuitor"], 208),
      c(
        "Capacul distribuitorului fisurat, umed sau carbonizat",
        "Ștergere cu cârpă uscată; capac nou dacă e fisurat",
        true,
        ["distribuitor"],
        208,
      ),
      c("Rotorul fisurat, carbonizat sau umed", "Curățare sau rotor nou", true, ["distribuitor"], 208),
      c("Cărbunele din capac uzat, blocat sau spart", "Înlocuire", true, ["distribuitor"], 208),
      c(
        "Contactele platinate oxidate sau deschise prea mult",
        "Curățare, reglajul deschiderii",
        false,
        ["distribuitor"],
        208,
      ),
      c(
        "Bobina: conexiuni slăbite, murdare sau scurtcircuit intern",
        "Curățare, strângere, bobină nouă",
        false,
        ["bobina"],
        209,
      ),
    ],
  },
  {
    id: "baterie_defecta",
    system: "electric",
    title: "Bateria nu ține încărcarea",
    aliases: ["acumulator", "se descarcă bateria", "baterie slabă"],
    ref: { p: 209, fig: "tab. 17.7" },
    causes: [
      c(
        "Plăci sulfatate (descărcări repetate, apă potabilă, electrolit impur)",
        "Apă distilată, verificarea densității, baterie nouă",
        false,
        ["baterie"],
        209,
      ),
      c("Lipsă de electrolit", "Completare", false, ["baterie"], 209),
      c("Electrolit vărsat pe capac scurtcircuitează bornele", "Curățarea capacului", true, ["baterie"], 210),
      c("Cablul bateriei cu izolația rosă atinge masa", "Izolare", false, ["baterie", "alternator"], 209),
      c("Bornele (piulițele fluture) slăbite sau deteriorate", "Strângere, înlocuire", true, ["baterie"], 210),
    ],
  },
  {
    id: "demaror_defect",
    system: "electric",
    title: "Demarorul nu se învârte sau se oprește brusc",
    aliases: ["demaror", "electromotor"],
    ref: { p: 210, fig: "tab. 17.7" },
    causes: [
      c(
        "Demarorul nu primește curent: borne sau cablaj",
        "Curățare cablaj, strângere borne",
        true,
        ["demaror", "baterie"],
        210,
      ),
      c("Contactul de la bord defect", "Verificare, înlocuire", false, ["bord", "demaror"], 210),
      c("Releul demarorului ars", "Înlocuire", false, ["demaror"], 210),
      c("Perii murdare, uzate sau arcuri de portperii slabe", "Curățare, înlocuire", false, ["demaror"], 210),
      c("Înfășurarea rotorului distrusă", "Rotor nou", false, ["demaror"], 211),
      c("Bornă slăbită (pornește și se oprește brusc)", "Strângere", true, ["demaror"], 211),
    ],
  },
  {
    id: "demaror_blocat",
    system: "electric",
    title: "Demarorul a rămas blocat",
    ref: { p: 211, fig: "tab. 17.7" },
    causes: [
      c(
        "Pinionul înțepenit pe coroană",
        "Treapta a IV-a și mașina împinsă înapoi; altfel se slăbesc șuruburile demarorului",
        false,
        ["demaror"],
        211,
      ),
    ],
  },
  {
    id: "nu_incarca",
    system: "electric",
    title: "Alternatorul nu încarcă sau încarcă puțin",
    aliases: ["martor încărcare", "ampermetru în roșu", "baterie nu se încarcă"],
    ref: { p: 211, fig: "tab. 17.7" },
    causes: [
      c("Cureaua slab întinsă", "Întindere", true, ["curea_ventilator", "alternator"], 211),
      c("Legătura la masă desfăcută", "Prindere", true, ["alternator"], 211),
      c("Inele colectoare (bucșe) uzate", "Înlocuire", false, ["alternator"], 211),
      c("Regulator defect", "Înlocuire", false, ["alternator"], 211),
      c("Diode, rotor sau stator defecte", "Înlocuire, rebobinare", false, ["alternator"], 212),
    ],
  },
  {
    id: "alternator_zgomot",
    system: "electric",
    title: "Alternatorul face zgomot",
    ref: { p: 212, fig: "tab. 17.7" },
    causes: [
      c("Curea foarte uzată", "Curea nouă", true, ["curea_ventilator"], 212),
      c("Fulia slăbită sau descentrată", "Pana fuliei, centrare", false, ["alternator"], 212),
      c("Rulmenți sparți sau ovalizați", "Înlocuire", false, ["alternator"], 212),
    ],
  },
  {
    id: "alternator_supraincarca",
    system: "electric",
    title: "Alternatorul dă curent prea mare",
    ref: { p: 212, fig: "tab. 17.7" },
    causes: [
      c("Regulator defect", "Regulator nou", true, ["alternator"], 212),
      c("Legături greșite între regulator și alternator", "Refacerea legăturilor", false, ["alternator"], 212),
    ],
  },
  {
    id: "ruptor_distribuitor",
    system: "aprindere",
    title: "Defecte la ruptor-distribuitor",
    aliases: ["platine", "contacte platinate", "delco"],
    ref: { p: 213, fig: "tab. 17.7" },
    causes: [
      c("Ulei pe contactele platinate", "Curățare cu cârpă uscată", true, ["distribuitor"], 213),
      c("Condensator necorespunzător sau străpuns", "Condensator nou", true, ["distribuitor"], 213),
      c("Capacul plesnit sau fisurat între borne", "Capac nou", true, ["distribuitor"], 214),
      c("Arcul contactului mobil rupt sau îndoit", "Contacte noi", false, ["distribuitor"], 214),
      c("Cama sau axul camei uzat", "Înlocuire", false, ["distribuitor"], 215),
      c(
        "Regulatorul de avans centrifugal sau vacuumatic defect",
        "Ansamblul de avans nou",
        false,
        ["distribuitor"],
        215,
      ),
    ],
  },
  {
    id: "bujii_ancrasate",
    system: "aprindere",
    title: "Bujii ancrasate sau fisurate",
    aliases: ["bujie neagră", "bujie udă"],
    ref: { p: 215, fig: "tab. 17.7" },
    causes: [
      c(
        "Bujia nu primește curent sau curentul e slab",
        "Verificarea fișei și a bobinei",
        true,
        ["bujii", "fise_bujii", "bobina"],
        215,
      ),
      c(
        "Electrozi umezi cu apă",
        "Verificarea garniturii de chiulasă și a benzinei",
        false,
        ["bujii", "chiulasa"],
        216,
      ),
      c(
        "Electrozi uzi de benzină (motor înecat)",
        "Nivelul din camera carburatorului",
        false,
        ["bujii", "carburator"],
        216,
      ),
      c("Izolator fisurat la montare", "Bujie nouă", true, ["bujii"], 216),
    ],
  },
  {
    id: "manocontact_defect",
    system: "electric",
    title: "Martorul de presiune a uleiului nu funcționează corect",
    aliases: ["manocontact", "martor ulei"],
    ref: { p: 217, fig: "tab. 17.7" },
    causes: [
      c("Membrana manocontactului fisurată sau contactele nu închid", "Manocontact nou", false, ["manocontact"], 217),
      c("Fișa manocontactului desfăcută sau ruptă", "Strângere, înlocuire", false, ["manocontact"], 217),
    ],
  },
  {
    id: "termocontact_defect",
    system: "electric",
    title: "Martorul de temperatură nu se aprinde la supraîncălzire",
    aliases: ["termocontact", "martor temperatură"],
    ref: { p: 217, fig: "tab. 17.7" },
    causes: [c("Lamela bimetalică nu închide circuitul", "Termocontact nou", false, ["termocontact"], 217)],
  },
  {
    id: "stergator_defect",
    system: "electric",
    title: "Ștergătorul de parbriz nu merge",
    aliases: ["ștergătoare", "stergator"],
    ref: { p: 219, fig: "tab. 17.7" },
    causes: [
      c("Izolația conductorului distrusă sau legătura desfăcută", "Izolare, strângere", false, ["stergatoare"], 219),
      c("Motorul ars (supraîncălzit sau mecanism blocat)", "Rebobinare sau motor nou", false, ["stergatoare"], 219),
    ],
  },
  {
    id: "martor_ulei_apa",
    system: "electric",
    title: "Martorul de ulei sau de temperatură rămâne aprins după pornire",
    aliases: ["martor aprins", "bec roșu bord", "se aprinde martorul"],
    ref: { p: 219, fig: "tab. 17.7" },
    causes: [
      c("Uleiul sub semnul de minim", "Completare", true, ["joja_ulei", "buson_ulei"], 219),
      c(
        "Cureaua ventilatorului și a pompei de apă slabă",
        "Întindere sau curea nouă",
        true,
        ["curea_ventilator", "pompa_apa"],
        219,
      ),
      c("Lipsă de lichid în vasul de expansiune", "Completare", true, ["vas_expansiune"], 219),
    ],
  },
  {
    id: "martor_incarcare",
    system: "electric",
    title: "Ampermetrul rămâne în zona roșie",
    aliases: ["ampermetru", "martor încărcare"],
    ref: { p: 219, fig: "tab. 17.7" },
    causes: [c("Alternatorul nu încarcă: diode arse", "Diode noi", false, ["alternator", "bord"], 219)],
  },
  {
    id: "martori_bord",
    system: "electric",
    title: "Un martor de la bord nu se aprinde (semnalizare, șoc, fază lungă)",
    aliases: ["bec bord", "martor semnalizare", "martor faza lunga"],
    ref: { p: 220, fig: "tab. 17.7" },
    causes: [
      c("Becul martorului (sau al farului) ars", "Bec nou", true, ["bord"], 220),
      c("Cablul șocului rupt sau desfăcut", "Înlocuire, prindere", false, ["bord", "carburator"], 220),
      c("Conectare greșită", "Conectare corectă", false, ["bord", "cutie_sigurante"], 220),
    ],
  },
];

export const SYMPTOM_BY_ID = new Map(SYMPTOMS.map((s) => [s.id, s]));

/** All parts a symptom involves, without duplicates, in order of first mention. */
export function partsOf(s: Symptom): string[] {
  return [...new Set(s.causes.flatMap((c) => c.parts))];
}

/** Symptoms that name a part among their causes (for the part card). */
export function symptomsOf(partId: string): Symptom[] {
  return SYMPTOMS.filter((s) => s.causes.some((c) => c.parts.includes(partId)));
}

const fold = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Symptoms whose title, aliases or causes contain every word of the query. */
export function searchSymptoms(q: string): Symptom[] {
  const words = fold(q).split(/\s+/).filter(Boolean);
  if (!words.length) return SYMPTOMS;
  return SYMPTOMS.filter((s) => {
    const hay = fold([s.title, ...(s.aliases ?? []), ...s.causes.map((c) => c.text)].join(" "));
    return words.every((w) => hay.includes(w));
  });
}
