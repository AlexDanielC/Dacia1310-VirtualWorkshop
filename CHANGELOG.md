# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/). Versioning: [SemVer](https://semver.org/).

## [Unreleased]

## [0.3.0] — 2026-12-26

### Adăugat
- Interacțiune direct în scenă: cu mouse-ul peste o piesă, aceasta se conturează și apare
  numele ei lângă cursor; la clic, deasupra piesei apar acțiunile ei (Deschide / Închide,
  Coboară / Ridică geamul, Centrează, Izolează, Ascunde). Dublu clic pe o ușă, capotă,
  portbagaj sau geam o deschide sau o închide.
- Sub mașină (didactic, poziții scalate din fig. 10.1 și 10.7 ale manualului): suspensia față
  cu brațe, tiranți, arcuri, amortizoare, fuzete și bară stabilizatoare; discuri și etriere;
  axe planetare; puntea spate rigidă cu brațe, arcuri, amortizoare, bară stabilizatoare,
  tamburi, cilindri de roată și limitator de presiune; caseta de direcție, bieletele și coloana
  volanului. Fiecare piesă are card cu acces, legături și verificări din manual (pp. 118–140).
  Căutarea le arată de dedesubt, în raze X, fără să deschidă capota.
- Frâna de mână (manetă pe podea, cablu principal și secundar), conductele și furtunurile de
  frână după schema fig. 9.1, linia de evacuare schematică cu tobă intermediară și tobă finală.
  Intervalele din Tab. 15.1, rd. 28–42 (frâna de mână, saboți, plăcuțe, discuri, amortizoare,
  brațe, geometrie) apar în carduri și în Punctele de întreținere.
- Datele pentru diagnoză: 69 de simptome din Tabelele 17.1–17.7 ale manualului, cu cauze,
  remedieri, cine le poate face (posesor sau atelier) și pagina.
- Butonul „Diagnoză”: alegi sau cauți simptomul („fierbe”, „nu pornește”), vezi cauzele în
  ordinea din manual și piesele implicate, conturate în raze X, cu camera îndreptată spre ele.
  Mouse-ul pe o cauză arată doar piesele ei; un clic pe numele piesei îi deschide cardul.
- „Izolează” apăsat a doua oară devine „Arată tot” și readuce toate piesele. După „Ascunde”,
  butonul „Arată tot” din panoul lateral pulsează discret ca să se vadă unde este.

## [0.2.0] — 2026-12-26

### Adăugat
- Panouri interioare la cele patru portiere: capac negru, inserție din stofă bej-maro, mâner
  interior în carcasă, mâner-cotieră, manivelă pe rozetă (față reconstituit, spate didactic).
- Geamuri coborâtoare: geamul coboară pe un arc și ajunge vertical în ușă, manivela se rotește.
  Fața coboară complet, spatele până la jumătate (manual, p. 164). Comandă din card sau cu E.
- Spoiler negru sub bara față, cu găuri rotunde și fante; panoul farurilor se întoarce teșit pe colț.
- Cardul piesei are secțiunile **Acces**, **Legături** și **Verificări**, fiecare cu pagina din
  manualul de reparații (Dacia 1300, 1975) și cu statusul de acuratețe. Piesele legate sunt
  conturate cu albastru și rămân opace în modul raze X; un clic pe legătură deschide piesa.
  Date completate pentru caroserie, deschideri, geamuri, iluminare, roți și bord.
- **Compartimentul motor**: 34 de piese noi în grupele Motor și ungere, Răcire, Alimentare,
  Aprindere și instalație electrică, Ambreiaj și cutie de viteze, Frâne (bloc, chiulasă, filtru
  de ulei, jojă, radiator, vas de expansiune, pompă de benzină, carburator, distribuitor, bujii,
  alternator, baterie, pompa de frână ș.a.). Fiecare are acces, legături și verificări cu pagina
  din manual. Așezarea pe laturi urmează manualul; formele sunt didactice. Ce poate diferi pe
  1310 față de 1300 (filtru de aer, bobină, baterie, demaror, siguranțe, pompa de frână) este
  marcat „neverificat”. Compartimentul este deschis dedesubt, ca în realitate (p. 224).
