/**
 * Parts under the car: front and rear suspension, wheel brakes, drive shafts and steering
 * (geometry: blender/dacia/chassis.py) and their workshop data.
 *
 * Shapes are simplified and positions scaled from the manual's sections (fig. 10.1 a, 10.7 a),
 * so every part is `didactic`. Values in the cards come from "Autoturismul Dacia 1300" (1975).
 */
import type { Part } from "./catalog";
import type { Check, Link, ManualRef, Workshop } from "./workshop";

const MAN = "Manual „Autoturismul Dacia 1300”, Editura Tehnică, 1975: construcție și legături după text și figuri.";
const SHAPE = "Formă simplificată; poziții scalate din secțiunile fig. 10.1 a și 10.7 a (anvelopa 155-13 dă scara).";

type Def = Omit<Part, "sources" | "status"> & Partial<Pick<Part, "status" | "sources">>;
const part = (p: Def): Part => ({ status: "didactic", sources: [MAN, SHAPE], ...p });

type Side = readonly [suffix: string, where: string];
const FRONT: Side[] = [
  ["fs", "față stânga"],
  ["fd", "față dreapta"],
];
const REAR: Side[] = [
  ["ss", "spate stânga"],
  ["sd", "spate dreapta"],
];

export const CHASSIS_PARTS: Part[] = [
  // ---------------------------------------------------------------- front suspension
  ...FRONT.map(([k, where]) =>
    part({
      id: `brat_inf_${k}`,
      name: `Braț inferior ${where}`,
      aliases: ["braț inferior", "brat inferior", "flexibloc", "flexbloc", "rotulă inferioară", "bascula", "triunghi"],
      category: "suspensie",
      beginner: "Brațul de jos al roții din față. Leagă fuzeta de caroserie și lasă roata să urce și să coboare.",
      advanced:
        "Braț din tablă ambutisată, articulat pe axul 17 prin două flexiblocuri (bucșe de cauciuc). Spre fuzetă are rotula 15, etanșată cu burduf și unsă pe viață (fără gresor). Bara stabilizatoare se prinde de el printr-o bieletă.",
      location: `Sub mașină, roata ${where}, jos.`,
    }),
  ),
  ...FRONT.map(([k, where]) =>
    part({
      id: `brat_sup_${k}`,
      name: `Braț superior și tirant ${where}`,
      aliases: ["braț superior", "brat superior", "tirant", "tirant de fugă", "rotulă superioară", "bucșă braț"],
      category: "suspensie",
      beginner:
        "Brațul de sus al roții din față. Pe el stă amortizorul. Un tirant oblic îl ține să nu se miște înainte-înapoi.",
      advanced:
        "Braț din tablă ambutisată, prins de traversa din față printr-o bucșă de cauciuc; spre fuzetă are rotula 16, etanșă și unsă pe viață. Tirantul (tirant de fugă), așezat oblic, îl leagă de lonjeron printr-un tampon elastic și preia șocurile din planul longitudinal.",
      location: `În spatele roții ${where}, deasupra axei planetare.`,
    }),
  ),
  ...FRONT.map(([k, where]) =>
    part({
      id: `fuzeta_${k}`,
      name: `Fuzetă ${where}`,
      aliases: ["fuzetă", "fuzeta", "portfuzetă", "pivot", "braț direcție", "rulmenți roată"],
      category: "suspensie",
      beginner: "Piesa pe care se rotește roata din față și care virează când întorci volanul.",
      advanced:
        "Portfuzeta este fixată între rotulele brațului inferior și ale celui superior. Poartă butucul cu disc pe doi rulmenți radiali cu bile și are brațul de care se prinde bieleta de direcție.",
      location: `În interiorul roții ${where}.`,
    }),
  ),
  ...FRONT.map(([k, where]) =>
    part({
      id: `amortizor_${k}`,
      name: `Amortizor ${where}`,
      aliases: ["amortizor", "amortizoare", "telescop", "tampoane amortizor"],
      category: "suspensie",
      beginner: "Oprește mașina să tot salte după o denivelare. Stă vertical, în interiorul arcului.",
      advanced:
        "Amortizor hidraulic telescopic cu dublu efect și limitator de cursă interior, montat vertical: jos pe brațul superior printr-un cuzinet elastic, sus pe caroserie (în turnul din compartimentul motor) prin tampoane de cauciuc.",
      location: `În turnul din compartimentul motor, deasupra roții ${where}.`,
    }),
  ),
  ...FRONT.map(([k, where]) =>
    part({
      id: `arc_${k}`,
      name: `Arc ${where}`,
      aliases: ["arc", "arcuri", "arc elicoidal", "taler arc"],
      category: "suspensie",
      beginner: "Arcul care ține greutatea mașinii pe roata din față. Este în jurul amortizorului.",
      advanced:
        "Arc elicoidal cu diametru exterior mare, concentric cu amortizorul. Are sus o zonă plată de sprijin și jos una elicoidală; la ambele capete se montează obligatoriu tubul de protecție din plastic (fig. 10.5).",
      location: `În turnul din compartimentul motor, deasupra roții ${where}.`,
    }),
  ),
  part({
    id: "bara_stab_fata",
    name: "Bară stabilizatoare față",
    aliases: ["bară stabilizatoare", "bara stabilizatoare", "antiruliu", "bielete bară", "tampoane bară"],
    category: "suspensie",
    beginner: "O bară care leagă cele două roți din față și împiedică mașina să se încline mult în viraje.",
    advanced:
      "Bară de torsiune așezată în fața punții. La mijloc este prinsă de caroserie prin două tampoane elastice și bride, iar la capete se leagă de brațele inferioare prin bielete (fig. 10.2).",
    location: "Sub mașină, în fața punții din față.",
  }),
  part({
    id: "axe_planetare",
    name: "Axe planetare",
    aliases: ["axe planetare", "planetare", "planetară", "cuplaj", "tripodă", "burduf planetară", "transmisie"],
    category: "transmisie",
    beginner: "Cele două axe care duc mișcarea de la cutia de viteze la roțile din față.",
    advanced:
      "Câte o axă pentru fiecare roată din față, cu cuplaje la capete protejate de burdufuri de cauciuc. La spălare, axele planetare și burdufurile nu se stropesc cu jet sub presiune (p. 168).",
    location: "Între cutia de viteze și roțile din față.",
  }),
  // ---------------------------------------------------------------- front brakes
  ...FRONT.map(([k, where]) =>
    part({
      id: `disc_frana_${k}`,
      name: `Disc de frână și butuc ${where}`,
      aliases: ["disc", "disc frână", "disc frana", "butuc", "rulmenți"],
      category: "frane",
      beginner: "Discul de fontă care se rotește cu roata; plăcuțele îl strâng ca să frâneze.",
      advanced:
        "Disc din fontă, turnat într-o singură piesă cu butucul roții, montat pe fuzetă pe doi rulmenți radiali cu bile.",
      location: `În interiorul roții ${where}.`,
    }),
  ),
  ...FRONT.map(([k, where]) =>
    part({
      id: `etrier_${k}`,
      name: `Etrier de frână ${where}`,
      aliases: ["etrier", "etrier frână", "plăcuțe", "placute", "saboți față", "aerisire"],
      category: "frane",
      beginner: "Piesa care strânge discul cu plăcuțele când apeși frâna.",
      advanced:
        "Etrier flotant cu corp din aliaj de aluminiu și un singur piston cu garnitură torică. Are ștuțul pentru furtunul flexibil și șurubul de aerisire. Poziția pe circumferința discului nu este verificată.",
      location: `Pe discul roții ${where}.`,
    }),
  ),
  // ---------------------------------------------------------------- rear axle
  part({
    id: "punte_spate",
    name: "Punte spate (axă rigidă)",
    aliases: ["punte spate", "axă spate", "axa spate", "punte rigidă", "fuzete spate"],
    category: "suspensie",
    beginner: "Axa dintr-o bucată care leagă cele două roți din spate.",
    advanced:
      "Axă rigidă din tablă groasă ambutisată, cu fuzetele roților din spate sudate la capete. Pe ea stau talerele arcurilor.",
    location: "Sub partea din spate a mașinii, între roțile din spate.",
  }),
  part({
    id: "brate_punte",
    name: "Brațele punții spate",
    aliases: ["brațe spate", "brate spate", "braț central", "brate laterale", "flexiblocuri spate"],
    category: "suspensie",
    beginner: "Brațele care țin puntea din spate la locul ei: două pe laterale și unul la mijloc.",
    advanced:
      "Două brațe inferioare laterale și un braț superior central, legate de caroserie prin flexiblocuri. Brațul central preia forțele laterale (viraje, vânt lateral, drum înclinat).",
    location: "Sub mașină, înaintea punții din spate.",
  }),
  ...REAR.map(([k, where]) =>
    part({
      id: `arc_${k}`,
      name: `Arc ${where}`,
      aliases: ["arc", "arcuri spate", "arc elicoidal", "taler arc"],
      category: "suspensie",
      beginner: "Arcul care ține greutatea mașinii pe roata din spate. Amortizorul este în interiorul lui.",
      advanced:
        "Arc elicoidal cu diametru mare, sprijinit jos pe talerul de pe axă; amortizorul lucrează în interiorul lui.",
      location: `Deasupra punții, lângă roata ${where}.`,
    }),
  ),
  ...REAR.map(([k, where]) =>
    part({
      id: `amortizor_${k}`,
      name: `Amortizor ${where}`,
      aliases: ["amortizor", "amortizoare spate", "telescop"],
      category: "suspensie",
      beginner: "Oprește saltul roții din spate după o denivelare. Este în interiorul arcului.",
      advanced:
        "Amortizor hidraulic telescopic cu dublu efect și limitator de cursă interior, montat în interiorul arcului.",
      location: `În interiorul arcului ${where}.`,
    }),
  ),
  part({
    id: "bara_stab_spate",
    name: "Bară stabilizatoare spate",
    aliases: ["bară stabilizatoare spate", "antiruliu spate"],
    category: "suspensie",
    beginner: "Bară care leagă roțile din spate și reduce înclinarea mașinii în viraj.",
    advanced:
      "Bară de torsiune pe puntea din spate, cu articulații prin flexiblocuri. Traseul și prinderile sunt schematice.",
    location: "Sub mașină, de-a lungul punții din spate.",
  }),
  // ---------------------------------------------------------------- rear brakes
  ...REAR.map(([k, where]) =>
    part({
      id: `tambur_${k}`,
      name: `Tambur de frână ${where}`,
      aliases: ["tambur", "tamburi", "saboți", "saboti", "garnituri frână", "talpă frână"],
      category: "frane",
      beginner: "Frâna roții din spate: un „tambur” care se rotește cu roata, iar înăuntru saboții se apasă pe el.",
      advanced:
        "Tambur din fontă, cu doi saboți flotanți, arcuri de readucere, excentric de reglare a jocului sabot–tambur și levierul frânei de mână (fig. 9.6–9.7). Saboții nu sunt modelați.",
      location: `În interiorul roții ${where}.`,
    }),
  ),
  ...REAR.map(([k, where]) =>
    part({
      id: `cilindru_roata_${k}`,
      name: `Cilindru de roată ${where}`,
      aliases: ["cilindru receptor", "cilindru roată", "cilindru roata", "pompiță", "aerisire spate"],
      category: "frane",
      beginner: "Cilindrul mic care împinge saboții spre tambur când apeși frâna.",
      advanced:
        "Cilindru receptor cu două pistoane și orificiu de aerisire, prins pe talerul frânei, în partea de sus.",
      location: `Pe talerul frânei ${where}, sus, pe partea dinspre mașină.`,
    }),
  ),
  part({
    id: "limitator_presiune",
    name: "Limitator de presiune frână",
    aliases: ["limitator", "limitator presiune", "repartitor frână", "tijă limitator"],
    category: "frane",
    beginner: "Micșorează frânarea spatelui când mașina e goală, ca roțile din spate să nu se blocheze.",
    advanced:
      "Montat în spate pe circuitul roților din spate, lângă lonjeronul drept, înaintea punții (fig. 9.1); tija 15 îl acționează după cât de încărcată este puntea spate (fig. 9.8). Din cauza lui, aerisirea se face cu mașina pe roți.",
    location: "Sub caroserie, în spate, lângă lonjeronul drept, înaintea punții.",
  }),
  part({
    id: "frana_mana",
    name: "Frâna de mână",
    aliases: ["frână de mână", "frana de mana", "manetă frână", "cablu frână", "cabluri frână de mână", "egalizator"],
    category: "frane",
    beginner:
      "Maneta dintre scaunele din față și cablurile care frânează roțile din spate. Ține mașina pe loc parcată.",
    advanced:
      "Frână mecanică numai pe roțile din spate, independentă de circuitul hidraulic: maneta (14) trage cablul principal (12), care se împarte prin cablul secundar (13) la levierele din cele două tamburi (fig. 9.1, 9.6). Maneta stă pe podea de la modelul 1972 (p. 154). Traseul cablurilor este schematic.",
    location: "Maneta între scaunele din față; cablurile pe sub podea, până la roțile din spate.",
  }),
  part({
    id: "conducte_frana",
    name: "Conducte și furtunuri de frână",
    aliases: ["conducte frână", "conducta frana", "furtun frână", "furtunuri frână", "racord trei căi", "țeavă frână"],
    category: "frane",
    beginner: "Țevile subțiri și furtunurile prin care lichidul de frână ajunge de la pompă la roți.",
    advanced:
      "Conducte rigide (4) din oțel sau cupru, prinse pe planșeu cu agrafe, și racorduri flexibile (5) din cauciuc spre roți și spre punte. Conducta spre spate trece prin limitatorul de presiune (10) și se desparte la racordul cu trei căi (11) de pe axă (fig. 9.1). Traseele sunt schematice.",
    location: "De la pompa centrală, pe sub podea, până la cele patru roți.",
  }),
  part({
    id: "esapament",
    name: "Linia de evacuare (eșapament)",
    aliases: [
      "eșapament",
      "esapament",
      "evacuare",
      "țeavă eșapament",
      "tobă intermediară",
      "toba",
      "suporți eșapament",
    ],
    category: "alimentare",
    beginner: "Țeava care duce gazele arse de la motor spre spatele mașinii, pe sub podea.",
    advanced:
      "Schematic: țeava de la galerie, o tobă intermediară, țeava pe sub puntea spate și suporții elastici. Manualul nu are un capitol despre evacuare (apare doar la scoaterea motorului și a cutiei, pp. 223–225, 268); traseul și numărul tobelor nu sunt verificate.",
    location: "Pe sub podea, de la motor până la tobă finală.",
  }),
  // ---------------------------------------------------------------- steering
  part({
    id: "caseta_directie",
    name: "Casetă de direcție",
    aliases: ["casetă direcție", "caseta directie", "cremalieră", "cremaliera", "pinion", "burduf casetă"],
    category: "directie",
    beginner: "Transformă rotirea volanului în mișcarea stânga-dreapta care virează roțile.",
    advanced:
      "Angrenaj pinion–cremalieră într-un carter din aluminiu turnat sub presiune, fixat pe traversa din față. Un împingător cu arc reglează automat jocul; capetele cremalierei au burdufuri de cauciuc. Demultiplicare 20:1, 3,5 ture de volan între capete.",
    location: "Compartimentul motor, jos, pe traversa din față, în spatele motorului.",
  }),
  part({
    id: "bielete_directie",
    name: "Bielete de direcție",
    aliases: ["bielete", "bieletă", "bara direcție", "rotulă direcție", "cap de bară", "capete de bară"],
    category: "directie",
    beginner: "Cele două tije care împing și trag roțile din față când întorci volanul.",
    advanced:
      "Bielete din tablă ambutisată, legate de cremalieră prin bucșe de cauciuc și de portfuzetă printr-o rotulă etanșă, gresată inițial și nereparabilă (se înlocuiește).",
    location: "Între caseta de direcție și roțile din față.",
  }),
  part({
    id: "coloana_directie",
    name: "Coloana volanului",
    aliases: ["coloană volan", "coloana volan", "ax volan", "cuplaj cardanic", "flanșă elastică", "ax intermediar"],
    category: "directie",
    beginner: "Axul care duce rotirea volanului până la caseta de direcție.",
    advanced:
      "Axul volanului, cuplajul cardanic, axul intermediar și flanșa elastică până la pinionul casetei (fig. 8.1). La montaj, nitul flanșei elastice stă în dreptul reperului de pe casetă.",
    location: "De la volan, prin peretele despărțitor, până la caseta de direcție.",
  }),
];

