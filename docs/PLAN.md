# Plan de dezvoltare

Direcția proiectului: un **atelier funcțional**. Cauți o piesă și afli unde este, cum ajungi la
ea, cu ce se leagă și ce trebuie verificat, după manualul de reparații. Funcția are prioritate
față de aspect. Piesele noi se modelează întâi didactic, iar grafica de detaliu vine după ce
funcțiile sunt complete.

Fiecare versiune este testată și aprobată înainte de publicare. La fiecare versiune se fac
capturile standard în `docs/captures/v<versiune>/`. Ce conține fiecare versiune lansată este
descris în detaliu în [CHANGELOG.md](../CHANGELOG.md).

## Versiuni lansate

| Versiune | Conținut | Lansată |
|---|---|---|
| **v0.1** | Caroseria: proporții din fișa FIA A-5151, formă reconstituită din fotografii calibrate, panouri, rosturi, geamuri, detalii exterioare. Cameră, interfață, căutare, fișe, moduri Realist și Tehnic, trei medii, deschideri, X-Ray, comparație foto, exe portabil | 2026-12-25 |
| **v0.2** | Compartimentul motor și întreținerea: fișe de atelier (Acces, Legături, Verificări) cu pagina din manual, 34 de piese sub capotă, căutare cu raze X din partea de unde se lucrează, Puncte de întreținere. Panouri de portieră, geamuri coborâtoare, atelier modelat | 2026-12-26 |
| **v0.3** | Sub mașină și diagnoză: suspensii, frâne, direcție, frâna de mână, conducte de frână și evacuare (didactic). Butonul Diagnoză cu 69 de simptome din tabelele de defecte ale manualului. Interacțiune direct în scenă | 2026-12-26 |

## Următoarea versiune

| Versiune | Obiectiv |
|---|---|
| **v0.4** | **Circuitele electrice**, numai pe baza schemelor documentate. Traseele și culorile firelor nu se reconstituie din imaginație: ce nu are sursă rămâne marcat ca neverificat. |

## După v0.4

Ordinea etapelor de mai jos se stabilește împreună, înaintea fiecărei versiuni.

- **Grafica de detaliu** pentru piesele modelate acum didactic, după fotografii cu piese de
  schimb.
- **Finisarea mediului de atelier**: fundalul este acum doar provizoriu.
- **Structura caroseriei**: podea, praguri, lonjeroane, traverse, montanți, ranforsări.
  Include secționarea modelului.
- **Motorul la interior**: vedere explodată și explicarea funcționării (pistoane, biele, arbore
  cotit, distribuție).
- **Simulări explicative** pentru transmisie, suspensie, direcție și frânare.
- **Schema electrică 2D** sincronizată cu modelul și un **multimetru virtual**, pe baza
  circuitelor din v0.4.
- **Demontare asistată**: pașii din manual, cu banc de lucru și scule, numai unde sunt
  documentate.
- **Catalog și academie**: piese de schimb și lecții pe sisteme.
- **v1.0**: integrarea modulelor, verificare completă și optimizare.

## Principii

- Nu se inventează date tehnice: cupluri, toleranțe, dimensiuni de scule, trasee de cabluri,
  culori de fire. Fiecare informație are statut de precizie și, unde există, sursă.
- Sursa principală pentru atelier este manualul „Autoturismul Dacia 1300”, Editura Tehnică,
  1975, citat cu pagina. Ce poate diferi pe 1310 este marcat „neverificat”.
- Fiecare funcție din interfață este reală: nu există butoane decorative.
- Modelul se generează din scripturi, deci orice corectură de formă se poate reface și verifica.
- Direcția se prezintă și se aprobă înaintea fiecărei etape importante.
