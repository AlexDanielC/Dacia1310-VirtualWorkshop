/**
 * Component catalogue. Ids match the part nodes exported by blender/export.py.
 *
 * Accuracy status (see docs/FIDELITY.md):
 *  documentat   confirmed by a cited technical document
 *  reconstituit estimated from camera-matched photographs and reference data
 *  didactic     deliberately simplified to explain a function
 *  neverificat  needs further documentation
 */

import { CHASSIS_PARTS } from "./chassis";
import { ENGINE_PARTS } from "./engine";

export type Status = "documentat" | "reconstituit" | "didactic" | "neverificat";

export interface Opening {
  /** rotation axis in the model frame (three.js: X forward, Y up, Z to the car's right) */
  axis: [number, number, number];
  /** opening angle in degrees (sign gives the direction) */
  angle: number;
  /** status of the hinge axis and travel */
  status: Status;
}

/**
 * A window that winds down. The motion itself (pivot, angle, share of the glass that
 * disappears) is computed from the geometry in Blender and stored on the part node.
 */
export interface Winding {
  /** node name of the crank that turns with the window */
  crank: string;
  /** status of the travel */
  status: Status;
}

export interface Part {
  id: string;
  name: string;
  aliases: string[];
  category: CategoryId;
  status: Status;
  beginner: string;
  advanced: string;
  location: string;
  opening?: Opening;
  winding?: Winding;
  sources?: string[];
}

export type CategoryId =
  | "caroserie"
  | "deschideri"
  | "motor"
  | "racire"
  | "alimentare"
  | "aprindere"
  | "transmisie"
  | "frane"
  | "geamuri"
  | "iluminare"
  | "fata_spate"
  | "roti"
  | "suspensie"
  | "directie"
  | "habitaclu";

/**
 * Groups hidden under the hood or under the car: search switches X-ray on for them and looks
 * from where the job is done (the hood opens when that is from above).
 */
export const UNDER_HOOD: ReadonlySet<CategoryId> = new Set<CategoryId>([
  "motor",
  "racire",
  "alimentare",
  "aprindere",
  "transmisie",
  "frane",
  "suspensie",
  "directie",
]);

export function isUnderHood(p: Part) {
  return UNDER_HOOD.has(p.category) || p.id === "compartiment_motor";
}

export const CATEGORIES: { id: CategoryId; name: string }[] = [
  { id: "caroserie", name: "Caroserie" },
  { id: "deschideri", name: "Portiere, capotă, portbagaj" },
  { id: "motor", name: "Motor și ungere" },
  { id: "racire", name: "Răcire" },
  { id: "alimentare", name: "Alimentare și evacuare" },
  { id: "aprindere", name: "Aprindere și instalație electrică" },
  { id: "transmisie", name: "Ambreiaj și cutie de viteze" },
  { id: "frane", name: "Frâne" },
  { id: "geamuri", name: "Geamuri și ștergătoare" },
  { id: "iluminare", name: "Iluminare și semnalizare" },
  { id: "fata_spate", name: "Bare, grilă, numere" },
  { id: "roti", name: "Roți" },
  { id: "suspensie", name: "Punți și suspensie" },
  { id: "directie", name: "Direcție" },
  { id: "habitaclu", name: "Habitaclu (provizoriu)" },
];

export const STATUS_LABEL: Record<Status, string> = {
  documentat: "Documentat",
  reconstituit: "Reconstituit",
  didactic: "Didactic",
  neverificat: "Neverificat",
};

export const STATUS_COLOR: Record<Status, string> = {
  documentat: "#2f8a5b",
  reconstituit: "#3e6fa8",
  didactic: "#b8741a",
  neverificat: "#8a7f73",
};

const PHOTO = "Formă reconstituită din fotografii Wikimedia Commons cu cameră calibrată (vezi reference/).";
const FIA = "Fișa de omologare FIA A-5151 (1983), pp. 1–2: lungime 4 348 mm, lățime 1 636 mm, ampatament 2 441 mm.";

// Hinge travel is reconstructed: no documented angle has been found yet.
const DOOR_ANGLE = 64;

const OWNER_PHOTOS =
  "Aspect reconstituit după fotografii de referință ale proprietarului (păstrate local, nepublicate): portieră față, versiune cu stofă.";

