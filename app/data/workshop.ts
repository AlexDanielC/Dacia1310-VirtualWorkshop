/**
 * Workshop knowledge per part: how to reach it (access), what it is connected to (links)
 * and what to check (checks). Every entry cites the repair manual by page.
 *
 * The manual is "Autoturismul Dacia 1300" (Editura Tehnică, 1975). Where the Dacia 1310 may
 * differ (lamps, dashboard, later equipment), the entry is marked `neverificat`.
 * Keys are part ids from catalog.ts; a unit test checks that they and every link target exist.
 */
import type { Status } from "./catalog";
import { CHASSIS_WORKSHOP } from "./chassis";
import { ENGINE_WORKSHOP } from "./engine";

/** A citation in the manual: book page, optional figure or table. */
export interface ManualRef {
  p: number;
  fig?: string;
}

/** Where the job is done from: above with the hood open, or underneath on a ramp or pit. */
export type Approach = "sus" | "jos";

export interface Access {
  /** one sentence: where you reach it from and what is in the way */
  summary: string;
  /** camera approach when the part is found by search (default: sus) */
  from?: Approach;
  /** steps in order, as the manual gives them */
  steps?: string[];
  tools?: string[];
  /** the manual marks the job as one the owner can do */
  owner?: boolean;
  ref?: ManualRef;
  status: Status;
}

export type LinkKind = "fixare" | "mecanic" | "electric" | "fluid" | "acces";

export interface Link {
  /** part id; highlighted in 3D while the card is open */
  to: string;
  kind: LinkKind;
  text: string;
  ref?: ManualRef;
}

export interface Check {
  what: string;
  value?: string;
  /** maintenance interval as the manual states it */
  interval?: string;
  tool?: string;
  ref: ManualRef;
  status: Status;
}

export interface Workshop {
  access?: Access;
  links?: Link[];
  checks?: Check[];
  /** a known disagreement or a difference from the 1310, shown under the sections */
  note?: string;
}

export const MANUAL = "Manual „Autoturismul Dacia 1300”, Editura Tehnică, 1975";

export const LINK_LABEL: Record<LinkKind, string> = {
  fixare: "Fixare",
  mecanic: "Mecanic",
  electric: "Electric",
  fluid: "Fluid",
  acces: "Acces",
};

export function cite(r: ManualRef) {
  return `p. ${r.p}${r.fig ? `, ${r.fig.startsWith("tab") ? r.fig : `fig. ${r.fig}`}` : ""}`;
}

// ------------------------------------------------------------------ shared entries

const GREASE_HINGES: Check = {
  what: "Gresarea balamalelor, broaștelor și articulațiilor",
  interval: "la 15 000 km (prima dată la 2 000 km)",
  ref: { p: 170, fig: "tab. 15.1, rd. 14" },
  status: "documentat",
};

const TYRES: Check[] = [
  {
    what: "Presiunea în pneuri, la rece",
    value: "155 × 13: 1,5–1,6 bar față, 1,7–1,8 bar spate; încărcat 1,7–1,8 / 2,0 bar (după marcă)",
    interval: "la 5 000 km și înainte de drum lung",
    tool: "manometru",
    ref: { p: 136, fig: "tab. 10.1" },
    status: "neverificat",
  },
  {
    what: "Uzura pneurilor",
    interval: "la 5 000 km",
    tool: "șubler",
    ref: { p: 172, fig: "tab. 15.1, rd. 33" },
    status: "documentat",
  },
  {
    what: "Permutarea roților, după schema din manual",
    interval: "la 5 000 km",
    ref: { p: 138, fig: "10.6" },
    status: "documentat",
  },
];

function door(front: boolean, side: "s" | "d"): Workshop {
  const k = `${front ? "f" : "s"}${side}`;
  const checks: Check[] = [
    GREASE_HINGES,
    {
      what: "Protecția anticorosivă în interiorul ușii, prin găurile de Ø 8 mm",
      value: "Tectyl sau Elaskon K 60, la peste 10 °C",
      interval: "din primul an, apoi toamna",
      ref: { p: 180, fig: front ? "16.7" : "16.8" },
      status: "documentat",
    },
  ];
  if (!front) {
    checks.push({
      what: "Siguranța pentru copii: ușa nu se mai deschide din interior",
      value: "se rotește șurubul de comandă cu o șurubelniță",
      ref: { p: 163, fig: "12.17" },
      status: "neverificat",
    });
  }
  return {
    access: {
      summary: front
        ? "Ușa se deschide din mânerul exterior sau din cel interior; din exterior se încuie cu cheia."
        : "Ușile din spate se încuie numai din interior, apăsând butonul din dreptul mânerului.",
      ref: { p: 163 },
      status: "neverificat",
    },
    links: [
      { to: `geam_${k}`, kind: "mecanic", text: "Geamul coborâtor, montat în ușă." },
      { to: `panou_usa_${k}`, kind: "fixare", text: "Panoul interior, cu mânerul și manivela geamului." },
    ],
    checks,
  };
}

