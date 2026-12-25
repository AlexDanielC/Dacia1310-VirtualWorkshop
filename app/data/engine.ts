/**
 * Engine bay parts (geometry: blender/dacia/engine.py) and their workshop data.
 *
 * Shapes are simplified (`didactic`); positions follow the repair manual "Autoturismul Dacia 1300"
 * (1975). A part whose side or place the manual does not state is `neverificat`.
 */
import type { Part } from "./catalog";
import type { Check, Workshop } from "./workshop";

const MAN = "Manual „Autoturismul Dacia 1300”, Editura Tehnică, 1975: poziție și legături după text și figuri.";
const SHAPE = "Formă simplificată, scalată din secțiunea motorului (fig. 2.2 a, alezaj 73 mm).";

type Def = Omit<Part, "sources"> & { sources?: string[] };
const part = (p: Def): Part => ({ sources: [MAN, SHAPE], ...p });

export const ENGINE_PARTS: Part[] = [
  part({
    id: "compartiment_motor",
    name: "Compartiment motor",
    aliases: ["compartiment motor", "dubluri aripi", "dublura aripii", "perete despărțitor", "lonjeroane", "traversă"],
    category: "caroserie",
    status: "didactic",
    beginner: "Spațiul de sub capotă: pereții laterali (dublurile aripilor), peretele spre habitaclu și lonjeroanele.",
    advanced:
      "Dublurile aripilor, peretele despărțitor, lonjeroanele care poartă suspensia față și grupul motor, traversa din față. Volume schematice, doar ca reper pentru piesele montate pe ele.",
    location: "Față, sub capotă.",
    sources: ["Manual Dacia 1300 (1975), pp. 142–143, fig. 11.2."],
  }),
  part({
    id: "bloc_motor",
    name: "Bloc motor",
    aliases: ["bloc", "bloc motor", "motor", "cilindri", "cămăși", "arbore cotit", "suporți motor", "fulie"],
    category: "motor",
    status: "didactic",
    beginner:
      "Corpul motorului, din fontă, în care lucrează cei patru pistoane. Motorul stă longitudinal, în fața punții din față.",
    advanced:
      "Bloc din fontă cu cămăși umede amovibile, alezaj 73 mm, cursă 77 mm, 1 289 cm³, raport de compresie 8,5:1. Cilindrul 1 este spre volant. Capacul distribuției (lanț) este în față, spre radiator. Doi suporți laterali îl prind elastic de lonjeroane.",
    location: "Centrul compartimentului motor, înaintea punții din față.",
  }),
  part({
    id: "chiulasa",
    name: "Chiulasă",
    aliases: ["chiulasă", "chiulasa", "garnitură chiulasă", "supape", "culbutori", "cap motor"],
    category: "motor",
    status: "didactic",
    beginner: "Partea de sus a motorului, din aluminiu, cu supapele și bujiile. Închide cilindrii.",
    advanced:
      "Chiulasă din aliaj de aluminiu, cu supapele în chiulasă acționate prin tije și culbutori. Înălțime 73,25 mm (minim 72,95 după rectificare). Garnitura se montează cu inscripția „HAUT-TOP” în sus și se înlocuiește la fiecare demontare.",
    location: "Deasupra blocului motor, sub capacul culbutorilor.",
  }),
  part({
    id: "capac_culbutori",
    name: "Capac culbutori",
    aliases: ["capac culbutori", "capac chiulasă", "capac supape", "capacul chiulasei"],
    category: "motor",
    status: "didactic",
    beginner: "Capacul de tablă de deasupra motorului. Sub el sunt culbutorii; pe el este bușonul de ulei.",
    advanced:
      "Capac din tablă ambutisată, cu bușonul de umplere a uleiului. Se scoate pentru reglarea jocului culbutorilor (trei piulițe).",
    location: "Cea mai înaltă parte a motorului.",
  }),
  part({
    id: "buson_ulei",
    name: "Bușon umplere ulei",
    aliases: ["bușon ulei", "buson ulei", "unde pun ulei", "umplere ulei", "capac ulei", "completare ulei"],
    category: "motor",
    status: "didactic",
    beginner: "Capacul pe unde se toarnă uleiul de motor. Este pe capacul culbutorilor.",
    advanced:
      "Gura de umplere este în capacul chiulasei, cu bușon și garnitură; uleiul coboară liber prin chiulasă în baie.",
    location: "Pe capacul culbutorilor, spre partea din față.",
  }),
  part({
    id: "baie_ulei",
    name: "Baie de ulei (carter inferior)",
    aliases: ["baie ulei", "baia de ulei", "carter", "carter inferior", "baie"],
    category: "motor",
    status: "didactic",
    beginner: "Rezervorul de ulei de sub motor. Pompa de ulei ia uleiul de aici.",
    advanced:
      "Carter din tablă de oțel ambutisată, prins cu 14 șuruburi. Capacitate 3 l între reperele jojei (3,25 l la schimb cu filtru). Pompa de ulei și sorbul sunt în interiorul ei.",
    location: "Sub blocul motor, deasupra scutului motor.",
  }),
  part({
    id: "dop_golire_ulei",
    name: "Dop golire ulei",
    aliases: ["dop golire", "bușon golire", "golire ulei", "schimb ulei", "dop baie"],
    category: "motor",
    status: "didactic",
    beginner: "Dopul de sub baia de ulei. Îl desfaci ca să scurgi uleiul vechi.",
    advanced: "Dop metalic filetat, magnetic: reține și impuritățile feroase din ulei. Golirea se face la cald.",
    location: "Dedesubt, în partea de jos a băii de ulei.",
  }),
  part({
    id: "pompa_ulei",
    name: "Pompă de ulei",
    aliases: ["pompă ulei", "pompa de ulei", "sorb", "presiune ulei"],
    category: "motor",
    status: "didactic",
    beginner: "Pompa care împinge uleiul prin motor. Stă în baia de ulei și se vede doar în modul raze X.",
    advanced:
      "Pompă cu roți dințate, cu sorb cu sită și limitator de presiune. Este antrenată de arborele cu came prin axul ruptorului-distribuitor, deci stă sub distribuitor.",
    location: "În baia de ulei, sub distribuitor (partea stângă).",
  }),
  part({
    id: "filtru_ulei",
    name: "Filtru de ulei",
    aliases: ["filtru ulei", "filtrul de ulei", "cartuș ulei", "unde e filtrul de ulei"],
    category: "motor",
    status: "didactic",
    beginner:
      "Cartușul care curăță uleiul. Este pe partea stângă a motorului și se schimbă de sus, cu capota deschisă.",
    advanced:
      "Cartuș etanș cu element din hârtie, nerecuperabil, în serie pe circuit, cu supapă de ocolire dacă se înfundă. Se deșurubează cu cartuș cu tot (dispozitivul MOT 445).",
    location: "Partea stângă a blocului motor, jos, sub distribuitor.",
  }),
  part({
    id: "joja_ulei",
    name: "Jojă ulei",
    aliases: ["jojă", "joja", "nivel ulei", "verificare ulei"],
    category: "motor",
    status: "didactic",
    beginner: "Tija cu care verifici nivelul uleiului. Uleiul trebuie să fie între cele două semne.",
    advanced:
      "Riglă metalică cu două repere: inferior = 2 l (minim), superior = 3 l (maxim). Nu se completează peste maxim.",
    location: "Partea stângă a motorului.",
  }),
  part({
    id: "manocontact",
    name: "Manocontact (senzor presiune ulei)",
    aliases: ["manocontact", "senzor ulei", "martor ulei", "lampa ulei", "presiune ulei"],
    category: "motor",
    status: "didactic",
    beginner: "Senzorul care aprinde lampa roșie de ulei de la bord când presiunea uleiului scade.",
    advanced:
      "Contact cu membrană, normal închis, la capătul rampei principale de ungere. Lampa se aprinde sub 0,7 kgf/cm² (tabelul de caracteristici dă 0,35).",
    location: "Partea stângă a blocului, lângă filtrul de ulei.",
  }),
  part({
    id: "galerie",
    name: "Galerie admisie-evacuare",
    aliases: ["galerie", "colector", "galerie admisie", "galerie evacuare", "țeavă eșapament față"],
    category: "alimentare",
    status: "didactic",
    beginner: "Țevile prin care intră amestecul în motor și ies gazele arse. Carburatorul stă pe ea.",
    advanced:
      "Colector monobloc din fontă (admisie și evacuare), prins lateral pe chiulasă cu prezoane și garnituri. Carburatorul se montează pe flanșa admisiei. Țeava coboară spre linia de evacuare.",
    location: "Partea dreaptă a motorului.",
  }),
  part({
    id: "curea_ventilator",
    name: "Curea ventilator",
    aliases: ["curea", "curea ventilator", "curea alternator", "curea trapezoidală"],
    category: "racire",
    status: "didactic",
    beginner: "Cureaua din față care învârte pompa de apă, ventilatorul și alternatorul.",
    advanced:
      "Curea trapezoidală pe fulia arborelui cotit, a pompei de apă și a alternatorului. Se întinde din alternator.",
    location: "Fața motorului, spre radiator.",
  }),
  part({
    id: "pompa_apa",
    name: "Pompă de apă",
    aliases: ["pompă apă", "pompa de apa", "pompă lichid răcire"],
    category: "racire",
    status: "didactic",
    beginner: "Pompa care trimite lichidul de răcire prin motor și radiator. Ventilatorul este prins pe ea.",
    advanced:
      "Pompă centrifugă cu rulmenți și etanșare cu presetupă, nereparabilă: se înlocuiește. Termostatul este în bosajul ei de sus.",
    location: "Fața motorului, sus, în centru.",
  }),
  part({
    id: "termostat",
    name: "Termostat",
    aliases: ["termostat", "temperatura motor"],
    category: "racire",
    status: "didactic",
    beginner: "Supapa care ține lichidul în motor până se încălzește, apoi îl lasă spre radiator.",
    advanced:
      "Burduf metalic cu lichid: deschide spre 80 °C (89 °C în tabelul de caracteristici). Nu se circulă fără termostat.",
    location: "Deasupra pompei de apă, sub tubul spre radiator.",
  }),
  part({
    id: "ventilator",
    name: "Ventilator",
    aliases: ["ventilator", "elice", "ventilator radiator"],
    category: "racire",
    status: "didactic",
    beginner: "Elicea care trage aer prin radiator, mai ales când mașina stă pe loc.",
    advanced:
      "Ventilator cu 6 palete, prins cu 4 șuruburi pe flanșa pompei de apă. Paletele deformate nu se îndreaptă. Unele Dacia 1310 au electroventilator: neverificat.",
    location: "Între radiator și motor.",
  }),
  part({
    id: "radiator",
    name: "Radiator",
    aliases: ["radiator", "radiator apă", "robinet golire"],
    category: "racire",
    status: "didactic",
    beginner: "Răcește lichidul motorului cu aerul care intră prin grilă.",
    advanced:
      "Carcasă din oțel, celule din alamă. Racorduri sus (spre termostat) și jos (spre pompa de apă). Robinetul de golire este jos, în stânga. Prins cu două șuruburi sus.",
    location: "Față, în spatele grilei.",
  }),
  part({
    id: "furtunuri_racire",
    name: "Furtunuri răcire și încălzire",
    aliases: ["furtun", "furtunuri", "tub radiator", "racord", "furtun încălzire", "coliere"],
    category: "racire",
    status: "didactic",
    beginner:
      "Tuburile de cauciuc care duc lichidul între motor, radiator, vasul de expansiune și încălzirea din habitaclu.",
    advanced:
      "Tub superior (termostat–radiator), tub inferior (radiator–pompă), tubul vasului de expansiune și cele două tuburi ale radiatorului de încălzire, cu șuruburi de purjare. Traseele din model sunt schematice.",
    location: "În jurul motorului; două tuburi merg la peretele despărțitor.",
  }),
  part({
    id: "vas_expansiune",
    name: "Vas de expansiune",
    aliases: ["vas expansiune", "vas de expansiune", "bidon antigel", "nivel antigel", "lichid răcire"],
    category: "racire",
    status: "didactic",
    beginner:
      "Bidonul în care verifici nivelul lichidului de răcire. Nivelul trebuie să fie între cele două semne, cu motorul rece.",
    advanced: "Vas din plastic legat de radiator printr-un tub flexibil, cu bușon cu supapă (suprapresiune ~0,65 bar).",
    location: "Pe dublura aripii dreapte, sub capotă, la vedere.",
  }),
  part({
    id: "termocontact",
    name: "Termocontact",
    aliases: ["termocontact", "senzor temperatură", "martor temperatură"],
    category: "racire",
    status: "didactic",
    beginner: "Senzorul care aprinde lampa de temperatură de la bord când motorul se supraîncălzește.",
    advanced:
      "IEPS 5530, înșurubat în chiulasă la capătul spre volant; aprinde lampa la 115 ± 5 °C. Bec martor max. 3 W.",
    location: "Chiulasă, capătul dinspre habitaclu.",
  }),
  part({
    id: "pompa_benzina",
    name: "Pompă de benzină",
    aliases: ["pompă benzină", "pompa de benzina", "conductă benzină", "alimentare"],
    category: "alimentare",
    status: "didactic",
    beginner: "Pompa care aduce benzina de la rezervor la carburator. Este acționată chiar de motor.",
    advanced:
      "Pompă cu membrană pe blocul motor, partea stângă, pe două prezoane; acționată de un excentric al arborelui cu came. Conductele din model sunt schematice.",
    location: "Partea stângă a blocului motor.",
  }),
  part({
    id: "carburator",
    name: "Carburator",
    aliases: ["carburator", "carburatorul", "jiclor", "ralanti", "șoc"],
    category: "alimentare",
    status: "didactic",
    beginner: "Amestecă benzina cu aerul înainte de a intra în motor.",
    advanced:
      "Carburator inversat cu o cameră (Solex 32 EISA sau Carfil 32 IRM la 1300), pe flanșa galeriei de admisie, încălzit cu lichid de răcire. Tipul de pe 1310: neverificat.",
    location: "Partea dreaptă a motorului, deasupra galeriei.",
  }),
  part({
    id: "filtru_aer",
    name: "Filtru de aer",
    aliases: ["filtru aer", "filtrul de aer", "cartuș aer"],
    category: "alimentare",
    status: "neverificat",
    beginner: "Curăță aerul care intră în carburator.",
    advanced:
      "La 1300, filtrul este pe dublura unei aripi din față, legat de carburator printr-un tub și un burduf. La 1310 poate fi rotund, direct pe carburator: neverificat.",
    location: "Dublura aripii față (poziție neverificată pe 1310).",
  }),
  part({
    id: "distribuitor",
    name: "Ruptor-distribuitor",
    aliases: ["distribuitor", "delcou", "ruptor", "platine", "capac distribuitor", "aprindere"],
    category: "aprindere",
    status: "didactic",
    beginner: "Trimite scânteia la fiecare bujie, la momentul potrivit.",
    advanced:
      "Ducellier 4424 / IEPS 3230, cu contacte (platine), avans centrifugal și vacuumatic, condensator. Antrenat de arborele cu came, împreună cu pompa de ulei. Ordinea de aprindere 1-3-4-2.",
    location: "Partea stângă a motorului.",
  }),
  part({
    id: "bujii",
    name: "Bujii",
    aliases: ["bujie", "bujii", "spark plug"],
    category: "aprindere",
    status: "didactic",
    beginner: "Fac scânteia care aprinde amestecul în fiecare cilindru. Sunt patru.",
    advanced:
      "Sinterom M 14-225 (sau AC 43F, Champion L 87-Y, Bosch W 175 T 35), filet 14 mm, distanța dintre electrozi 0,5–0,7 mm.",
    location: "Partea stângă a chiulasei.",
  }),
  part({
    id: "fise_bujii",
    name: "Fișe bujii",
    aliases: ["fise", "fișe", "cabluri bujii", "fișa centrală", "înaltă tensiune"],
    category: "aprindere",
    status: "didactic",
    beginner: "Cablurile groase care duc curentul de la distribuitor la bujii.",
    advanced:
      "Cabluri de înaltă tensiune: fișa centrală bobină → capac distribuitor, apoi câte una spre fiecare bujie, cu manșoane.",
    location: "Între distribuitor, bobină și bujii.",
  }),
  part({
    id: "bobina",
    name: "Bobină de inducție",
    aliases: ["bobină", "bobina", "bobina de inductie"],
    category: "aprindere",
    status: "neverificat",
    beginner: "Transformă cei 12 V ai bateriei în tensiunea mare pentru scânteie.",
    advanced:
      "IEPS 3130 (sau Ducellier 3920), răcită în ulei; se montează vertical, ferită de intemperii, la peste 50 mm de metal. Locul exact din compartiment nu este dat în manual: poziție neverificată.",
    location: "În compartimentul motor (poziție neverificată).",
  }),
  part({
    id: "alternator",
    name: "Alternator",
    aliases: ["alternator", "dinam", "încărcare", "releu regulator"],
    category: "aprindere",
    status: "didactic",
    beginner: "Generatorul care încarcă bateria cât merge motorul. Îl învârte cureaua.",
    advanced:
      "12 V, 30 A (max. 36 A), cu diode încorporate. Are rolul de întinzător al curelei: se reglează din bareta de întindere.",
    location: "Partea stângă a motorului, în față, sus.",
  }),
  part({
    id: "demaror",
    name: "Demaror (electromotor de pornire)",
    aliases: ["demaror", "electromotor", "pornire", "solenoid", "bendix"],
    category: "aprindere",
    status: "neverificat",
    beginner: "Motorul electric care învârte motorul la pornire.",
    advanced:
      "IEPS 2140 / Ducellier 6187, cu solenoid; pinionul (bendix) cuplează pe coroana volantului. Se scoate lateral, tras spre față, după filtrul de aer și ecranul de protecție. Partea (stânga/dreapta) nu este dată în text: neverificat.",
    location: "Jos, lângă carcasa ambreiajului (parte neverificată).",
  }),
  part({
    id: "baterie",
    name: "Baterie (acumulator)",
    aliases: ["baterie", "acumulator", "borne", "12 V"],
    category: "aprindere",
    status: "neverificat",
    beginner: "Bateria de 12 V care pornește motorul și alimentează instalația.",
    advanced:
      "12 V 45 Ah. Manualul o pune pe traversa din față, la loc ușor accesibil; partea (stânga/dreapta) pe 1310 nu este verificată.",
    location: "Față, pe traversă (parte neverificată).",
  }),
  part({
    id: "cutie_sigurante",
    name: "Cutie de siguranțe",
    aliases: ["siguranțe", "sigurante", "cutie siguranțe", "fuzibile"],
    category: "aprindere",
    status: "neverificat",
    beginner: "Siguranțele care protejează circuitele electrice.",
    advanced:
      "Cutie din plastic în compartimentul motor. După 1972: 6 siguranțe (2 × 15 A: claxoane, semnalizare, aprindere, plafonieră, ștergător, ventilator; 4 × 8 A: lumini). Locul exact: neverificat.",
    location: "Compartimentul motor (loc neverificat).",
  }),
  part({
    id: "ambreiaj",
    name: "Ambreiaj și carcasă",
    aliases: ["ambreiaj", "carcasă ambreiaj", "disc ambreiaj", "placă presiune", "volant motor", "rulment presiune"],
    category: "transmisie",
    status: "didactic",
    beginner: "Cuplează și decuplează motorul de cutia de viteze când apeși pedala.",
    advanced:
      "Monodisc uscat cu diafragmă, comandat prin cablu. Discul și placa de presiune sunt pe volantul motorului, în carcasa din aluminiu dintre bloc și cutie.",
    location: "Între motor și cutia de viteze.",
  }),
  part({
    id: "cutie_viteze",
    name: "Cutie de viteze și diferențial",
    aliases: ["cutie viteze", "cutia de viteze", "diferențial", "ulei cutie", "transmisie"],
    category: "transmisie",
    status: "didactic",
    beginner: "Cutia cu 4 viteze și diferențialul, într-o singură carcasă, în spatele motorului.",
    advanced:
      "Patru trepte sincronizate și mers înapoi, levier la podea; diferențialul în aceeași carcasă din aluminiu, cu axele planetare spre roțile din față. Sprijinită în spate pe o traversă cu tampoane. Ulei 2 l.",
    location: "În spatele motorului, sub peretele despărțitor și tunel.",
  }),
  part({
    id: "pompa_frana",
    name: "Pompă centrală de frână",
    aliases: ["pompă frână", "pompa frana", "cilindru principal", "lichid frână", "rezervor frână"],
    category: "frane",
    status: "neverificat",
    beginner: "Transformă apăsarea pedalei în presiune de lichid pentru frâne. Rezervorul de lichid este deasupra.",
    advanced:
      "Cilindru principal Ø 19 mm, cursă 30 mm, cu rezervorul compensator deasupra. Pe peretele despărțitor, în dreptul pedalei (partea șoferului): poziție neverificată pe 1310. Servofrâna nu este modelată.",
    location: "Peretele despărțitor, partea șoferului.",
  }),
];