const DOOR_SIDES = [
  { k: "fs", key: "fl", where: "față stânga", loc: "Stânga, față", front: true },
  { k: "fd", key: "fr", where: "față dreapta", loc: "Dreapta, față", front: true },
  { k: "ss", key: "rl", where: "spate stânga", loc: "Stânga, spate", front: false },
  { k: "sd", key: "rr", where: "spate dreapta", loc: "Dreapta, spate", front: false },
] as const;

function windows(): Part[] {
  return DOOR_SIDES.map(({ k, key, where, loc, front }) => ({
    id: `geam_${k}`,
    name: `Geam portieră ${where}`,
    aliases: ["geam lateral", "geam portieră", "geam usa", "macara geam", `geam ${where}`],
    category: "geamuri",
    status: "reconstituit",
    beginner: front
      ? "Geamul ușii. Se coboară și se ridică din manivela de pe panoul interior al portierei."
      : "Geamul ușii din spate. Coboară doar până la jumătate.",
    advanced: front
      ? "Geam curbat, acționat manual printr-o macara cu manivelă. În aplicație geamul plan coboară pe un arc, ca sticla curbată reală, și ajunge vertical în ușă, între tablă și panoul interior. Cursa este calculată din geometria modelului; mecanismul macaralei nu este încă modelat."
      : "Geam acționat manual cu manivelă. Manualul de reparații precizează că geamurile ușilor din spate coboară numai până la jumătate (p. 164); aplicația folosește această valoare.",
    location: `${loc}, în portieră.`,
    winding: { crank: `trim_${key}_crank`, status: front ? "didactic" : "documentat" },
    sources: [PHOTO],
  }));
}

function doorTrims(): Part[] {
  return DOOR_SIDES.map(({ k, where, loc, front }) => ({
    id: `panou_usa_${k}`,
    name: `Panou interior portieră ${where}`,
    aliases: ["panou ușă", "tapițerie ușă", "fata de usa", "cotieră", "mâner interior", "manivelă", "macara"],
    category: "habitaclu",
    status: front ? "reconstituit" : "didactic",
    beginner:
      "Căptușeala ușii, văzută din habitaclu: mânerul de deschidere, cotiera de care tragi ușa și manivela geamului.",
    advanced: front
      ? "Capac negru sub linia geamului, inserție din stofă bej-maro, carcasă neagră pentru mânerul interior în partea din față, mâner-cotieră care coboară în diagonală și continuă orizontal spre spate, manivelă neagră pe rozetă rotundă. Manivela se rotește când geamul coboară (numărul de ture este didactic)."
      : "Aceeași dispunere ca la ușa din față, aplicată didactic: încă nu există o fotografie de referință a panoului ușii din spate.",
    location: `${loc}, fața interioară a portierei.`,
    sources: front ? [OWNER_PHOTOS] : undefined,
  }));
}