function headlamp(): Workshop {
  return {
    access: {
      summary: "Becul se schimbă din față: se scoate ornamentul, apoi blocul optic, apoi becul din soclu.",
      steps: [
        "Se slăbesc cele 3 șuruburi ale ornamentului și se scoate ornamentul.",
        "Se îndepărtează cu o șurubelniță suportul de oțel al clemei.",
        "Se trage blocul optic spre exterior și se desface clema de jos.",
        "Se scoate soclul cu becul, apăsând clemele de fixare ale becului.",
        "Becul nou se montează numai după degajarea lui de orientare; apoi se reglează farurile.",
      ],
      tools: ["șurubelniță"],
      owner: true,
      ref: { p: 265, fig: "19.14" },
      status: "neverificat",
    },
    links: [
      { to: "panou_faruri", kind: "fixare", text: "Blocul optic se fixează în panoul farurilor." },
      { to: "capota", kind: "acces", text: "Conductorii și soclul se văd de sub capotă." },
    ],
    checks: [
      {
        what: "Reglarea farurilor",
        interval: "la 15 000 km (prima dată la 2 000 km)",
        ref: { p: 172, fig: "tab. 15.1, rd. 22" },
        status: "documentat",
      },
      {
        what: "Verificare pe ecran, mașina goală, la 10 m de perete",
        value: "faza scurtă: marginea petei cu 10–25 cm sub centrul farului",
        tool: "ecran sau perete vertical",
        ref: { p: 105, fig: "6.27" },
        status: "documentat",
      },
      {
        what: "Reglaj: șurubul 1 pentru direcție, șurubul 2 pentru înălțime, maneta 3 pentru încărcare",
        ref: { p: 105, fig: "6.26" },
        status: "neverificat",
      },
      {
        what: "Siguranțe: faruri, faza mică și faza mare",
        value: "4 siguranțe de 8 A (după 1972)",
        ref: { p: 93 },
        status: "neverificat",
      },
    ],
    note: "Procedura din manual este pentru farurile dreptunghiulare ale lui 1300. La 1310 cu patru faruri rotunde pașii pot diferi.",
  };
}

function rearLamp(): Workshop {
  return {
    checks: [
      {
        what: "Becuri",
        value: "stop și poziție 21/5 W, semnalizare 21 W",
        ref: { p: 10 },
        status: "neverificat",
      },
      {
        what: "Controlul instalației electrice (becuri, conductori)",
        interval: "la 5 000 km",
        ref: { p: 172, fig: "tab. 15.1, rd. 40" },
        status: "documentat",
      },
    ],
    links: [{ to: "portbagaj", kind: "acces", text: "Soclurile se văd din portbagaj." }],
    note: "Valorile sunt pentru lămpile lui 1300; blocul optic al lui 1310 este altul.",
  };
}

function frontIndicator(): Workshop {
  return {
    checks: [
      { what: "Becuri", value: "semnalizare 21 W, poziție 5 W", ref: { p: 10 }, status: "neverificat" },
      {
        what: "Cadența semnalizării",
        value: "60–90 cicluri pe minut; releul este sub tabloul de bord",
        ref: { p: 92 },
        status: "documentat",
      },
    ],
    links: [
      { to: "bara_fata", kind: "fixare", text: "Lampa este integrată în bara față." },
      { to: "bord", kind: "electric", text: "Releul de semnalizare este sub tabloul de bord." },
    ],
  };
}

function wheel(): Workshop {
  return {
    access: {
      summary: "Cricul se agață în locașul de sub prag, cel mai apropiat de roată; frâna de mână trasă.",
      steps: [
        "Se trage frâna de mână.",
        "Se agață clema cricului în locașul din lonjeron, sub prag.",
        "Se rotește cricul până ce talpa atinge solul, apoi se ridică cu manivela.",
      ],
      tools: ["cric", "cheie de roți"],
      owner: true,
      ref: { p: 221, fig: "18.1" },
      status: "documentat",
    },
    links: [{ to: "podea", kind: "acces", text: "Punctele de sprijin pentru cric și capre sunt pe praguri." }],
    checks: [
      ...TYRES,
      {
        what: "Janta se prinde pe butuc cu trei piulițe",
        ref: { p: 135 },
        status: "documentat",
      },
    ],
  };
}