- **Căutare cu efect**: o piesă de sub capotă găsită prin căutare (sau din listă) deschide
  capota, pornește razele X, o conturează împreună cu piesele legate și aduce camera din partea
  de unde se lucrează: de sus pe latura piesei sau de dedesubt (baie, dop de golire, pompă de
  ulei, cutie, ambreiaj). Cardul se deschide cu secțiunea Acces desfăcută. La întoarcerea la o
  piesă de exterior, razele X pornite automat se sting.
- **Puncte de întreținere** (butonul de sub căutare sau tasta M): lista păstrează doar piesele
  pentru care manualul dă un interval, fiecare cu intervalul alături (detaliile în tooltip);
  capota se deschide, razele X pornesc și toate punctele sunt conturate în scenă. Un clic pe o
  piesă deschide cardul cu secțiunea Verificări.
- Eticheta cu numele piesei selectate apare deasupra ei în scenă și o urmărește la deschidere.

### Modificat
- Fundalul **Atelier** (fostul „Garaj”) nu mai este o fotografie HDRI: este un atelier simplu,
  modelat în scenă: pardoseală de beton cu zona de lucru marcată, pereți în două culori, ușă
  rulantă, tuburi fluorescente, banc de lucru cu panou de scule, dulap, cauciucuri, butoi.
  Pereții se văd doar din interior, așa că nu blochează camera. Urmează să fie finisat.
- Vederea „Compartiment motor” și camera din căutare privesc din lateral-sus, pe lângă capota
  ridicată.
- Capota motorului este articulată în față, lângă grilă, și se ridică dinspre parbriz
  („se deschide invers”), ca la berlina clasică (proprietar; forum DaciaClub).
- Faruri: reflector cromat și bec vizibile (panoul are acum decupaje), striații discrete.
- Grilă cu cinci lamele orizontale subțiri, ca în fotografii.
- Ușa spate urmărește arcul roții, cu o fâșie de aripă în jurul lui.
- Geamuri mai închise, cu reflexii mai discrete; stofa interiorului bej-maro.
- Ascunderea sau izolarea unei portiere include geamul și panoul ei interior.

### Reparat
- Butonul vederii („Perspectivă” etc.) nu mai rămâne evidențiat după ce camera zboară la o piesă.
- Margini în trepte la colțul din față-jos și la arcul roții spate.

## [0.1.0] — 2026-12-25

Prima versiune a proiectului refăcut de la zero.

### Adăugat
- Caroseria Dacia 1310 berlină (1984–1991), generată din scripturi Blender:
  - proporții după fișa FIA A-5151 și formă reconstituită din fotografii cu cameră calibrată;
  - panouri separate cu rosturi, pasaje de roți, geamuri cu garnituri;
  - patru faruri rotunde, grilă cu emblemă, bare negre, stopuri, jante de tablă 13″, oglinzi, ștergătoare;
  - habitaclu provizoriu.
- Aplicația 3D (Three.js): randare fizică cu HDRI, mediile Studio, Garaj și Spațiu tehnic, modurile Realist și Tehnic cu cote documentate.
- Cameră cu rotire, zoom, panoramare, WASD, centrare și rotire automată. Opt vederi prestabilite, plus Foto și Comparație cu fotografii calibrate.
- Deschiderea portierelor, capotei și portbagajului (individual sau toate odată). X-Ray reglabil, ascundere, izolare, anulare.
- Catalog de 40 de componente cu fișe Începător / Avansat, statut de precizie și surse. Căutare în română cu denumiri populare.
- Captură 1920×1080 din aplicație (F8). Capturi standard automate per versiune.
- Exe portabil Windows (Tauri 2), complet offline, la calea stabilă `portable/Dacia1310.exe`.