export const PARTS: Part[] = [
  {
    id: "caroserie",
    name: "Caroserie autoportantă",
    aliases: ["caroserie", "cutie", "structură", "monococă", "body"],
    category: "caroserie",
    status: "reconstituit",
    beginner:
      "Corpul mașinii. La Dacia 1310 nu există un șasiu separat: tabla caroseriei, sudată, preia singură sarcinile, de aceea se numește autoportantă.",
    advanced:
      "Structură autoportantă din tablă de oțel ambutisată și sudată prin puncte, derivată din platforma Renault 12. Aici sunt reprezentate panourile exterioare fixe, pragurile și panoul frontal. Elementele structurale interioare (lonjeroane, traverse, ranforsări) sunt planificate pentru v0.3.",
    location: "Ansamblul de bază al automobilului.",
    sources: [FIA, PHOTO],
  },
  {
    id: "pavilion",
    name: "Pavilion și montanți",
    aliases: ["pavilion", "plafon", "acoperiș", "montanți", "stâlpi"],
    category: "caroserie",
    status: "reconstituit",
    beginner: "Acoperișul mașinii și stâlpii care îl susțin între geamuri.",
    advanced:
      "Pavilionul din tablă, cu montanții A, B și C. Montantul C are grila de ventilație a habitaclului, la Dacia 1310 cu aspectul caracteristic de fantă neagră.",
    location: "Partea superioară a habitaclului.",
    sources: [PHOTO],
  },
  {
    id: "podea",
    name: "Podea și pasaje de roți",
    aliases: ["podea", "fund", "pasaj roată", "aripa interioară", "dedesubt", "planșeu"],
    category: "caroserie",
    status: "didactic",
    beginner: "Partea de jos a caroseriei și carcasele din jurul roților.",
    advanced:
      "Reprezentare simplificată a planșeului și a pasajelor de roți. Geometria reală a podelei, a lonjeroanelor și a punctelor de prindere ale punților va fi modelată în etapa dedicată structurii (v0.3).",
    location: "Sub habitaclu și în jurul roților.",
  },
  {
    id: "aripa_fs",
    name: "Aripă față stânga",
    aliases: ["aripă față", "aripa fata stanga", "aripă"],
    category: "caroserie",
    status: "reconstituit",
    beginner: "Panoul de caroserie de deasupra roții din față, pe partea șoferului.",
    advanced:
      "Panou exterior al aripii față, cu pasajul roții și repetorul lateral de semnalizare. Rosturile cu capota și portiera sunt reconstituite din fotografii.",
    location: "Față, stânga, deasupra roții.",
    sources: [PHOTO],
  },
  {
    id: "aripa_fd",
    name: "Aripă față dreapta",
    aliases: ["aripă față", "aripa fata dreapta", "aripă"],
    category: "caroserie",
    status: "reconstituit",
    beginner: "Panoul de caroserie de deasupra roții din față, pe partea pasagerului.",
    advanced: "Simetrică aripii stângi. Include repetorul lateral de semnalizare.",
    location: "Față, dreapta, deasupra roții.",
    sources: [PHOTO],
  },
  {
    id: "aripa_ss",
    name: "Aripă spate stânga",
    aliases: ["aripă spate", "aripa spate stanga", "panou lateral spate"],
    category: "caroserie",
    status: "reconstituit",
    beginner: "Panoul lateral din spate, în jurul roții din spate stânga.",
    advanced:
      "La berlina 1310 aripa spate face corp comun cu montantul C (sudată). Include catadioptrul lateral roșu și grila de aerisire de pe montant.",
    location: "Spate, stânga.",
    sources: [PHOTO],
  },
  {
    id: "aripa_sd",
    name: "Aripă spate dreapta",
    aliases: ["aripă spate", "aripa spate dreapta", "panou lateral spate"],
    category: "caroserie",
    status: "reconstituit",
    beginner: "Panoul lateral din spate, în jurul roții din spate dreapta.",
    advanced: "Simetrică aripii spate stângi.",
    location: "Spate, dreapta.",
    sources: [PHOTO],
  },
  {
    id: "capota",
    name: "Capotă motor",
    aliases: ["capotă", "capota", "capac motor", "hood"],
    category: "deschideri",
    status: "reconstituit",
    beginner: "Capacul care acoperă compartimentul motorului. Se ridică pentru acces la motor.",
    advanced:
      "Capotă articulată în față, lângă grilă: se ridică dinspre parbriz („se deschide invers”, spre deosebire de Dacia Nova). Sensul de deschidere vine de la proprietar și din forumurile Dacia; poziția balamalelor și unghiul din aplicație sunt reconstituite. Sub ea: motorul și anexele lui (vezi grupele Motor, Răcire, Alimentare, Aprindere).",
    location: "Față, între aripi.",
    opening: { axis: [0, 0, 1], angle: -48, status: "reconstituit" },
    sources: [
      PHOTO,
      "Sensul de deschidere: proprietarul; forum DaciaClub („capota se deschide invers” la berlina clasică).",
    ],
  },
  {
    id: "portbagaj",
    name: "Capac portbagaj",
    aliases: ["portbagaj", "capota spate", "hayon", "capac portbagaj", "trunk"],
    category: "deschideri",
    status: "reconstituit",
    beginner: "Capacul din spate care închide portbagajul.",
    advanced:
      "Capac articulat la marginea dinspre lunetă, cu spoilerul negru pe muchia posterioară și inscripția DACIA 1310. Unghiul de deschidere este reconstituit.",
    location: "Spate, sub lunetă.",
    opening: { axis: [0, 0, 1], angle: -62, status: "reconstituit" },
    sources: [PHOTO],
  },
  {
    id: "portiera_fs",
    name: "Portieră față stânga",
    aliases: ["portieră", "usa sofer", "ușă față", "portiera sofer"],
    category: "deschideri",
    status: "reconstituit",
    beginner: "Ușa șoferului. Include geamul, mânerul și oglinda retrovizoare.",
    advanced:
      "Portieră cu ramă de geam integrată, balamale pe muchia frontală. Geamul coborâtor și panoul interior sunt piese separate în listă și se mișcă împreună cu portiera. Mecanismul macaralei din interiorul ușii nu este încă modelat.",
    location: "Stânga, față.",
    opening: { axis: [0, 1, 0], angle: -DOOR_ANGLE, status: "reconstituit" },
    sources: [PHOTO],
  },
  {
    id: "portiera_fd",
    name: "Portieră față dreapta",
    aliases: ["portieră", "usa pasager", "ușă față"],
    category: "deschideri",
    status: "reconstituit",
    beginner: "Ușa pasagerului din față, cu geam, mâner și oglindă.",
    advanced: "Simetrică portierei șoferului.",
    location: "Dreapta, față.",
    opening: { axis: [0, 1, 0], angle: DOOR_ANGLE, status: "reconstituit" },
    sources: [PHOTO],
  },
  {
    id: "portiera_ss",
    name: "Portieră spate stânga",
    aliases: ["portieră spate", "ușă spate"],
    category: "deschideri",
    status: "reconstituit",
    beginner: "Ușa din spate, pe stânga.",
    advanced: "Muchia posterioară ocolește pasajul roții spate. Balamale pe montantul B.",
    location: "Stânga, spate.",
    opening: { axis: [0, 1, 0], angle: -DOOR_ANGLE, status: "reconstituit" },
    sources: [PHOTO],
  },
  {
    id: "portiera_sd",
    name: "Portieră spate dreapta",
    aliases: ["portieră spate", "ușă spate"],
    category: "deschideri",
    status: "reconstituit",
    beginner: "Ușa din spate, pe dreapta.",
    advanced: "Simetrică portierei spate stângi.",
    location: "Dreapta, spate.",
    opening: { axis: [0, 1, 0], angle: DOOR_ANGLE, status: "reconstituit" },
    sources: [PHOTO],
  },
  ...windows(),
  ...doorTrims(),
  {
    id: "parbriz",
    name: "Parbriz",
    aliases: ["parbriz", "geam față", "windshield"],
    category: "geamuri",
    status: "reconstituit",
    beginner: "Geamul din față, prin care privește șoferul.",
    advanced: "Parbriz curbat montat în garnitură de cauciuc. Curbura este reconstituită din fotografii.",
    location: "Între capotă și pavilion.",
    sources: [PHOTO],
  },
  {
    id: "luneta",
    name: "Lunetă",
    aliases: ["lunetă", "luneta", "geam spate"],
    category: "geamuri",
    status: "reconstituit",
    beginner: "Geamul din spate.",
    advanced: "Lunetă curbată, în garnitură de cauciuc. La unele echipări are rezistență de dezaburire.",
    location: "Între pavilion și capacul portbagajului.",
    sources: [PHOTO],
  },
  {
    id: "stergatoare",
    name: "Ștergătoare parbriz",
    aliases: ["ștergătoare", "stergatoare", "lamele", "wipers", "brațe ștergător"],
    category: "geamuri",
    status: "reconstituit",
    beginner: "Brațele care curăță parbrizul de apă.",
    advanced:
      "Două brațe cu lamele, în poziția de repaus. Mecanismul (motor, timonerie) va fi adăugat împreună cu instalația electrică.",
    location: "Baza parbrizului.",
  },
  {
    id: "panou_faruri",
    name: "Panou faruri",
    aliases: ["mască", "masca fata", "panou faruri"],
    category: "fata_spate",
    status: "reconstituit",
    beginner: "Panoul negru din față în care sunt montate cele patru faruri.",
    advanced: "Mască din plastic negru pentru varianta cu patru faruri rotunde și grilă neagră.",
    location: "Față, sub capotă.",
    sources: [PHOTO],
  },
  {
    id: "grila",
    name: "Grilă radiator și emblemă",
    aliases: ["grilă", "grila", "mască radiator", "emblemă", "sigla", "logo"],
    category: "fata_spate",
    status: "reconstituit",
    beginner: "Grila din față prin care intră aerul spre radiator, cu sigla Dacia.",
    advanced: "Grilă neagră cu lamele orizontale și emblema în formă de scut a anilor ’80.",
    location: "Față, între faruri.",
    sources: [PHOTO],
  },
  ...(["si", "se", "di", "de"] as const).map((k): Part => {
    const side = k[0] === "s" ? "stânga" : "dreapta";
    const pos = k[1] === "i" ? "interior" : "exterior";
    return {
      id: `far_${k}`,
      name: `Far ${side} ${pos}`,
      aliases: ["far", "faruri", "lumini", "far rotund", "optică"],
      category: "iluminare",
      status: "reconstituit",
      beginner: "Unul dintre cele patru faruri rotunde. Luminează drumul pe timp de noapte.",
      advanced:
        "Far rotund cu reflector parabolic și dispersor striat. Repartizarea fazelor (scurtă / lungă) între farurile interioare și exterioare trebuie confirmată din documentația variantei.",
      location: `Față, ${side}, ${pos}.`,
    };
  }),
  {
    id: "semnalizare_fs",
    name: "Semnalizare față stânga",
    aliases: ["semnalizare", "semnalizator", "lampă poziție", "pozitie"],
    category: "iluminare",
    status: "reconstituit",
    beginner: "Lampa portocalie din bara față care clipește la schimbarea direcției.",
    advanced: "Lampă cu dispersor portocaliu (semnalizare) și alb (poziție), integrată în bara din plastic.",
    location: "Bara față, stânga.",
  },
  {
    id: "semnalizare_fd",
    name: "Semnalizare față dreapta",
    aliases: ["semnalizare", "semnalizator", "lampă poziție", "pozitie"],
    category: "iluminare",
    status: "reconstituit",
    beginner: "Lampa portocalie din bara față, pe dreapta.",
    advanced: "Simetrică semnalizării stângi.",
    location: "Bara față, dreapta.",
  },
  {
    id: "stop_s",
    name: "Lampă spate stânga",
    aliases: ["stop", "stopuri", "lampă spate", "tripla", "lampa marsarier"],
    category: "iluminare",
    status: "reconstituit",
    beginner: "Lampa din spate: roșu pentru poziție și frână, portocaliu pentru semnalizare, alb pentru marșarier.",
    advanced:
      "Bloc optic dreptunghiular cu trei compartimente. Împărțirea exactă a funcțiilor în compartimente trebuie verificată pentru fiecare an de fabricație.",
    location: "Spate, stânga.",
    sources: [PHOTO],
  },
  {
    id: "stop_d",
    name: "Lampă spate dreapta",
    aliases: ["stop", "stopuri", "lampă spate", "tripla"],
    category: "iluminare",
    status: "reconstituit",
    beginner: "Lampa din spate, pe dreapta.",
    advanced: "Simetrică lămpii stângi.",
    location: "Spate, dreapta.",
    sources: [PHOTO],
  },
  {
    id: "bara_fata",
    name: "Bară de protecție față",
    aliases: ["bară față", "bara fata", "bară", "spoiler", "colțari"],
    category: "fata_spate",
    status: "reconstituit",
    beginner: "Bara neagră din față care protejează caroseria la șocuri mici.",
    advanced: "Bară din plastic negru cu tampoane verticale, tipică versiunilor de după 1984.",
    location: "Față, jos.",
    sources: [PHOTO],
  },
  {
    id: "bara_spate",
    name: "Bară de protecție spate",
    aliases: ["bară spate", "bara spate", "bară"],
    category: "fata_spate",
    status: "reconstituit",
    beginner: "Bara neagră din spate.",
    advanced: "Bară din plastic negru, înfășurată până la pasajele roților spate.",
    location: "Spate, jos.",
  },
  {
    id: "numar_fata",
    name: "Număr de înmatriculare față",
    aliases: ["număr", "numar", "plăcuță", "placa"],
    category: "fata_spate",
    status: "didactic",
    beginner: "Plăcuța cu numărul de înmatriculare din față.",
    advanced: "Număr fictiv, folosit doar pentru aspect. Aplicația nu reproduce numere reale.",
    location: "Bara față.",
  },
  {
    id: "numar_spate",
    name: "Număr de înmatriculare spate",
    aliases: ["număr", "numar", "plăcuță", "placa"],
    category: "fata_spate",
    status: "didactic",
    beginner: "Plăcuța cu numărul de înmatriculare din spate.",
    advanced: "Număr fictiv. Lampa de iluminare a numărului va fi adăugată cu instalația electrică.",
    location: "Panoul spate, între stopuri.",
  },
  {
    id: "buson_rezervor",
    name: "Bușon rezervor",
    aliases: ["bușon", "buson", "capac rezervor", "rezervor", "benzina"],
    category: "fata_spate",
    status: "reconstituit",
    beginner: "Capacul gurii de alimentare cu benzină.",
    advanced:
      "La berlina 1310 gura de alimentare se află pe panoul din spate, lângă numărul de înmatriculare. Rezervorul și conductele vor fi modelate cu sistemul de alimentare.",
    location: "Panoul spate, dreapta numărului.",
    sources: [PHOTO],
  },
  {
    id: "toba_finala",
    name: "Tobă finală și țeavă de eșapament",
    aliases: ["tobă finală", "toba finala", "tobă", "toba", "țeavă eșapament", "evacuare"],
    category: "alimentare",
    status: "didactic",
    beginner: "Toba din spate, care reduce zgomotul, și capătul țevii prin care ies gazele arse.",
    advanced:
      "Tobă transversală în spatele punții și ieșirea țevii sub bara spate, pe stânga. Formă și traseu schematice (manualul nu are un capitol despre evacuare).",
    location: "Sub partea din spate, în spatele punții; ieșirea sub bara spate.",
  },
  ...(
    [
      ["roata_fs", "față stânga"],
      ["roata_fd", "față dreapta"],
      ["roata_ss", "spate stânga"],
      ["roata_sd", "spate dreapta"],
    ] as const
  ).map(([id, pos]): Part => ({
    id,
    name: `Roată ${pos}`,
    aliases: ["roată", "roata", "jantă", "janta", "anvelopă", "cauciuc", "prezoane"],
    category: "roti",
    status: "reconstituit",
    beginner: "Roata: janta de tablă și anvelopa. Se prinde de butuc cu trei prezoane.",
    advanced:
      "Jantă de oțel 13″ cu fante de aerisire și capac central, anvelopă 155 SR 13 (dimensiune de referință). Prinderea cu trei piulițe este specifică platformei; cuplul de strângere nu este afișat până la confirmarea din manual.",
    location: `Roata ${pos}.`,
  })),
  {
    id: "bord",
    name: "Planșă de bord",
    aliases: ["bord", "planșa bord", "tablou bord", "ceasuri"],
    category: "habitaclu",
    status: "didactic",
    beginner: "Bordul din fața șoferului. Aici este doar o formă provizorie.",
    advanced: "Volum provizoriu. Planșa documentată, cu instrumentele de bord, este obiectivul v0.2.",
    location: "Habitaclu, față.",
  },
  {
    id: "volan",
    name: "Volan",
    aliases: ["volan", "steering"],
    category: "habitaclu",
    status: "didactic",
    beginner: "Volanul, pe partea stângă.",
    advanced: "Formă provizorie; modelul cu patru spițe al perioadei va fi reprodus în v0.2.",
    location: "Habitaclu, stânga.",
  },
  {
    id: "scaune",
    name: "Scaune",
    aliases: ["scaun", "scaune", "banchetă", "bancheta"],
    category: "habitaclu",
    status: "didactic",
    beginner: "Scaunele din față și bancheta din spate (forme provizorii).",
    advanced: "Volume provizorii, ca să nu se vadă gol prin geamuri. Tapițeria documentată urmează în v0.2.",
    location: "Habitaclu.",
  },
  {
    id: "mocheta",
    name: "Mochetă",
    aliases: ["mochetă", "covor", "podea habitaclu"],
    category: "habitaclu",
    status: "didactic",
    beginner: "Covorul de pe podeaua habitaclului.",
    advanced: "Suprafață provizorie.",
    location: "Habitaclu, jos.",
  },
  ...ENGINE_PARTS,
  ...CHASSIS_PARTS,
];

export const PART_BY_ID = new Map(PARTS.map((p) => [p.id, p]));

/** Documented reference dimensions shown in technical mode (metres). */
export const DIMENSIONS = [
  { id: "length", label: "Lungime", value: 4.348, status: "documentat" as Status },
  { id: "width", label: "Lățime", value: 1.636, status: "documentat" as Status },
  { id: "wheelbase", label: "Ampatament", value: 2.441, status: "documentat" as Status },
];