// ------------------------------------------------------------------ workshop data

const OIL_CHANGE: Check = {
  what: "Schimbul uleiului de motor (golire la cald)",
  value: "3,25 l cu filtru nou, 3 l fără; M20W40 vara, M10W30 iarna",
  interval: "la 5 000 km (textul: 4–5 000 km; condiții grele 2 000–2 500 km)",
  ref: { p: 42, fig: "tab. 15.1, rd. 1" },
  status: "documentat",
};

const OIL_PRESSURE: Check = {
  what: "Presiunea uleiului, cu ulei cald (80 °C)",
  value: "min. 0,7 kgf/cm² la ralanti (750–800 rpm); 3,5–4 kgf/cm² la 4 000 rpm",
  tool: "manometru în locul manocontactului",
  ref: { p: 45, fig: "3.6" },
  status: "documentat",
};

const COOLANT_LEVEL: Check = {
  what: "Nivelul lichidului de răcire, cu motorul rece",
  value: "între cele două repere ale vasului, aproape de maxim",
  interval: "zilnic și la 5 000 km",
  ref: { p: 51, fig: "tab. 15.1, rd. 8" },
  status: "documentat",
};

const BELT: Check = {
  what: "Tensiunea curelei ventilatorului",
  value: "săgeată 5–7 mm la apăsare cu degetul; curea nouă: se reverifică după ~2 000 km",
  interval: "la 10 000 km",
  tool: "dispozitivul ELE 346 sau o riglă",
  ref: { p: 56, fig: "4.10" },
  status: "documentat",
};

