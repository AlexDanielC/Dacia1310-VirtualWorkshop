<p align="center"><img src="public/icon.svg" width="88" alt="" /></p>

<h1 align="center">Dacia 1310 — Virtual Workshop</h1>

<p align="center">
  <b>Atelier virtual 3D, fotorealist și educațional, pentru Dacia 1310 (1984–1991)</b><br />
  <a href="#english">English below</a>
</p>

<p align="center">
  <a href="https://github.com/AlexDanielC/Dacia1310-VirtualWorkshop/actions/workflows/ci.yml"><img src="https://github.com/AlexDanielC/Dacia1310-VirtualWorkshop/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <img src="https://img.shields.io/badge/versiune-0.1.0-1d3f5e" alt="versiune 0.1.0" />
  <img src="https://img.shields.io/badge/Windows-10%20%7C%2011-1d3f5e" alt="Windows 10 | 11" />
  <img src="https://img.shields.io/badge/offline-100%25-2f8a5b" alt="offline" />
</p>

<p align="center"><img src="docs/captures/v0.1.0/01_Perspectiva.png" width="900" alt="Dacia 1310 în studio" /></p>

> **Proiect neoficial.** Proiect educațional personal, necomercial, fără legătură cu Automobile Dacia sau Renault Group.
> Datele tehnice apar numai cu sursă citată, iar fiecare piesă își afișează statutul de precizie.

## Ce este

O aplicație desktop care reconstituie Dacia 1310 berlină în 3D, cât mai fidel. Se poate explora liber, se pot deschide portierele și capota, iar fiecare componentă are o fișă explicată pe înțelesul unui începător sau, la cerere, în termeni tehnici.

Forma caroseriei nu este desenată „din ochi”. Proporțiile pornesc de la cotele fișei de omologare FIA A-5151 (lungime 4 348 mm, lățime 1 636 mm, ampatament 2 441 mm). Restul formei este măsurat din fotografii, prin calibrarea camerei pe roți și faruri. Modul **Comparație** suprapune modelul peste fotografia de referință, din exact același unghi.

## Funcții

- Model 3D al caroseriei cu panouri separate, rosturi reale, geamuri cu garnituri, faruri, stopuri, bare, jante și numere fictive
- Randare fizică (PBR): vopsea cu lac, crom, sticlă, cauciuc, iluminare HDRI
- Trei medii: **Studio** (implicit), **Garaj**, **Spațiu tehnic** cu grilă și axe
- Moduri **Realist** și **Tehnic**: culori pe grupe, contururi, cote documentate
- Cameră: rotire 360°, zoom, panoramare, WASD, centrare automată, rotire automată, 8 vederi prestabilite
- Deschiderea portierelor, capotei și portbagajului, individual sau toate odată
- X-Ray cu transparență reglabilă, ascundere, izolare, anulare (Ctrl+Z)
- Căutare în română, cu denumiri populare și fără diacritice
- Fișe de componente pe două niveluri (Începător / Avansat), cu statut de precizie
- Vedere **Foto** și **Comparație** cu fotografii Wikimedia Commons calibrate
- Captură 1920×1080 din aplicație (F8)
- Fișe de atelier cu acces, legături și verificări, cu pagina din manualul de reparații (v0.2)
- Compartimentul motor și **Puncte de întreținere** (M), cu intervalele din manual (v0.2)
- Sub mașină: suspensii, frâne, direcție, frâna de mână, conducte de frână și evacuare, didactic (v0.3)
- **Diagnoză** după simptom: cauzele din tabelele de defecte ale manualului și piesele implicate, arătate în scenă (v0.3)

Planul complet, de la caroserie la motor, electrică și diagnostic, este în [docs/PLAN.md](docs/PLAN.md).

## Statut de precizie

