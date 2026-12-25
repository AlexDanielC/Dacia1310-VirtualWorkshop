<p align="center"><img src="public/icon.svg" width="88" alt="" /></p>

<h1 align="center">Dacia 1310 — Virtual Workshop</h1>

<p align="center">
  <b>Atelier virtual 3D, educațional, pentru Dacia 1310 berlină (1984–1991)</b><br />
  Găsești o piesă, vezi unde este, cum ajungi la ea și ce spune manualul de reparații despre ea.
</p>

<p align="center">
  <a href="https://github.com/AlexDanielC/Dacia1310-VirtualWorkshop/releases/latest"><img src="https://img.shields.io/github/v/release/AlexDanielC/Dacia1310-VirtualWorkshop?label=versiune&color=1d3f5e" alt="Ultima versiune" /></a>
  <a href="https://github.com/AlexDanielC/Dacia1310-VirtualWorkshop/actions/workflows/ci.yml"><img src="https://github.com/AlexDanielC/Dacia1310-VirtualWorkshop/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-1d3f5e" alt="Windows 10 | 11" />
  <img src="https://img.shields.io/badge/offline-100%25-2f8a5b" alt="Funcționează offline" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/cod-MIT-555" alt="Licență MIT" /></a>
</p>

<p align="center">
  <a href="https://github.com/AlexDanielC/Dacia1310-VirtualWorkshop/releases/latest"><b>Descarcă</b></a> ·
  <a href="https://alexdanielc.github.io/Dacia1310-VirtualWorkshop/"><b>Demo web</b></a> ·
  <a href="CHANGELOG.md">Noutăți</a> ·
  <a href="#english">English</a>
</p>

<p align="center"><img src="docs/captures/v0.3.0/01_Perspectiva.png" width="900" alt="Dacia 1310 în studio" /></p>

> [!NOTE]
> Proiect educațional personal și necomercial, fără legătură cu Automobile Dacia sau Renault Group.
> Datele tehnice apar numai cu sursă citată, iar fiecare piesă își afișează statutul de precizie.

## Cuprins