export const ENGINE_WORKSHOP: Record<string, Workshop> = {
  compartiment_motor: {
    links: [{ to: "capota", kind: "acces", text: "Accesul de sus, cu capota deschisă." }],
    checks: [
      {
        what: "Spălarea motorului: protejează alternatorul, distribuitorul și carcasa ambreiajului",
        interval: "rar, la 10–15 000 km",
        ref: { p: 36 },
        status: "documentat",
      },
    ],
  },
  bloc_motor: {
    access: {
      summary: "Se vede de sus, cu capota deschisă; partea de jos (baia) se lucrează de pe rampă sau canal.",
      ref: { p: 223 },
      status: "documentat",
    },
    links: [
      { to: "chiulasa", kind: "fixare", text: "Chiulasa se strânge pe bloc, cu garnitura între ele." },
      { to: "baie_ulei", kind: "fixare", text: "Baia de ulei închide blocul pe dedesubt." },
      { to: "ambreiaj", kind: "mecanic", text: "Volantul și ambreiajul sunt pe arborele cotit, spre habitaclu." },
      { to: "curea_ventilator", kind: "mecanic", text: "Fulia arborelui cotit antrenează cureaua." },
      {
        to: "compartiment_motor",
        kind: "fixare",
        text: "Suporții laterali prind motorul elastic de lonjeroane.",
        ref: { p: 225, fig: "18.9" },
      },
    ],
    checks: [
      {
        what: "Spălarea exterioară a motorului",
        value: "detergenți obișnuiți, nu benzină sau motorină",
        interval: "la 10–15 000 km",
        ref: { p: 36 },
        status: "documentat",
      },
    ],
  },
  chiulasa: {
    access: {
      summary: "Se scoate de sus, după ce se golește circuitul de răcire și se desfac legăturile ei.",
      steps: [
        "Se deconectează bateria și se golește circuitul de răcire.",
        "Se scoate racordul filtrului de aer.",
        "Se desfac fișele bujiilor, fișa centrală, cablul ruptorului, cablurile alternatorului, conducta de benzină, conducta avansului vacuumatic și racordurile capacului.",
        "Se slăbește întinzătorul alternatorului și se scoate cureaua.",
        "Se desfac cele trei piulițe și se ridică capacul culbutorilor.",
        "Se deșurubează șuruburile chiulasei în ordinea din fig. 18.12 și se scot tijele culbutorilor.",
        "Chiulasa se desprinde rotind-o în jurul bucșei de centrare, nu ridicând-o brusc.",
      ],
      tools: ["cheie dinamometrică", "MOT 13"],
      ref: { p: 226, fig: "18.11" },
      status: "documentat",
    },
    links: [
      { to: "bloc_motor", kind: "fixare", text: "Strânsă pe bloc, cu garnitura de chiulasă." },
      { to: "capac_culbutori", kind: "fixare", text: "Capacul culbutorilor o acoperă." },
      { to: "bujii", kind: "fixare", text: "Bujiile se înșurubează în partea ei stângă." },
      { to: "galerie", kind: "fixare", text: "Galeria se prinde pe partea ei dreaptă." },
      { to: "termocontact", kind: "fixare", text: "Termocontactul este în capătul dinspre volant." },
    ],
    checks: [
      {
        what: "Cuplul de strângere, în ordinea din fig. 2.14 (spirală din centru)",
        value: "rece 5,5–6 kgf·m (p. 36) / 5,5–6,5 kgf·m (p. 227); la cald, după 50 min: 6 / 6,5 kgf·m",
        tool: "cheie dinamometrică",
        ref: { p: 36, fig: "2.14" },
        status: "documentat",
      },
      {
        what: "Re-strângerea după montare",
        value: "după ~500 km, la cald, 6,5 kgf·m, apoi jocul culbutorilor",
        interval: "o dată, la 500 km",
        ref: { p: 228 },
        status: "documentat",
      },
      {
        what: "Planeitatea suprafeței",
        value: "max. 0,05 mm; înălțime 73,25 mm nominal, minim 72,95 mm",
        tool: "riglă și leră",
        ref: { p: 228, fig: "18.15" },
        status: "documentat",
      },
    ],
    note: "Textul și tabelul dau valori ușor diferite pentru cuplul chiulasei; sunt afișate amândouă.",
  },
  capac_culbutori: {
    access: {
      summary: "De sus: se desfac racordurile de cauciuc și cele trei piulițe, apoi se ridică capacul cu garnitura.",
      ref: { p: 226 },
      status: "documentat",
    },
    links: [
      { to: "chiulasa", kind: "fixare", text: "Acoperă culbutorii de pe chiulasă." },
      { to: "buson_ulei", kind: "fixare", text: "Gura de umplere cu ulei este pe capac." },
      {
        to: "carburator",
        kind: "fluid",
        text: "Vaporii de ulei din carter merg prin tub spre carburator.",
        ref: { p: 72 },
      },
    ],
    checks: [
      {
        what: "Jocul culbutorilor (sub capac)",
        value: "rece: admisie 0,15, evacuare 0,20 mm; cald: 0,18 / 0,25 mm",
        interval: "la 20 000 km (tabel) / 25 000 km (text)",
        tool: "cheia MOT 13 și spion",
        ref: { p: 37, fig: "2.15" },
        status: "documentat",
      },
      {
        what: "Ordinea reglajului: cilindrul 1 la PMI compresie, apoi 3, 4, 2; bujiile scoase",
        ref: { p: 37 },
        status: "documentat",
      },
    ],
  },
  buson_ulei: {
    access: {
      summary: "Direct de sus, cu capota deschisă.",
      owner: true,
      ref: { p: 39 },
      status: "documentat",
    },
    links: [
      { to: "capac_culbutori", kind: "fixare", text: "Bușonul este pe capacul culbutorilor." },
      { to: "joja_ulei", kind: "fluid", text: "Nivelul se verifică pe jojă după completare." },
      { to: "baie_ulei", kind: "fluid", text: "Uleiul coboară prin chiulasă în baie." },
    ],
    checks: [
      {
        what: "Completarea între schimburi",
        value: "aceeași marcă și calitate; niciodată peste reperul maxim al jojei",
        ref: { p: 42 },
        status: "documentat",
      },
      {
        what: "Consum de ulei anormal",
        value: "peste 1 l la 1 000 km (2 mm pe jojă ≈ 0,1 l)",
        ref: { p: 44 },
        status: "documentat",
      },
    ],
  },
  baie_ulei: {
    access: {
      from: "jos",
      summary: "De dedesubt, cu mașina pe rampă sau canal: întâi scutul motor, apoi golirea uleiului.",
      steps: [
        "Se demontează scutul de sub motor.",
        "Se scurge uleiul prin dopul de golire.",
        "Se desfac cele 14 șuruburi și se coboară baia.",
        "Garniturile laterale și frontale se montează în ordinea din fig. 18.19, cu mastic la colțuri.",
      ],
      ref: { p: 231, fig: "18.18" },
      status: "documentat",
    },
    links: [
      { to: "bloc_motor", kind: "fixare", text: "Prinsă sub bloc." },
      { to: "dop_golire_ulei", kind: "fluid", text: "Dopul de golire este în partea ei de jos." },
      { to: "pompa_ulei", kind: "fluid", text: "Pompa de ulei și sorbul sunt în interiorul ei." },
      { to: "joja_ulei", kind: "fluid", text: "Joja coboară până în baie." },
    ],
    checks: [
      {
        what: "Strângerea șuruburilor băii",
        value: "1,1 kgf·m, începând din centru",
        ref: { p: 232 },
        status: "documentat",
      },
      { what: "Capacitate", value: "3 l (3,25 l cu filtru nou)", ref: { p: 19 }, status: "documentat" },
    ],
  },
  dop_golire_ulei: {
    access: {
      from: "jos",
      summary: "De dedesubt, sub baia de ulei; golirea se face cu motorul cald.",
      owner: true,
      ref: { p: 42 },
      status: "documentat",
    },
    links: [
      { to: "baie_ulei", kind: "fluid", text: "Golește baia de ulei." },
      { to: "buson_ulei", kind: "fluid", text: "Uleiul nou se toarnă prin bușonul de pe capacul culbutorilor." },
      { to: "filtru_ulei", kind: "fluid", text: "Filtrul se schimbă la fiecare al treilea schimb de ulei." },
    ],
    checks: [OIL_CHANGE],
  },
  pompa_ulei: {
    access: {
      from: "jos",
      summary: "Se scoate pe dedesubt, după baia de ulei: șuruburile pompei pe bloc și ale sorbului.",
      ref: { p: 233, fig: "18.21" },
      status: "documentat",
    },
    links: [
      {
        to: "distribuitor",
        kind: "mecanic",
        text: "Antrenată prin axul ruptorului-distribuitor, de la arborele cu came.",
      },
      { to: "filtru_ulei", kind: "fluid", text: "Refulează uleiul spre filtru, apoi în rampa principală." },
      { to: "baie_ulei", kind: "fluid", text: "Sorbul ia uleiul din baie." },
      { to: "manocontact", kind: "fluid", text: "Presiunea creată de pompă este semnalată de manocontact." },
    ],
    checks: [
      OIL_PRESSURE,
      {
        what: "Se demontează doar dacă presiunea este anormală",
        value: "sub 0,7 kgf/cm² la 800 rpm sau peste 4,5 kgf/cm² la 4 000 rpm; joc pinioane max. 0,2 mm",
        ref: { p: 233 },
        status: "documentat",
      },
    ],
  },
  filtru_ulei: {
    access: {
      summary: "De sus, pe partea stângă a motorului, sub distribuitor; nu trebuie demontat nimic altceva.",
      steps: [
        "Se pune pe capul filtrului dispozitivul MOT 445 și se strânge rozeta.",
        "Se deșurubează filtrul cu cartuș cu tot. Filtrul vechi nu se refolosește.",
        "Se unge cu vaselină garnitura filtrului nou.",
        "Se înșurubează de mână cât se poate, apoi se strânge definitiv cu MOT 445.",
      ],
      tools: ["MOT 445 (sau cheie de filtru)"],
      owner: true,
      ref: { p: 43, fig: "3.5" },
      status: "documentat",
    },
    links: [
      { to: "pompa_ulei", kind: "fluid", text: "Primește uleiul de la pompă." },
      {
        to: "bloc_motor",
        kind: "fixare",
        text: "Înșurubat pe bloc, partea stângă; trimite uleiul în rampa principală.",
      },
      { to: "manocontact", kind: "fluid", text: "Manocontactul este alături, la capătul rampei." },
      { to: "distribuitor", kind: "acces", text: "Distribuitorul este deasupra lui." },
    ],
    checks: [
      {
        what: "Schimbul filtrului de ulei",
        interval: "la 15 000 km (primul la 5 000); condiții grele: la fiecare al treilea schimb de ulei",
        tool: "MOT 445",
        ref: { p: 43, fig: "tab. 15.1, rd. 4" },
        status: "documentat",
      },
      {
        what: "Cantitatea de ulei la schimb cu filtru nou",
        value: "3,25 l",
        ref: { p: 42 },
        status: "documentat",
      },
    ],
  },
  joja_ulei: {
    access: { summary: "De sus, pe partea stângă a motorului.", owner: true, ref: { p: 41 }, status: "documentat" },
    links: [
      { to: "baie_ulei", kind: "fluid", text: "Măsoară nivelul din baie." },
      { to: "buson_ulei", kind: "fluid", text: "Uleiul se completează prin bușonul de pe capac." },
    ],
    checks: [
      {
        what: "Nivelul uleiului, pe teren drept, cu motorul oprit",
        value: "între reperul inferior (2 l) și cel superior (3 l)",
        interval: "zilnic",
        ref: { p: 169 },
        status: "documentat",
      },
    ],
  },
  manocontact: {
    access: {
      summary: "Pe partea stângă a blocului, lângă filtru: se deșurubează cu o cheie specială.",
      ref: { p: 254, fig: "19.1" },
      status: "documentat",
    },
    links: [
      { to: "bloc_motor", kind: "fluid", text: "La capătul rampei principale de ungere." },
      { to: "bord", kind: "electric", text: "Aprinde lampa martor de presiune a uleiului de la bord." },
      { to: "filtru_ulei", kind: "acces", text: "Este lângă filtrul de ulei." },
    ],
    checks: [
      OIL_PRESSURE,
      {
        what: "Verificarea manocontactului",
        value: "lampa se stinge la 0,4 kgf/cm² pe bancul cu aer",
        ref: { p: 255, fig: "19.2" },
        status: "documentat",
      },
    ],
    note: "Pragul lămpii: 0,7 kgf/cm² în text (p. 41), 0,35 în tabelul de caracteristici (p. 11).",
  },
  galerie: {
    links: [
      { to: "chiulasa", kind: "fixare", text: "Prinsă pe partea dreaptă a chiulasei, cu garnituri din azbest." },
      { to: "carburator", kind: "fixare", text: "Carburatorul stă pe flanșa admisiei." },
      { to: "toba_finala", kind: "fluid", text: "Gazele arse merg spre linia de evacuare." },
    ],
    checks: [
      {
        what: "Strângerea piulițelor galeriei",
        value: "1,5–2 kgf·m",
        tool: "cheie dinamometrică",
        ref: { p: 172, fig: "tab. 15.1, rd. 25" },
        status: "documentat",
      },
      { what: "Aer fals la galerie sau carburator (ralanti neregulat)", ref: { p: 185 }, status: "documentat" },
    ],
  },
  curea_ventilator: {
    access: {
      summary: "Din față, de sus: se slăbesc buloanele alternatorului, se apropie alternatorul și se scoate cureaua.",
      owner: true,
      ref: { p: 56, fig: "4.10" },
      status: "documentat",
    },
    links: [
      { to: "pompa_apa", kind: "mecanic", text: "Învârte pompa de apă și ventilatorul." },
      { to: "alternator", kind: "mecanic", text: "Învârte alternatorul, care servește și ca întinzător." },
      { to: "bloc_motor", kind: "mecanic", text: "Pornește de la fulia arborelui cotit." },
    ],
    checks: [
      BELT,
      {
        what: "Curea prea întinsă: uzează rulmenții alternatorului și ai pompei de apă",
        ref: { p: 57 },
        status: "documentat",
      },
    ],
  },
  pompa_apa: {
    access: {
      summary: "Din față, după radiator, ventilator, fulie și curea; pompa nu se repară, se înlocuiește.",
      steps: [
        "Se deconectează bateria și se golește circuitul de răcire.",
        "Se slăbesc colierele și se scot racordurile radiator–pompă.",
        "Se scoate radiatorul (cele două șuruburi de sus).",
        "Se demontează ventilatorul, fulia pompei și cureaua.",
        "Se desfac conducta spre racordul cu trei căi și conducta încălzirii.",
        "Se scot șuruburile pompei și se desprinde pompa lovind ușor cu un ciocan de plastic.",
      ],
      ref: { p: 239, fig: "18.27" },
      status: "documentat",
    },
    links: [
      { to: "ventilator", kind: "fixare", text: "Ventilatorul este prins pe flanșa pompei." },
      { to: "termostat", kind: "fluid", text: "Termostatul este în bosajul de sus al pompei." },
      { to: "furtunuri_racire", kind: "fluid", text: "Racordurile spre radiator și spre încălzire." },
      { to: "curea_ventilator", kind: "mecanic", text: "Antrenată de curea." },
    ],
    checks: [
      {
        what: "Strângerea șuruburilor pompei",
        value: "max. 1,2 kgf·m; garnitură nouă la fiecare montare",
        ref: { p: 240 },
        status: "documentat",
      },
      {
        what: "Semne de defect: scurgeri la presetupă, zgomot de rulmenți, joc la fulie",
        ref: { p: 237 },
        status: "documentat",
      },
      BELT,
    ],
  },
  termostat: {
    access: {
      summary:
        "De sus: se golește parțial lichidul, se scoate tubul racord de la radiator, termostatul iese din bosajul pompei.",
      steps: [
        "Se golește lichidul de răcire.",
        "Se slăbește colierul tubului dintre radiator și pompa de apă și se scoate tubul.",
        "Se scoate termostatul din locaș și se pune cel nou cu burduful în jos.",
        "Se montează tubul, se umple și se aerisește circuitul.",
      ],
      owner: true,
      ref: { p: 242, fig: "18.30" },
      status: "documentat",
    },
    links: [
      { to: "pompa_apa", kind: "fixare", text: "Stă în bosajul de sus al pompei de apă." },
      { to: "radiator", kind: "fluid", text: "Deschis, lasă lichidul spre radiator prin tubul superior." },
      { to: "furtunuri_racire", kind: "fluid", text: "Tubul superior pleacă din dreptul lui." },
    ],
    checks: [
      {
        what: "Temperatura de deschidere",
        value: "80 °C (text) / începutul deschiderii la 89 °C (tabel)",
        ref: { p: 48 },
        status: "documentat",
      },
      { what: "Nu se circulă fără termostat", ref: { p: 56 }, status: "documentat" },
    ],
  },
  ventilator: {
    links: [
      { to: "pompa_apa", kind: "fixare", text: "Prins cu 4 șuruburi pe flanșa pompei de apă." },
      { to: "radiator", kind: "fluid", text: "Trage aerul prin radiator." },
    ],
    checks: [
      { what: "Paletele deformate nu se îndreaptă; ventilatorul se înlocuiește", ref: { p: 56 }, status: "documentat" },
      {
        what: "Iarna: ecranul de protecție între mască și radiator",
        value: "sub 0 °C; husa exterioară sub −10 °C",
        ref: { p: 52, fig: "4.6" },
        status: "documentat",
      },
    ],
  },
  radiator: {
    access: {
      summary: "De sus și din față: se golește circuitul, se desfac tuburile și cele două șuruburi de sus.",
      steps: [
        "Se deconectează bateria și se golește circuitul de răcire (robinetul de jos, din stânga).",
        "Se slăbesc colierele și se desface racordul flexibil radiator–pompă.",
        "Se scoate conducta vasului de expansiune.",
        "Se desfac cele două șuruburi de sus și se ridică radiatorul din tampoanele de cauciuc.",
      ],
      ref: { p: 240, fig: "18.28" },
      status: "documentat",
    },
    links: [
      { to: "furtunuri_racire", kind: "fluid", text: "Tub superior spre termostat, tub inferior spre pompa de apă." },
      { to: "vas_expansiune", kind: "fluid", text: "Legat de vas printr-un tub flexibil." },
      { to: "ventilator", kind: "fluid", text: "Ventilatorul trage aer prin el." },
      { to: "grila", kind: "acces", text: "Aerul intră prin grilă." },
    ],
    checks: [
      {
        what: "Înlocuirea lichidului de răcire",
        value: "B-LIFROM-69: etilen-glicol 50 % cu apă distilată, protecție la −35 °C; 5 l în instalație",
        interval: "la 2 ani sau 30 000 km",
        ref: { p: 54, fig: "tab. 15.1, rd. 9" },
        status: "documentat",
      },
      {
        what: "Gradul de congelare, cu termodensimetrul, la 40 °C",
        interval: "în fiecare noiembrie",
        ref: { p: 53, fig: "tab. 4.1" },
        status: "documentat",
      },
      { what: "Umplerea și aerisirea circuitului (MOT 401)", ref: { p: 55, fig: "4.9" }, status: "documentat" },
    ],
  },
  furtunuri_racire: {
    links: [
      { to: "radiator", kind: "fluid", text: "Tuburile superior și inferior." },
      { to: "pompa_apa", kind: "fluid", text: "Tubul inferior intră în pompă." },
      { to: "termostat", kind: "fluid", text: "Tubul superior pleacă de la termostat." },
      { to: "vas_expansiune", kind: "fluid", text: "Tubul subțire al vasului." },
      { to: "compartiment_motor", kind: "fluid", text: "Două tuburi trec prin perete spre radiatorul de încălzire." },
    ],
    checks: [
      {
        what: "Starea racordurilor, tuburilor și colierelor",
        interval: "la înlocuirea lichidului (2 ani / 30 000 km)",
        ref: { p: 54 },
        status: "documentat",
      },
      {
        what: "Aerisirea: șuruburile de purjare de pe tuburile încălzirii, robinetul încălzirii deschis",
        ref: { p: 55, fig: "4.9" },
        status: "documentat",
      },
    ],
  },
  vas_expansiune: {
    access: {
      summary: "La vedere, pe dublura aripii dreapte; bușonul se deschide numai cu motorul rece.",
      owner: true,
      ref: { p: 48 },
      status: "documentat",
    },
    links: [
      { to: "radiator", kind: "fluid", text: "Legat de radiator printr-un tub flexibil cu coliere." },
      {
        to: "compartiment_motor",
        kind: "fixare",
        text: "Prins cu bride pe dublura aripii dreapte.",
        ref: { p: 242, fig: "18.29" },
      },
    ],
    checks: [
      COOLANT_LEVEL,
      {
        what: "Completare numai cu apă distilată sau lichid de același tip",
        value: "B-LIFROM-69",
        ref: { p: 52 },
        status: "documentat",
      },
      {
        what: "Bușonul cu supapă: garnitura se verifică la fiecare montare",
        value: "suprapresiune 650 ± 10 gf/cm²",
        ref: { p: 50, fig: "4.4" },
        status: "documentat",
      },
    ],
  },
  termocontact: {
    access: {
      summary: "Pe chiulasă, la capătul spre habitaclu; se deșurubează cu o cheie obișnuită.",
      ref: { p: 254 },
      status: "documentat",
    },
    links: [
      { to: "chiulasa", kind: "fixare", text: "Înșurubat în chiulasă." },
      { to: "bord", kind: "electric", text: "Aprinde lampa de temperatură de la bord." },
    ],
    checks: [
      { what: "Pragul de aprindere a lămpii", value: "115 ± 5 °C", ref: { p: 255, fig: "19.3" }, status: "documentat" },
      {
        what: "Montare",
        value: "garnitură de cupru, 1,3 kgf·m, borna în sus; bec martor max. 3 W",
        ref: { p: 57 },
        status: "documentat",
      },
    ],
  },
  pompa_benzina: {
    access: {
      summary: "Pe partea stângă a blocului: se desfac cele trei conducte și cele două piulițe.",
      ref: { p: 243 },
      status: "documentat",
    },
    links: [
      { to: "carburator", kind: "fluid", text: "Refulează benzina spre carburator." },
      {
        to: "buson_rezervor",
        kind: "fluid",
        text: "Aspiră benzina de la rezervorul din spate.",
        ref: { p: 58, fig: "5.1" },
      },
      { to: "bloc_motor", kind: "mecanic", text: "Acționată de un excentric al arborelui cu came, prin tijă." },
    ],
    checks: [
      {
        what: "Etanșeitatea pompei, a racordurilor și a șuruburilor de prindere",
        interval: "la 5 000 km",
        ref: { p: 74 },
        status: "documentat",
      },
      {
        what: "Presiunea statică",
        value: "Sofabex 0,170–0,265 kgf/cm²; FIAT max. 0,250 kgf/cm²",
        tool: "manometru 0–500 g/cm²",
        ref: { p: 75, fig: "5.15" },
        status: "documentat",
      },
      {
        what: "Racordurile de cauciuc ale conductelor de benzină",
        interval: "la revizia anuală sau la 30 000 km",
        ref: { p: 74 },
        status: "documentat",
      },
    ],
  },
  carburator: {
    access: {
      summary:
        "De sus, pe partea dreaptă: întâi tubul filtrului de aer, apoi cablurile, conductele și cele două piulițe.",
      steps: [
        "Se deconectează bateria.",
        "Se scoate tubul sau burduful dintre filtrul de aer și carburator.",
        "Se desfac arcul și cablul accelerației, conducta de depresiune, conducta de benzină și tubul vaporilor de ulei.",
        "Se strâng cu pensete conductele de încălzire de la baza carburatorului și se scot din coliere.",
        "Se desfac cele două piulițe și se ridică carburatorul; se astupă gaura galeriei.",
      ],
      ref: { p: 246, fig: "18.34" },
      status: "documentat",
    },
    links: [
      { to: "galerie", kind: "fixare", text: "Montat pe flanșa galeriei de admisie." },
      { to: "pompa_benzina", kind: "fluid", text: "Primește benzina de la pompă." },
      { to: "filtru_aer", kind: "fluid", text: "Aerul vine prin filtrul de aer." },
      { to: "distribuitor", kind: "fluid", text: "Conducta de depresiune comandă avansul vacuumatic." },
      { to: "furtunuri_racire", kind: "fluid", text: "Încălzit cu lichid de răcire, contra givrajului." },
    ],
    checks: [
      {
        what: "Turația de ralanti",
        value: "775 ± 25 rpm (750–800)",
        ref: { p: 244, fig: "18.31" },
        status: "documentat",
      },
      {
        what: "Curățarea camerei de nivel, a sitei de la intrare și a jicloarelor; strângerea șuruburilor",
        interval: "la fiecare revizie de 5 000 km",
        ref: { p: 76 },
        status: "documentat",
      },
      { what: "Sita de benzină de la intrarea în carburator", ref: { p: 252, fig: "18.40" }, status: "documentat" },
    ],
  },
  filtru_aer: {
    access: {
      summary: "De sus, cu capota deschisă: se desface capacul și se schimbă elementul de hârtie.",
      owner: true,
      ref: { p: 74 },
      status: "neverificat",
    },
    links: [
      { to: "carburator", kind: "fluid", text: "Legat de carburator printr-un tub și un burduf cu coliere." },
      { to: "compartiment_motor", kind: "fixare", text: "Pe suporți elastici, pe dublura aripii." },
    ],
    checks: [
      {
        what: "Schimbul cartușului filtrului de aer",
        interval: "la 15 000 km",
        ref: { p: 170, fig: "tab. 15.1, rd. 5" },
        status: "documentat",
      },
    ],
  },
  distribuitor: {
    access: {
      summary: "De sus, pe partea stângă: se desfac cele două cleme și se ridică capacul.",
      ref: { p: 84, fig: "6.8" },
      status: "documentat",
    },
    links: [
      { to: "fise_bujii", kind: "electric", text: "Din capac pleacă fișele spre bujii." },
      { to: "bobina", kind: "electric", text: "Fișa centrală vine de la bobină; borna 1 a bobinei merge la ruptor." },
      { to: "pompa_ulei", kind: "mecanic", text: "Același ax antrenează pompa de ulei." },
      { to: "carburator", kind: "fluid", text: "Avansul vacuumatic primește depresiunea de la carburator." },
    ],
    checks: [
      {
        what: "Distanța dintre contactele ruptorului",
        value: "0,4–0,5 mm sau Dwell 61 ± 3 % (unghi came 57 ± 2°); presiune 350–550 gf",
        interval: "la 15 000 km (tabel) / 5 000 km (text)",
        tool: "leră sau aparat Dwell",
        ref: { p: 97, fig: "6.20" },
        status: "documentat",
      },
      {
        what: "Avansul inițial (punerea la punct a aprinderii)",
        value: "0 ± 1° (0 ± 2°), cilindrul 1 la PMI compresie",
        interval: "la 15 000 km",
        tool: "lampă de control sau stroboscopică",
        ref: { p: 100, fig: "6.22" },
        status: "documentat",
      },
      {
        what: "Gresarea camei axului distribuitorului (2–3 picături de ulei)",
        interval: "la 15 000 km (prima la 10 000)",
        ref: { p: 97, fig: "tab. 15.1, rd. 10" },
        status: "documentat",
      },
    ],
  },
  bujii: {
    access: {
      summary: "De sus, pe partea stângă a chiulasei: se scoate fișa și se deșurubează cu cheia de bujii.",
      tools: ["cheie de bujii din trusă", "leră"],
      owner: true,
      ref: { p: 99 },
      status: "documentat",
    },
    links: [
      { to: "fise_bujii", kind: "electric", text: "Fiecare bujie are fișa ei de la distribuitor." },
      { to: "chiulasa", kind: "fixare", text: "Înșurubate în chiulasă." },
    ],
    checks: [
      {
        what: "Distanța dintre electrozi",
        value: "0,5–0,7 mm",
        interval: "la 15 000 km (tabel) / verificare la 5 000 km (text)",
        tool: "leră",
        ref: { p: 98, fig: "6.16" },
        status: "documentat",
      },
      { what: "Înlocuirea tuturor bujiilor odată", interval: "la 15–20 000 km", ref: { p: 98 }, status: "documentat" },
      {
        what: "Montare",
        value: "filet uns ușor cu ulei grafitat, un singur inel, întâi cu mâna; fără reducții",
        ref: { p: 99 },
        status: "documentat",
      },
    ],
  },
  fise_bujii: {
    links: [
      { to: "distribuitor", kind: "electric", text: "Pleacă din capacul distribuitorului." },
      { to: "bujii", kind: "electric", text: "Câte una la fiecare bujie, în ordinea 1-3-4-2." },
      { to: "bobina", kind: "electric", text: "Fișa centrală vine de la bobină." },
    ],
    checks: [
      {
        what: "Ordinea de aprindere",
        value: "1-3-4-2 (cilindrul 1 spre volant)",
        ref: { p: 10 },
        status: "documentat",
      },
      { what: "Nu se verifică scânteia ținând fișa la mai mult de 2 mm de masă", ref: { p: 97 }, status: "documentat" },
    ],
  },
  bobina: {
    links: [
      { to: "distribuitor", kind: "electric", text: "Borna 1 spre ruptor, fișa centrală spre capac." },
      { to: "baterie", kind: "electric", text: "Borna 15 spre baterie, prin contactul cheii." },
    ],
    checks: [
      { what: "Rezistența primarului", value: "min. 3,5 Ω", ref: { p: 83 }, status: "documentat" },
      {
        what: "Fixarea și bornele (joasă și înaltă tensiune)",
        interval: "la 5 000 km",
        ref: { p: 97 },
        status: "documentat",
      },
      {
        what: "Nu se lasă sub tensiune cu motorul oprit (contact pus, ruptor închis)",
        ref: { p: 96 },
        status: "documentat",
      },
    ],
  },
  alternator: {
    access: {
      summary: "De sus, pe partea stângă-față: bornele, apoi bulonul pe întinzător și bulonul pe bloc.",
      steps: [
        "Se deconectează bateria.",
        "Se deconectează bornele: alimentare (+), excitație și masă.",
        "Se slăbește bulonul de pe întinzător și cel de pe bloc.",
        "Se scoate cureaua ventilatorului și se ridică alternatorul.",
        "La montare se reglează tensiunea curelei.",
      ],
      ref: { p: 258, fig: "19.6" },
      status: "documentat",
    },
    links: [
      { to: "curea_ventilator", kind: "mecanic", text: "Antrenat de curea; prin el se reglează întinderea." },
      { to: "baterie", kind: "electric", text: "Încarcă bateria prin releul regulator." },
      { to: "bord", kind: "electric", text: "Voltmetrul (indicatorul de încărcare) de la bord." },
    ],
    checks: [
      BELT,
      {
        what: "Periile",
        value: "înălțime minimă 6 mm",
        interval: "la 15 000 km",
        ref: { p: 96 },
        status: "documentat",
      },
      { what: "Conexiunile bornelor (contacte slabe dau scântei)", ref: { p: 95 }, status: "documentat" },
    ],
  },
  demaror: {
    access: {
      summary:
        "Jos, la carcasa ambreiajului: după filtrul de aer și ecranul de protecție; iese lateral, tras spre față.",
      steps: [
        "Se deconectează bateria.",
        "Se scot filtrul de aer și ecranul de protecție.",
        "Se deconectează cablul pozitiv, firul releului de pornire și cablul de masă.",
        "Se desfac șuruburile de fixare și se scoate demarorul.",
      ],
      ref: { p: 256, fig: "19.4" },
      status: "documentat",
    },
    links: [
      { to: "baterie", kind: "electric", text: "Cablul gros pozitiv vine direct de la baterie." },
      { to: "ambreiaj", kind: "mecanic", text: "Pinionul cuplează pe coroana volantului, în carcasa ambreiajului." },
    ],
    checks: [
      {
        what: "Folosire",
        value: "max. 5 cicluri de 5 s, cu 30 s pauză între ele",
        ref: { p: 104 },
        status: "documentat",
      },
      { what: "Bornele, șuruburile de fixare și conductorii", ref: { p: 104 }, status: "documentat" },
    ],
  },
  baterie: {
    access: {
      summary: "De sus, cu capota deschisă; la conectare întâi + apoi −.",
      owner: true,
      ref: { p: 94 },
      status: "documentat",
    },
    links: [
      { to: "demaror", kind: "electric", text: "Cablul gros pozitiv spre demaror." },
      { to: "alternator", kind: "electric", text: "Încărcată de alternator." },
      { to: "cutie_sigurante", kind: "electric", text: "Alimentează circuitele prin siguranțe." },
    ],
    checks: [
      {
        what: "Nivelul electrolitului",
        value: "~10 mm peste plăci; numai apă distilată",
        interval: "la 1 000 km (vara la 6 zile, iarna la 15)",
        ref: { p: 94 },
        status: "documentat",
      },
      {
        what: "Starea de încărcare (densitate la +15 °C)",
        value: "1,28 încărcată / 1,20 jumătate / 1,12 descărcată (g/cm³)",
        interval: "la 10 000 km",
        tool: "densimetru",
        ref: { p: 94, fig: "tab. 15.1, rd. 7" },
        status: "documentat",
      },
      {
        what: "Bornele: curățate, unse cu vaselină neutră, strânse; piulița de masă",
        interval: "la 15 000 km",
        ref: { p: 94, fig: "tab. 15.1, rd. 21" },
        status: "documentat",
      },
    ],
  },
  cutie_sigurante: {
    links: [{ to: "baterie", kind: "electric", text: "Circuitele protejate pornesc de la baterie." }],
    checks: [
      {
        what: "Siguranțele (după 1972)",
        value:
          "2 × 15 A: claxoane, semnalizare, aprindere, plafonieră, ștergător, ventilator; 4 × 8 A: faruri, poziții, faze",
        ref: { p: 93 },
        status: "neverificat",
      },
    ],
  },
  ambreiaj: {
    access: {
      from: "jos",
      summary: "Discul și rulmentul se schimbă numai după scoaterea cutiei de viteze.",
      ref: { p: 266, fig: "20.1" },
      status: "documentat",
    },
    links: [
      { to: "bloc_motor", kind: "fixare", text: "Carcasa se prinde de bloc cu 5 șuruburi." },
      { to: "cutie_viteze", kind: "mecanic", text: "Transmite mișcarea la arborele primar al cutiei." },
      { to: "demaror", kind: "mecanic", text: "Demarorul cuplează pe coroana volantului." },
    ],
    checks: [
      {
        what: "Cursa liberă la pedala ambreiajului",
        value: "2,5–3,5 mm, reglată din piulițele de pe cablu",
        interval: "la 15 000 km",
        ref: { p: 115, fig: "7.7" },
        status: "documentat",
      },
      { what: "Nu se ține piciorul pe pedală în mers", ref: { p: 112 }, status: "documentat" },
    ],
  },
  cutie_viteze: {
    access: {
      from: "jos",
      summary:
        "Bușonul de umplere și nivel este pe partea dreaptă a carterului, cel de golire jos; scoaterea cutiei e lucru de atelier.",
      ref: { p: 116, fig: "7.8" },
      status: "documentat",
    },
    links: [
      { to: "ambreiaj", kind: "mecanic", text: "Primește mișcarea prin ambreiaj." },
      { to: "bloc_motor", kind: "fixare", text: "Prinsă de motor prin carcasa ambreiajului." },
      { to: "roata_fs", kind: "mecanic", text: "Axele planetare duc mișcarea la roțile din față." },
      { to: "roata_fd", kind: "mecanic", text: "Axele planetare duc mișcarea la roțile din față." },
    ],
    checks: [
      {
        what: "Uleiul din cutie",
        value: "2 l; T80-EP2 iarna, T90-EP2 vara (tabelul: EP 80 sau 408 ATI)",
        interval: "nivel la 5 000 km; schimb la 15 000 km (primul la 2 000–2 500)",
        ref: { p: 115, fig: "tab. 15.1, rd. 3" },
        status: "documentat",
      },
    ],
  },
  pompa_frana: {
    access: {
      summary: "Rezervorul de lichid se vede de sus, pe peretele despărțitor.",
      owner: true,
      ref: { p: 127 },
      status: "neverificat",
    },
    links: [
      { to: "roata_fs", kind: "fluid", text: "Lichidul ajunge la etrierele roților din față." },
      { to: "roata_ss", kind: "fluid", text: "Și la cilindrii roților din spate, prin limitatorul de presiune." },
    ],
    checks: [
      {
        what: "Nivelul lichidului de frână",
        value: "la reperul maxim, fără a-l depăși; orificiul de aer din capac desfundat",
        interval: "zilnic și la 5 000 km",
        ref: { p: 127, fig: "tab. 15.1, rd. 15" },
        status: "documentat",
      },
      { what: "Lichid", value: "SAE 70 R 3; lichidul purjat nu se refolosește", ref: { p: 127 }, status: "documentat" },
      { what: "Cursa liberă a pedalei de frână", value: "5 mm", ref: { p: 129, fig: "9.10" }, status: "documentat" },
    ],
  },
};