// ------------------------------------------------------------------ workshop data

const FRONT_5000: Check = {
  what: "Controlul suspensiei față: flexiblocuri, silentblocuri, burdufurile rotulelor, bielete, axe planetare, așezarea arcurilor, scurgeri la amortizoare",
  interval: "la 5 000 km",
  ref: { p: 135 },
  status: "documentat",
};
const SHOCK_TEST: Check = {
  what: "Proba amortizorului: o apăsare puternică pe aripă; dacă mașina oscilează de mai multe ori, amortizorul e ineficace",
  ref: { p: 137 },
  status: "documentat",
};
const SHOCK_TORQUE: Check = {
  what: "Strângerea amortizorului față",
  value: "piulița de sus 1 kgf·m; contrapiulița de jos 6 kgf·m",
  ref: { p: 137 },
  status: "documentat",
};
const REAR_10000: Check = {
  what: "Strângerea la cuplu a articulațiilor punții spate",
  value: "cu 150 mm între partea de jos a axei și lonjeron",
  interval: "la 10 000 km; numai în atelier",
  ref: { p: 140, fig: "10.8" },
  status: "documentat",
};
const BLEED: Check = {
  what: "Aerisirea frânelor",
  value: "întâi roțile din spate, apoi cele din față; mașina pe roți; două persoane, vas de 350–500 ml",
  ref: { p: 129, fig: "9.11" },
  status: "documentat",
};
const STEER_15000: Check = {
  what: "Jocurile la rotulele bieletelor, la cuplajele axului volanului și la casetă",
  interval: "la 15 000 km",
  ref: { p: 120 },
  status: "documentat",
};