| Statut | Înseamnă |
|---|---|
| **Documentat** | confirmat de un document tehnic citat |
| **Reconstituit** | estimat din fotografii calibrate și date de referință |
| **Didactic** | simplificat intenționat, pentru explicație |
| **Neverificat** | necesită documentare suplimentară |

Aplicația nu inventează cupluri de strângere, toleranțe, dimensiuni de scule, scheme electrice sau trasee de cabluri.

## Utilizare

**Aplicația desktop (Windows 10/11 x64):** se descarcă `Dacia1310.exe` din [Releases](https://github.com/AlexDanielC/Dacia1310-VirtualWorkshop/releases) și se pornește direct. Nu are instalare și nu folosește internetul. Capturile se salvează lângă exe, în `Capturi/`.

**Demo web:** [alexdanielc.github.io/Dacia1310-VirtualWorkshop](https://alexdanielc.github.io/Dacia1310-VirtualWorkshop/)

| Comandă | Acțiune |
|---|---|
| Glisare stânga / rotiță / buton central | rotire / zoom / panoramare |
| Click / dublu click | selectare / centrare pe piesă |
| W A S D, Q / Z | deplasare, sus / jos |
| F · E · O · H · X · L | centrare · acționare · deschide tot · ascunde · X-Ray · lumini |
| 1–8 · R · Spațiu | vederi · vedere implicită · rotire automată |
| / · Ctrl+Z · F8 · F11 · F1 · Esc | căutare · anulare · captură · ecran complet · ajutor · înapoi |

## Dezvoltare

Cerințe: Node.js 22+, Rust (pentru exe), Blender 5.3 (doar pentru regenerarea modelului).

```bash
npm install
npm run dev          # aplicația în browser, http://localhost:5173
npm run model        # regenerează public/models/dacia1310.glb din scripturile Blender
npm run desktop      # construiește portable/Dacia1310.exe
npm test             # teste unitare
npm run test:e2e     # teste end-to-end (Playwright)
npm run captures     # capturile standard ale versiunii, în docs/captures/
```

Arhitectura este descrisă în [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), iar metoda de fidelitate în [docs/FIDELITY.md](docs/FIDELITY.md). Cerințele proiectului sunt în [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md).

## Licențe

Codul este sub licența [MIT](LICENSE). Modelul 3D și resursele proprii sunt sub [CC BY-NC-SA 4.0](ASSETS-LICENSE.md). Fotografiile de referință își păstrează licențele autorilor ([lista](reference/commons/SOURCES.md)), iar mediile HDRI sunt CC0, de la Poly Haven.

---

## English

**Dacia 1310 — Virtual Workshop** is a photorealistic, interactive, educational 3D application about the Romanian Dacia 1310 saloon (1984–1991 generation). It runs offline as a portable Windows executable (Tauri 2), and a web demo is also available.

**Unofficial project.** This is a personal, non-commercial educational project, not affiliated with Automobile Dacia or Renault Group.

- The body is generated procedurally in Blender from Python scripts. Its proportions come from the FIA homologation form A-5151, and the rest of the shape is measured from camera-calibrated Wikimedia Commons photographs. **Compare** mode overlays the model on a reference photo from the solved camera.
- Three.js PBR rendering with HDRI lighting; studio, modelled workshop and technical-grid environments; realistic and technical display modes.
- Openable doors, hood and trunk; X-ray; hide, isolate and undo; Romanian search with popular part names.
- Workshop cards (access, linked parts, checks) citing the repair manual's pages; engine bay, under-car parts and maintenance points.
- **Diagnosis** by symptom: causes from the manual's fault tables, with the parts involved shown in the scene.
- Every component card states its accuracy: *documented*, *reconstructed*, *didactic* or *unverified*. Torque values, tolerances or wiring are never invented.

Build: `npm install`, then `npm run dev` (browser) or `npm run desktop` (portable exe). See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

Code: MIT. 3D assets: CC BY-NC-SA 4.0. Reference photos keep their authors' licences.