- [Despre proiect](#despre-proiect)
- [Funcții](#funcții)
- [Capturi](#capturi)
- [Surse și precizie](#surse-și-precizie)
- [Instalare și utilizare](#instalare-și-utilizare)
- [Dezvoltare](#dezvoltare)
- [Ce urmează](#ce-urmează)
- [Licențe](#licențe)

## Despre proiect

Dacia 1310 — Virtual Workshop este o aplicație desktop care reconstituie în 3D o Dacia 1310 berlină
și o folosește ca atelier de lucru. Nu e doar o machetă de privit. Cauți o piesă după numele ei
popular și aplicația îți arată unde este pe mașină și din ce parte ajungi la ea. Mai vezi cu ce
piese se leagă, ce trebuie verificat și la ce interval, cu pagina din manualul de reparații.

Forma caroseriei nu este desenată „din ochi”. Proporțiile pornesc de la cotele din fișa de
omologare FIA A-5151: lungime 4 348 mm, lățime 1 636 mm, ampatament 2 441 mm. Restul formei este
măsurat din fotografii, prin calibrarea camerei pe roți și faruri. Modelul este generat integral
din scripturi Blender, deci orice corectură se poate reface și verifica.

## Funcții

### Atelier
- **Căutare în română**, cu denumiri populare și fără diacritice. Piesele de sub capotă și de sub
  mașină apar automat în raze X, văzute din partea de unde se lucrează.
- **Fișa piesei** pe două niveluri, Începător și Avansat. Fișa are secțiunile **Acces**,
  **Legături** și **Verificări**, cu trimitere la pagina din manual.
- **Puncte de întreținere** (tasta M): doar piesele cu intervale de întreținere din manual, cu
  intervalul alături.
- **Diagnoză după simptom**: 69 de simptome din tabelele de defecte ale manualului. Pentru fiecare
  vezi cauzele în ordinea din manual, cu remedierea și cu cine o poate face (posesorul sau
  atelierul). Piesele implicate sunt conturate pe mașină.

### Modelul
- **Caroseria**: panouri separate, rosturi, geamuri cu garnituri, faruri, stopuri, bare și jante.
  Portierele, capota, portbagajul și geamurile se pot deschide.
- **Habitaclul**: bord, volan, scaune și panouri de portieră.
- **Compartimentul motor**: motor, răcire, alimentare, aprindere, transmisie și pompa de frână.
- **Sub mașină**: suspensia față și spate, discuri, etriere și tamburi, direcția, frâna de mână,
  conductele de frână și linia de evacuare.

În total, catalogul are 116 componente.

### Vizualizare
- Randare fizică (PBR): vopsea cu lac, crom, sticlă, cauciuc. Trei medii: Studio, Atelier și
  Spațiu tehnic.
- Mod **Realist** și mod **Tehnic**, cu culori pe grupe, contururi și cote documentate.
- Interacțiune direct în scenă: conturul piesei sub cursor, acțiunile deasupra selecției și
  deschidere prin dublu clic.
- X-Ray cu transparență reglabilă. Poți ascunde, izola și anula acțiuni (Ctrl+Z). Ai 8 vederi
  prestabilite și deplasare WASD.
- Modul **Comparație** suprapune modelul peste o fotografie de referință, din același unghi al
  camerei.
- Captură 1920×1080 direct din aplicație (F8).

## Capturi

<table>
  <tr>
    <td><img src="docs/captures/v0.3.0/17_Diagnoza_Supraincalzire.png" alt="Diagnoză: motorul se supraîncălzește" /></td>
    <td><img src="docs/captures/v0.3.0/16_Dedesubt_Suspensie.png" alt="Brațul inferior al suspensiei, văzut de dedesubt" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Diagnoză: motorul se supraîncălzește</sub></td>
    <td align="center"><sub>Sub mașină: brațul suspensiei față, cu fișa de atelier</sub></td>
  </tr>
  <tr>
    <td><img src="docs/captures/v0.3.0/12_Motor_FiltruUlei.png" alt="Filtrul de ulei în compartimentul motor" /></td>
    <td><img src="docs/captures/v0.3.0/14_Puncte_Intretinere.png" alt="Puncte de întreținere" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Căutare: filtrul de ulei, în raze X</sub></td>
    <td align="center"><sub>Puncte de întreținere</sub></td>
  </tr>
  <tr>
    <td><img src="docs/captures/v0.3.0/11_Comparatie.png" alt="Comparație cu fotografia de referință" /></td>
    <td><img src="docs/captures/v0.3.0/07_Tehnic.png" alt="Modul tehnic" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Comparație cu o fotografie calibrată</sub></td>
    <td align="center"><sub>Modul tehnic</sub></td>
  </tr>
</table>

Capturile standard ale fiecărei versiuni sunt păstrate în [docs/captures/](docs/captures/).

## Surse și precizie

| Sursă | Folosită pentru |
|---|---|
| Fișa de omologare FIA A-5151 | cotele principale ale caroseriei |
| Manualul „Autoturismul Dacia 1300”, Editura Tehnică, 1975 | acces, verificări, intervale, tabelele de defecte |
| Fotografii Wikimedia Commons, cu licență liberă | forma caroseriei și detaliile exterioare |

Lista completă a fotografiilor și a licențelor lor este în
[reference/commons/SOURCES.md](reference/commons/SOURCES.md).

Fiecare componentă are unul dintre următoarele statute de precizie:

| Statut | Înseamnă |
|---|---|
| **Documentat** | confirmat de un document tehnic citat |
| **Reconstituit** | estimat din fotografii calibrate și date de referință |
| **Didactic** | simplificat intenționat, pentru explicație |
| **Neverificat** | necesită documentare suplimentară |

Aplicația nu inventează cupluri de strângere, toleranțe, dimensiuni de scule, scheme electrice
sau trasee de cabluri. Ce nu este documentat este marcat ca atare.

## Instalare și utilizare

**Windows 10/11 x64.** Descarcă `Dacia1310.exe` din
[Releases](https://github.com/AlexDanielC/Dacia1310-VirtualWorkshop/releases/latest) și pornește-l
direct. Aplicația nu cere instalare și nu folosește internetul. Capturile se salvează lângă exe,
în folderul `Capturi/`.

**În browser:** [alexdanielc.github.io/Dacia1310-VirtualWorkshop](https://alexdanielc.github.io/Dacia1310-VirtualWorkshop/)

| Comandă | Acțiune |
|---|---|
| Glisare stânga · rotiță · buton central | rotire · zoom · panoramare |
| Click · dublu click | selectare · deschide / închide (altfel centrare) |
| W A S D · Q / Z | deplasare · sus / jos |
| F · E · O · H · X · L | centrare · acționare · deschide tot · ascunde · X-Ray · lumini |
| M · butonul Diagnoză | puncte de întreținere · diagnoză după simptom |
| 1–8 · R · Spațiu | vederi · vedere implicită · rotire automată |
| / · Ctrl+Z · F8 · F11 · F1 · Esc | căutare · anulare · captură · ecran complet · ajutor · înapoi |

## Dezvoltare

**Cerințe:** Node.js 22+, Rust (pentru exe) și Blender 5.3 (doar pentru regenerarea modelului).

```bash
npm install
npm run dev          # aplicația în browser, http://localhost:5173
npm run model        # regenerează public/models/dacia1310.glb din scripturile Blender
npm run desktop      # construiește portable/Dacia1310.exe
npm test             # teste unitare (Vitest)
npm run test:e2e     # teste end-to-end (Playwright)
npm run lint         # ESLint
npm run typecheck    # TypeScript
npm run captures     # capturile standard ale versiunii, în docs/captures/
```

| Folder | Conținut |
|---|---|
| `app/` | aplicația: TypeScript și Three.js (`core/` scena, `data/` catalog, atelier și diagnoză, `ui/` interfața) |
| `blender/` | scripturile Python care generează modelul 3D |
| `src-tauri/` | învelișul desktop (Tauri 2) |
| `tests/` | teste unitare și end-to-end |
| `tools/` | scripturi pentru model, calibrarea camerei și exe |
| `docs/` | arhitectură, metoda de fidelitate, cerințe și capturi |

Mai multe detalii sunt în [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) și
[docs/FIDELITY.md](docs/FIDELITY.md). Ghidul de contribuție este în
[CONTRIBUTING.md](CONTRIBUTING.md).

## Ce urmează

- **v0.4:** circuitele electrice, numai pe baza schemelor documentate.
- Mai departe: grafică de detaliu pentru piesele modelate acum didactic și finalizarea mediului
  de atelier.

Planul complet este în [docs/PLAN.md](docs/PLAN.md), iar istoricul versiunilor în
[CHANGELOG.md](CHANGELOG.md).

## Licențe

| Ce | Licență |
|---|---|
| Codul sursă | [MIT](LICENSE) |
| Modelul 3D și resursele proprii | [CC BY-NC-SA 4.0](ASSETS-LICENSE.md) |
| Fotografiile de referință | licențele autorilor ([lista](reference/commons/SOURCES.md)) |
| Mediile HDRI | CC0, [Poly Haven](https://polyhaven.com) |

---

## English

**Dacia 1310 — Virtual Workshop** is an educational 3D workshop for the Romanian Dacia 1310 saloon
(1984–1991). Search for a part and the app shows where it is and how to reach it. You also see
which parts it connects to and what the repair manual says to check, with the page. The app runs
offline as a portable Windows executable (Tauri 2). A [web demo](https://alexdanielc.github.io/Dacia1310-VirtualWorkshop/)
is also available. The interface is in Romanian.

> [!NOTE]
> A personal, non-commercial educational project, not affiliated with Automobile Dacia or Renault Group.

**Features**
- Romanian search with popular part names. Hidden parts are shown in X-ray, from the side the job
  is done from.
- Workshop cards (access, linked parts, checks) citing the 1975 *Dacia 1300* repair manual by page.
  A maintenance view lists the parts with service intervals.
- **Diagnosis by symptom:** 69 symptoms from the manual's fault tables. Each shows its causes,
  remedies and whether the owner or a workshop can do the job, with the parts outlined on the car.
- 116 components: body, interior, engine bay and the underside (suspension, brakes, steering,
  handbrake, brake lines, exhaust).
- PBR rendering; studio, workshop and technical environments; realistic and technical modes.
  Also X-ray, hide, isolate and undo, plus a **Compare** mode that overlays the model on a
  calibrated reference photo.

**Accuracy.** The body proportions come from FIA homologation form A-5151. The rest of the shape
is measured from camera-calibrated Wikimedia Commons photographs. Every component states its
accuracy: *documented*, *reconstructed*, *didactic* or *unverified*. Torque values, tolerances,
tool sizes and wiring are never invented.

**Build.** Run `npm install`, then `npm run dev` (browser) or `npm run desktop` (portable exe).
See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

**Licences.** Code: MIT. 3D model and own assets: CC BY-NC-SA 4.0. Reference photos keep their
authors' licences. HDRIs: CC0 (Poly Haven).