const t151 = (row: number, what: string, interval: string, tool?: string): Check => ({
  what,
  interval,
  ...(tool ? { tool } : {}),
  ref: { p: 172, fig: `tab. 15.1, rd. ${row}` },
  status: "documentat",
});
const ARM_NUTS = t151(
  28,
  "Strângerea la cuplu a piulițelor autoblocante de la brațele suspensiei",
  "la 15 000 km (prima la 2 000)",
  "cheie dinamometrică",
);
const TIE_NUTS = t151(
  29,
  "Strângerea piulițelor tiranților la semipunțile față",
  "la 15 000 km (prima la 500)",
  "cheie dinamometrică",
);
const FRONT_BOOTS = t151(30, "Jocurile și starea burdufurilor de protecție la roțile suspensiei față", "la 15 000 km");
const SHOCKS_5000 = t151(31, "Controlul amortizoarelor: scurgeri, zgomote, eficacitate", "la 5 000 km");
const PADS = t151(32, "Controlul plăcuțelor de frână", "la 5 000 km (primul la 10 000)", "șubler");
const GEOMETRY = t151(37, "Paralelismul, unghiul de fugă și cel de carosaj", "la 15 000 km", "trusă FACOM");
const HANDBRAKE = t151(34, "Controlul și, la nevoie, reglajul frânei de mână", "la 15 000 km");
const SHOES = t151(35, "Reglarea distanței saboți–tambur la frânele din spate", "la 15 000 km");
const REAR_BEARINGS = t151(36, "Strângerea rulmenților roților din spate", "la 45 000 km", "cheie dinamometrică");
const DISC_THICK = t151(42, "Măsurarea grosimii discurilor de frână", "la 10 000 km");