// ------------------------------------------------------------------ entries

export const WORKSHOP: Record<string, Workshop> = {
  caroserie: {
    access: {
      summary: "Pentru ridicare: cricul în cele patru locașuri de sub praguri sau caprele în aceleași puncte.",
      ref: { p: 174, fig: "16.1" },
      status: "documentat",
    },
    checks: [
      {
        what: "Controlul caroseriei: fisuri, desprinderi, rupturi",
        interval: "la 5 000 km",
        ref: { p: 172, fig: "tab. 15.1, rd. 39" },
        status: "documentat",
      },
      {
        what: "Protecția anticorosivă în corpurile închise (lonjeroane, praguri, traverse)",
        value: "punctele 1–21 din schemă",
        interval: "din primul an, apoi toamna",
        ref: { p: 178, fig: "16.5" },
        status: "documentat",
      },
      {
        what: "Plăcuțele de identificare, pe dublura aripii din față, în compartimentul motor",
        ref: { p: 5, fig: "1.1" },
        status: "neverificat",
      },
    ],
  },
  podea: {
    checks: [
      {
        what: "Punctele de sprijin pentru cric și capre",
        value: "patru, sub praguri",
        ref: { p: 174, fig: "16.1" },
        status: "documentat",
      },
      {
        what: "Zonele în care se corodează dedesubtul",
        ref: { p: 178, fig: "16.4" },
        status: "documentat",
      },
    ],
  },
  capota: {
    access: {
      summary: "Se deschide din habitaclu: butonul de sub planșa bordului, în stânga coloanei volanului.",
      steps: [
        "Se trage butonul de sub planșa bordului; capota se ridică singură câțiva centimetri.",
        "Se ridică de la marginea dinspre parbriz: capota e articulată în față, lângă grilă.",
        "Se sprijină pe tija suport.",
        "La închidere se lasă să cadă de la circa 20 cm; nu se apasă cu mâna, ca să nu se strice închizătorul.",
      ],
      owner: true,
      ref: { p: 162, fig: "12.16" },
      status: "neverificat",
    },
    links: [{ to: "bord", kind: "acces", text: "Butonul de deschidere este sub planșa bordului." }],
    checks: [
      GREASE_HINGES,
      {
        what: "Protecția anticorosivă a capotei",
        ref: { p: 181, fig: "16.9" },
        status: "documentat",
      },
    ],
  },
  portbagaj: {
    access: {
      summary: "Se deschide cu cheia: se răsucește în broască, se apasă butonul și capacul se ridică singur.",
      owner: true,
      ref: { p: 163 },
      status: "neverificat",
    },
    links: [
      {
        to: "buson_rezervor",
        kind: "acces",
        text: "Rezervorul de benzină este sub podeaua portbagajului.",
        ref: { p: 58, fig: "5.1" },
      },
    ],
    checks: [
      GREASE_HINGES,
      {
        what: "Protecția anticorosivă în portbagaj",
        ref: { p: 181, fig: "16.11" },
        status: "documentat",
      },
    ],
  },
  portiera_fs: door(true, "s"),
  portiera_fd: door(true, "d"),
  portiera_ss: door(false, "s"),
  portiera_sd: door(false, "d"),
  geam_ss: {
    checks: [
      {
        what: "Cât coboară geamul ușii din spate",
        value: "numai până la jumătate",
        ref: { p: 164 },
        status: "documentat",
      },
    ],
  },
  geam_sd: {
    checks: [
      {
        what: "Cât coboară geamul ușii din spate",
        value: "numai până la jumătate",
        ref: { p: 164 },
        status: "documentat",
      },
    ],
  },
  parbriz: {
    checks: [
      { what: "Rezervorul spălătorului de parbriz", value: "0,6 l", ref: { p: 19 }, status: "documentat" },
      {
        what: "Iarna, în rezervorul spălătorului",
        value: "apă cu 10 % alcool și o lingură de detergent praf",
        ref: { p: 166 },
        status: "documentat",
      },
    ],
    links: [{ to: "stergatoare", kind: "mecanic", text: "Ștergătoarele curăță parbrizul." }],
  },
  stergatoare: {
    checks: [
      {
        what: "Poziția de oprire a lamelelor",
        value: "la circa 5 cm de chederul parbrizului",
        ref: { p: 104, fig: "6.25" },
        status: "documentat",
      },
      {
        what: "Se folosesc numai pe parbriz umed; lamelele se curăță periodic",
        ref: { p: 104 },
        status: "documentat",
      },
      GREASE_HINGES,
    ],
    links: [{ to: "parbriz", kind: "mecanic", text: "Brațele se sprijină pe parbriz." }],
  },
  luneta: {
    checks: [
      {
        what: "Dezaburirea lunetei (doar la echiparea Super Lux)",
        value: "contactul se ține pornit numai cât este nevoie",
        ref: { p: 161 },
        status: "neverificat",
      },
    ],
  },
  far_si: headlamp(),
  far_se: headlamp(),
  far_di: headlamp(),
  far_de: headlamp(),
  semnalizare_fs: frontIndicator(),
  semnalizare_fd: frontIndicator(),
  stop_s: rearLamp(),
  stop_d: rearLamp(),
  numar_spate: {
    checks: [{ what: "Becul lămpii de număr", value: "5 W", ref: { p: 10 }, status: "neverificat" }],
  },
  buson_rezervor: {
    access: {
      summary: "Bușonul se deschide cu cheie; rezervorul de 50 l este sub podeaua portbagajului.",
      ref: { p: 58, fig: "5.1" },
      status: "documentat",
    },
    links: [{ to: "portbagaj", kind: "acces", text: "Rezervorul este sub podeaua portbagajului." }],
    checks: [
      { what: "Capacitatea rezervorului", value: "50 l", ref: { p: 19 }, status: "documentat" },
      {
        what: "Bușonul are supapă de aerisire; se folosește numai bușonul original",
        ref: { p: 58 },
        status: "documentat",
      },
      {
        what: "Curățarea rezervorului (barbotare cu 10 l de benzină)",
        interval: "la 3 ani",
        ref: { p: 74 },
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
  roata_fs: wheel(),
  roata_fd: wheel(),
  roata_ss: wheel(),
  roata_sd: wheel(),
  bord: {
    access: {
      summary: "Tabloul de bord se scoate prin față, fără a demonta planșa.",
      steps: [
        "Se deconectează bateria.",
        "Se desfac blocurile de racord și cablul kilometrajului.",
        "Se apasă marginea tabloului în dreptul celor două cleme și se scoate.",
      ],
      ref: { p: 263, fig: "19.12" },
      status: "neverificat",
    },
    links: [
      { to: "capota", kind: "acces", text: "Butonul de deschidere a capotei este sub planșă, în stânga coloanei." },
    ],
    checks: [
      {
        what: "Martorii de bord: presiunea uleiului, temperatura apei, încărcarea",
        value: "lampa roșie aprinsă în mers: se oprește motorul",
        ref: { p: 155 },
        status: "neverificat",
      },
    ],
    note: "Tabloul din manual este al lui 1300; la 1310 bordul și martorii sunt diferiți.",
  },
  volan: {
    checks: [
      {
        what: "Poziția volanului față de direcție, cu roțile drepte",
        value: "cota C de 65 mm",
        ref: { p: 120, fig: "8.3" },
        status: "neverificat",
      },
      {
        what: "Jocurile în caseta și bieletele de direcție",
        interval: "la 15 000 km",
        ref: { p: 120 },
        status: "documentat",
      },
    ],
  },
  scaune: {
    checks: [
      {
        what: "Reglarea scaunului: butonul din față (culisare) și rozeta (înclinarea spătarului)",
        ref: { p: 164, fig: "12.18" },
        status: "neverificat",
      },
    ],
  },
};

Object.assign(WORKSHOP, ENGINE_WORKSHOP, CHASSIS_WORKSHOP);

export function workshopOf(id: string): Workshop | undefined {
  return WORKSHOP[id];
}

/** Ids of the parts linked to a part, for highlighting. */
export function linkedIds(id: string): string[] {
  return (WORKSHOP[id]?.links ?? []).map((l) => l.to);
}

/** True when a part has something to check periodically (used by the maintenance filter). */
/** Checks with a maintenance interval, in the order the card lists them. */
export function maintenanceOf(id: string): Check[] {
  return (WORKSHOP[id]?.checks ?? []).filter((c) => !!c.interval);
}

export function hasMaintenance(id: string) {
  return maintenanceOf(id).length > 0;
}