const below = (summary: string, ref: ManualRef = { p: 135 }) => ({
  summary,
  from: "jos" as const,
  ref,
  status: "didactic" as const,
});

const frontArm = (k: string, other: string): Workshop => ({
  access: below("De dedesubt, cu mașina pe rampă sau pe canal; roata scoasă dă acces la rotulă."),
  links: [
    { to: `fuzeta_${k}`, kind: "mecanic", text: "Prins de fuzetă printr-o rotulă." },
    { to: other, kind: "mecanic", text: "Împreună cu celălalt braț ține fuzeta (paralelogram deformabil)." },
  ],
  checks: [FRONT_5000, ARM_NUTS],
});

const W: Record<string, Workshop> = {};
for (const [k] of FRONT) {
  W[`brat_inf_${k}`] = {
    ...frontArm(k, `brat_sup_${k}`),
    links: [
      ...frontArm(k, `brat_sup_${k}`).links!,
      { to: "bara_stab_fata", kind: "mecanic", text: "Bara stabilizatoare se prinde de el printr-o bieletă." },
    ],
  };
  W[`brat_sup_${k}`] = {
    ...frontArm(k, `brat_inf_${k}`),
    links: [
      ...frontArm(k, `brat_inf_${k}`).links!,
      { to: `amortizor_${k}`, kind: "fixare", text: "Capătul de jos al amortizorului se prinde pe el." },
      {
        to: "compartiment_motor",
        kind: "fixare",
        text: "Tirantul se prinde de lonjeron, brațul de traversa din față.",
      },
    ],
    checks: [FRONT_5000, ARM_NUTS, TIE_NUTS],
  };
  W[`fuzeta_${k}`] = {
    access: below("Roata scoasă, de dedesubt; rulmenții și rotulele se schimbă numai în atelier."),
    links: [
      { to: `disc_frana_${k}`, kind: "mecanic", text: "Poartă butucul cu discul, pe doi rulmenți." },
      { to: `etrier_${k}`, kind: "fixare", text: "Etrierul de frână este montat pe ea." },
      { to: "bielete_directie", kind: "mecanic", text: "Bieleta de direcție o rotește la viraj." },
      { to: "axe_planetare", kind: "mecanic", text: "Axa planetară trece prin ea până la butuc." },
    ],
    checks: [FRONT_BOOTS, GEOMETRY],
  };
  W[`amortizor_${k}`] = {
    access: {
      summary: "Capătul de sus se vede în compartimentul motor, în turn; cel de jos, de dedesubt.",
      from: "sus",
      ref: { p: 134, fig: "10.4" },
      status: "didactic",
    },
    links: [
      { to: `arc_${k}`, kind: "mecanic", text: "Arcul este montat concentric, în jurul lui." },
      { to: `brat_sup_${k}`, kind: "fixare", text: "Jos se prinde de brațul superior." },
    ],
    checks: [SHOCKS_5000, SHOCK_TEST, SHOCK_TORQUE],
    note: "Un amortizor schimbat singur trebuie să fie de același tip și aceeași marcă; se admite înlocuirea unui singur amortizor pe o punte (p. 138).",
  };
  W[`arc_${k}`] = {
    access: {
      summary: "Se vede în turnul din compartimentul motor; demontarea, numai în atelier.",
      from: "sus",
      ref: { p: 138, fig: "10.5" },
      status: "didactic",
    },
    links: [
      { to: `amortizor_${k}`, kind: "mecanic", text: "În interiorul lui lucrează amortizorul." },
      { to: `brat_sup_${k}`, kind: "mecanic", text: "Sprijină caroseria pe brațul superior." },
    ],
    checks: [
      {
        what: "Așezarea corectă a arcului pe taler și sensul de montaj; tuburile de protecție la capete",
        ref: { p: 138, fig: "10.5" },
        status: "documentat",
      },
    ],
  };
  W[`disc_frana_${k}`] = {
    access: below("Roata scoasă; discul face corp comun cu butucul.", { p: 123 }),
    links: [
      { to: `etrier_${k}`, kind: "mecanic", text: "Etrierul îl strânge între plăcuțe." },
      { to: `fuzeta_${k}`, kind: "mecanic", text: "Se rotește pe fuzetă, pe doi rulmenți." },
    ],
    checks: [DISC_THICK],
  };
  W[`etrier_${k}`] = {
    access: below("Roata scoasă; șurubul de aerisire este pe etrier.", { p: 123, fig: "9.3" }),
    links: [
      { to: `disc_frana_${k}`, kind: "mecanic", text: "Strânge discul." },
      { to: "conducte_frana", kind: "fluid", text: "Primește lichid de la pompa centrală, prin conductă și furtun." },
    ],
    checks: [PADS, BLEED],
  };
}
for (const [k] of REAR) {
  W[`arc_${k}`] = {
    access: below("De dedesubt; intervențiile la puntea spate se fac numai în atelier.", { p: 140 }),
    links: [
      { to: `amortizor_${k}`, kind: "mecanic", text: "Amortizorul lucrează în interiorul lui." },
      { to: "punte_spate", kind: "mecanic", text: "Stă pe talerul de pe axă." },
    ],
    checks: [{ what: "Așezarea corectă a arcurilor pe talere", ref: { p: 140 }, status: "documentat" }],
  };
  W[`amortizor_${k}`] = {
    access: below("De dedesubt; capătul de sus este în caroserie.", { p: 140 }),
    links: [
      { to: `arc_${k}`, kind: "mecanic", text: "Este montat în interiorul arcului." },
      { to: "punte_spate", kind: "fixare", text: "Jos se prinde de axă." },
    ],
    checks: [SHOCKS_5000, SHOCK_TEST],
  };
  W[`tambur_${k}`] = {
    access: below("Roata scoasă, apoi tamburul; saboții sunt înăuntru.", { p: 124, fig: "9.6" }),
    links: [
      { to: `cilindru_roata_${k}`, kind: "mecanic", text: "Cilindrul de roată apasă saboții pe tambur." },
      { to: "punte_spate", kind: "mecanic", text: "Se rotește pe fuzeta sudată la capătul axei." },
      { to: "frana_mana", kind: "mecanic", text: "Cablul frânei de mână acționează levierul din tambur." },
    ],
    checks: [SHOES, REAR_BEARINGS],
  };
  W[`cilindru_roata_${k}`] = {
    access: below("De dedesubt, pe talerul frânei; orificiul de aerisire este pe partea dinspre mașină.", {
      p: 124,
      fig: "9.6",
    }),
    links: [
      { to: `tambur_${k}`, kind: "mecanic", text: "Împinge saboții spre tambur." },
      {
        to: "conducte_frana",
        kind: "fluid",
        text: "Primește lichid prin limitatorul de presiune și racordul cu trei căi.",
      },
    ],
    checks: [BLEED],
  };
}

const ALL_WHEELS: Link[] = ["fs", "fd"].map((k) => ({
  to: `fuzeta_${k}`,
  kind: "mecanic" as const,
  text: `Rotește fuzeta ${k === "fs" ? "stângă" : "dreaptă"}.`,
}));

export const CHASSIS_WORKSHOP: Record<string, Workshop> = {
  ...W,
  bara_stab_fata: {
    access: below("De dedesubt, în fața punții; tampoanele și bieletele se verifică la 5 000 km.", {
      p: 134,
      fig: "10.2",
    }),
    links: [
      { to: "brat_inf_fs", kind: "mecanic", text: "Capătul stâng, prin bieletă." },
      { to: "brat_inf_fd", kind: "mecanic", text: "Capătul drept, prin bieletă." },
    ],
    checks: [FRONT_5000],
  },
  axe_planetare: {
    access: below("De dedesubt; burdufurile se văd între cutie și roți."),
    links: [
      { to: "cutie_viteze", kind: "mecanic", text: "Pornesc din cutia de viteze (diferențial)." },
      { to: "fuzeta_fs", kind: "mecanic", text: "Ajung la butucul roții stângi." },
      { to: "fuzeta_fd", kind: "mecanic", text: "Și la butucul roții drepte." },
    ],
    checks: [FRONT_5000],
  },
  punte_spate: {
    access: below("De dedesubt; intervențiile numai în atelier.", { p: 140 }),
    links: [
      { to: "brate_punte", kind: "fixare", text: "Ținută de caroserie prin trei brațe." },
      { to: "arc_ss", kind: "mecanic", text: "Poartă arcurile pe talere." },
      { to: "limitator_presiune", kind: "mecanic", text: "Tija limitatorului de presiune pornește de la ea." },
    ],
    checks: [REAR_10000],
  },
  brate_punte: {
    access: below("De dedesubt; flexiblocurile se strâng cu mașina la înălțimea de lucru.", { p: 140, fig: "10.8" }),
    links: [{ to: "punte_spate", kind: "fixare", text: "Leagă axa de caroserie." }],
    checks: [
      REAR_10000,
      { what: "Starea flexiblocurilor de la brațe și bare stabilizatoare", ref: { p: 140 }, status: "documentat" },
    ],
  },
  bara_stab_spate: {
    access: below("De dedesubt.", { p: 140 }),
    links: [{ to: "punte_spate", kind: "mecanic", text: "Lucrează împreună cu axa." }],
    checks: [{ what: "Starea flexiblocurilor barei stabilizatoare", ref: { p: 140 }, status: "documentat" }],
  },
  frana_mana: {
    access: below("Maneta din habitaclu; reglajul și cablurile, de dedesubt, în atelier.", { p: 121, fig: "9.1" }),
    links: [
      { to: "tambur_ss", kind: "mecanic", text: "Cablul secundar trage levierul din tamburul stâng." },
      { to: "tambur_sd", kind: "mecanic", text: "Și pe cel din tamburul drept." },
    ],
    checks: [HANDBRAKE],
  },
  conducte_frana: {
    access: below("De dedesubt; conductele sunt prinse cu agrafe pe planșeu.", { p: 123 }),
    links: [
      { to: "pompa_frana", kind: "fluid", text: "Pornesc de la pompa centrală." },
      { to: "etrier_fs", kind: "fluid", text: "Furtun spre etrierul stâng." },
      { to: "etrier_fd", kind: "fluid", text: "Furtun spre etrierul drept." },
      { to: "limitator_presiune", kind: "fluid", text: "Conducta spre spate trece prin limitator." },
      { to: "cilindru_roata_ss", kind: "fluid", text: "Ajung la cilindrii roților din spate." },
    ],
    checks: [BLEED],
  },
  esapament: {
    access: below("De dedesubt, cu mașina pe rampă sau pe canal.", { p: 224 }),
    links: [
      { to: "galerie", kind: "fluid", text: "Primește gazele din galeria de evacuare." },
      { to: "toba_finala", kind: "fluid", text: "Le duce la toba finală." },
    ],
    checks: [
      t151(
        25,
        "Strângerea piulițelor de la galeriile de admisie și evacuare",
        "interval neclar în scanare",
        "cheie dinamometrică",
      ),
    ],
  },
  toba_finala: {
    access: below("De dedesubt, în spate; ieșirea se vede sub bara spate.", { p: 224 }),
    links: [{ to: "esapament", kind: "fluid", text: "Primește gazele prin linia de evacuare." }],
  },
  limitator_presiune: {
    access: below("De dedesubt, în spate.", { p: 125, fig: "9.8" }),
    links: [
      { to: "conducte_frana", kind: "fluid", text: "Pe conducta spre roțile din spate, după pompa centrală." },
      { to: "cilindru_roata_ss", kind: "fluid", text: "Trimite lichid la cilindrii roților din spate." },
      { to: "punte_spate", kind: "mecanic", text: "Tija lui urmărește încărcarea punții spate." },
    ],
    checks: [BLEED],
  },
  caseta_directie: {
    access: {
      summary: "Din compartimentul motor, jos, pe traversa din față; se vede mai bine cu motorul transparent.",
      from: "sus",
      ref: { p: 120 },
      status: "didactic",
    },
    links: [
      { to: "bielete_directie", kind: "mecanic", text: "Cremaliera împinge și trage bieletele." },
      { to: "coloana_directie", kind: "mecanic", text: "Pinionul este rotit de coloana volanului." },
      { to: "compartiment_motor", kind: "fixare", text: "Fixată pe traversa din față." },
    ],
    checks: [
      {
        what: "Verificarea și completarea uleiului din caseta de direcție; starea burdufurilor; fixarea casetei pe traversă",
        ref: { p: 120 },
        status: "documentat",
      },
      STEER_15000,
      {
        what: "Poziția volanului la montaj",
        value: "nitul flanșei elastice în dreptul reperului A; cota C = 65 mm",
        ref: { p: 120, fig: "8.3" },
        status: "documentat",
      },
    ],
  },
  bielete_directie: {
    access: below("De dedesubt; rotulele se înlocuiesc, nu se repară.", { p: 118 }),
    links: [{ to: "caseta_directie", kind: "mecanic", text: "Pornesc de la cremalieră." }, ...ALL_WHEELS],
    checks: [STEER_15000, GEOMETRY],
  },
  coloana_directie: {
    access: {
      summary: "Partea de sus se vede din habitaclu, sub volan; partea de jos, din compartimentul motor.",
      from: "sus",
      ref: { p: 118, fig: "8.1" },
      status: "didactic",
    },
    links: [
      { to: "volan", kind: "mecanic", text: "Volanul este montat pe capătul de sus." },
      { to: "caseta_directie", kind: "mecanic", text: "Prin flanșa elastică rotește pinionul casetei." },
    ],
    checks: [STEER_15000],
  },
};
