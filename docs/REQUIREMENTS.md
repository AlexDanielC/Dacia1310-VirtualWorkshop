# Cerințe — Dacia 1310 Virtual Workshop

Acest fișier păstrează documentul de cerințe al proiectului, așa cum a fost formulat inițial,
împreună cu adaptările agreate ulterior. **Acolo unde cele două diferă, adaptările agreate au prioritate.**

## Adaptări agreate

| Subiect | Documentul original | Decizia agreată |
|---|---|---|
| Unelte de dezvoltare | Proiect gestionat prin Codex | Proiect dezvoltat cu Claude Code, în Git, pe GitHub (repo public) |
| Motor grafic | Unreal / Unity / Godot sau altă soluție | TypeScript + Three.js (randare fizică PBR, iluminare HDRI) + Vite |
| Aplicația desktop | `.exe` portabil, offline | Tauri 2: un singur `Dacia1310.exe` portabil, complet offline, mereu la aceeași cale (`portable/Dacia1310.exe`) |
| Website | Fără website | Aplicația rămâne offline. În plus există un demo web opțional pe GitHub Pages, fără conturi și fără date trimise |
| Modelare 3D | — | Blender 5.3, controlat prin scripturi Python reproductibile (`blender/`) |
| Referințe foto | Fotografii, desene, manuale | În repo intră numai fotografii cu licență liberă (Wikimedia Commons), cu autor și licență. Fotografiile protejate rămân doar pentru studiu local |
| Precizie | Patru statute de precizie | Aceleași patru statute, afișate pe fiecare piesă: Documentat / Reconstituit / Didactic / Neverificat |
| Versiuni | v0.1 WPF existent | Proiect refăcut de la zero. Numerotarea începe din nou la v0.1.0 |
| Licențe | — | Cod MIT. Modele 3D și resurse proprii CC BY-NC-SA 4.0. Proiect neoficial, neafiliat Dacia sau Renault |
| Limbă | Română | Interfața în română. Codul și comentariile în engleză. README bilingv (RO întâi) |
| Capturi | Folder per versiune, fără suprascriere | `docs/captures/v<versiune>/`, cadre standard 1920×1080 generate automat (`npm run captures`) plus captură manuală din aplicație (F8) |
| Teste | — | La fiecare modificare se testează funcționalitatea nouă. Suita completă rulează la încheierea unei sesiuni de lucru |

Secțiunea 32 („Stadiul actual”) descrie vechea versiune WPF și este păstrată doar ca istoric.

## Documentul original de cerințe

### 1. Obiectivul proiectului

Doresc dezvoltarea unei aplicații tridimensionale interactive, complexe și cât mai realiste, dedicate automobilului clasic Dacia 1310.

Aplicația trebuie să combine funcționalitățile unui manual de service interactiv, unui simulator educațional de mecanică auto, unui catalog de componente și unui atelier virtual.

Scopul este ca orice persoană, inclusiv una fără experiență în mecanică auto, să poată explora automobilul, să înțeleagă construcția acestuia, să identifice componentele, să observe cum funcționează și cum sunt conectate între ele, să învețe cum se demontează și să identifice modalitățile de acces la diferite piese.

Îmi doresc să pot studia virtual o intervenție înainte de a o efectua asupra unui automobil real.

Aplicația trebuie să fie generică, dedicată modelului Dacia 1310, fără personalizarea în funcție de starea unei mașini individuale.

### 2. Denumirea aplicației

**Dacia 1310 — Virtual Workshop**

Limba principală a aplicației va fi româna. Se vor utiliza atât denumirile tehnice ale componentelor, cât și denumirile populare folosite de mecanici și posesorii automobilelor Dacia.

### 3. Platforma și formatul aplicației

- Aplicație desktop pentru Windows 10 și Windows 11, pe 64 de biți.
- Funcționare integral offline.
- Executabil `.exe`.
- Format portabil, cu executabilul și resursele necesare într-un folder.
- Fără instalare obligatorie.
- Fără servere externe.
- Fără website.
- Fără conturi de utilizator.
- Fără autentificare.
- Fără sincronizare online.
- Fără servicii cloud.
- Utilizare exclusiv pe PC și laptop.
- Control prin mouse și tastatură.

Dezvoltarea se va realiza direct într-un proiect local gestionat prin Codex.

Doresc să pot deschide același executabil după fiecare actualizare, fără să descarc și să dezarhivez manual fiecare versiune.

### 4. Configurația automobilului de referință

Configurația inițială va fi o Dacia 1310 Berlină, inspirată de generația anilor 1980, cu următoarele caracteristici:

- Caroserie albastru-deschis.
- Patru faruri rotunde.
- Grilă frontală neagră.
- Bare de protecție negre.
- Patru portiere.
- Jante originale de tablă.
- Interior și echipare conforme perioadei.
- Motor de referință de 1.289 cm³, cu patru cilindri în linie.
- Motor amplasat longitudinal în partea frontală.
- Alimentare prin carburator.
- Sistem convențional de aprindere, conform variantei documentate.
- Cutie de viteze manuală cu patru trepte.
- Tracțiune față.
- Caroserie autoportantă.

Această configurație reprezintă punctul de plecare și trebuie validată cu documentația tehnică disponibilă.

Aplicația trebuie construită modular, pentru a putea adăuga ulterior alte motorizări, cutii de viteze, echipări și generații ale Daciei 1310.

### 5. Realismul grafic

Realismul vizual și precizia mecanică sunt cele două priorități principale ale proiectului.

Îmi doresc o reprezentare tridimensională cât mai apropiată de automobilul original, inclusiv în ceea ce privește:

- Dimensiunile și proporțiile.
- Forma caroseriei.
- Curburile și îmbinările panourilor.
- Farurile și blocurile optice.
- Jantele și anvelopele.
- Geamurile și oglinzile.
- Materialele și texturile.
- Reflexiile și iluminarea.
- Habitaclul.
- Compartimentul motor.
- Structura inferioară a automobilului.
- Componentele mecanice și electrice.

Doresc să se utilizeze fotografii, desene tehnice, cataloage de piese și manuale originale drept referințe pentru modelare.

Motorul grafic poate fi ales de dezvoltator, în funcție de posibilitățile tehnice și de calitatea rezultatului. Pot fi analizate Unreal Engine, Unity, Godot sau alte soluții adecvate.

Configurația PC-ului meu permite utilizarea unei grafici avansate:

- Intel Core i5-14600K.
- AMD Radeon RX 9070, 16 GB VRAM.
- 32 GB RAM.
- Monitor ultrawide UWQHD, 3440 × 1440, 165 Hz.

Se va urmări atât calitatea vizuală ridicată, cât și optimizarea performanței.

### 6. Interfața și mediile virtuale

Interfața trebuie să combine un design modern, profesional, cu influențe retro inspirate din perioada automobilului Dacia 1310.

Vor exista două moduri principale de afișare:

**Mod realist**

- Materiale și texturi realiste.
- Vopsea, metal, cauciuc, sticlă și plastic.
- Reflexii și iluminare realistă.
- Aspect apropiat de o mașină reală.

**Mod tehnic**

- Componente delimitate foarte clar.
- Culori diferențiate pe sisteme.
- Contururi și etichete tehnice.
- Vizualizare optimizată pentru învățare și analiză.
- Posibilitatea afișării dimensiunilor documentate.

Utilizatorul trebuie să poată comuta între trei medii virtuale:

1. Garaj realist, cu banc de lucru, dulapuri, scule și iluminare industrială.
2. Studio neutru, fără elemente care distrag atenția.
3. Spațiu tehnic cu grilă tridimensională, axe și repere.

Studioul neutru va reprezenta mediul implicit.

### 7. Controlul camerei și explorarea

Aplicația trebuie să permită:

- Rotirea liberă la 360° în jurul automobilului.
- Zoom detaliat, până la nivelul componentelor individuale.
- Panoramarea camerei.
- Deplasarea liberă.
- Selectarea obiectelor prin click.
- Focalizarea automată pe componenta selectată.
- Rotirea automată a automobilului.
- Explorarea habitaclului din interior.
- Explorarea părții inferioare, similar unei mașini ridicate pe elevator.
- Vizualizarea compartimentului motor din orice unghi.
- Resetarea poziției camerei.
- Mod ecran complet.

Vor exista vederi prestabilite pentru față, spate, laterale, perspectiva generală, partea superioară, partea inferioară, habitaclu și compartiment motor.

Comenzile propuse sunt:

- Click stânga — selectarea componentelor.
- Glisare cu mouse-ul — rotirea camerei.
- Rotița mouse-ului — zoom.
- Click central și glisare — panoramare.
- Dublu click — focalizarea pe componentă.
- WASD — deplasare.
- F — centrare pe componentă.
- H — ascunderea componentei.
- X — X-Ray.
- E — interacțiune.
- Space — pauză pentru animații.
- Ctrl + Z — anularea unei operațiuni, unde este aplicabilă.
- Esc — revenire.

Comenzile pot fi ajustate în funcție de ergonomie și de feedbackul primit în timpul testării.

### 8. Elementele mobile ale caroseriei

Toate elementele mobile trebuie să fie modelate separat și să poată fi acționate individual:

- Cele patru portiere.
- Capota motorului.
- Capacul portbagajului.
- Geamurile mobile.
- Roțile.
- Volanul.
- Manetele și comenzile interioare.
- Ștergătoarele.

Animațiile trebuie să respecte poziția și mecanismul de articulare reale, acolo unde acestea pot fi documentate.

Trebuie să existe și posibilitatea deschiderii sau închiderii simultane a tuturor elementelor principale.

### 9. Straturile automobilelor

Automobilul trebuie construit pe straturi independente, care pot fi afișate, ascunse, combinate, izolate sau făcute semitransparente.

Straturile principale vor fi:

1. Exteriorul automobilului.
2. Habitaclul și echipamentele interioare.
3. Caroseria structurală.
4. Motorul exterior și accesoriile.
5. Construcția internă a motorului.
6. Sistemul de alimentare cu combustibil.
7. Sistemul de aprindere.
8. Instalația electrică.
9. Sistemul de răcire.
10. Sistemul de lubrifiere.
11. Transmisia.
12. Suspensia.
13. Direcția.
14. Sistemul de frânare.
15. Sistemul de evacuare.
16. Încălzirea și ventilația.
17. Elementele individuale de fixare.

Structura caroseriei trebuie să includă podeaua, pragurile, lonjeroanele, traversele, montanții, ranforsările, pasajele roților și prinderile structurale documentate.

Doresc să pot identifica ce se află sub panourile exterioare, cum sunt conectate elementele și în ce mod sunt montate.

### 10. Modul X-Ray și secționarea

Utilizatorul trebuie să poată face automobilul parțial sau integral transparent.

Funcționalitățile vor include:

- Transparență reglabilă.
- Transparență individuală pentru fiecare strat.
- Izolarea unei singure componente.
- Evidențierea componentelor conectate.
- Ascunderea elementelor care împiedică vizibilitatea.
- Revenirea instantanee la configurația completă.
- Secționarea virtuală a automobilului pe diferite axe.
- Secționarea individuală a ansamblurilor, inclusiv a motorului, cutiei de viteze și componentelor mecanice.

### 11. Vederea explodată — Exploded View

Ansamblurile trebuie să poată fi desfăcute vizual în componentele lor individuale.

Un cursor trebuie să controleze distanța dintre componente și gradul de separare al ansamblului.

De exemplu, motorul trebuie să poată fi descompus în:

- Capacul culbutorilor.
- Garnituri.
- Chiulasă.
- Culbutori și supape.
- Tacheți și tije.
- Bloc motor.
- Cămăși de cilindri, dacă sunt conforme configurației documentate.
- Pistoane.
- Segmenți.
- Biele.
- Arbore cotit.
- Arbore cu came.
- Mecanism de distribuție.
- Volantă.
- Pompă de ulei.
- Baie de ulei.
- Șuruburi, piulițe, rulmenți, garnituri și alte elemente documentate.

Aceeași funcționalitate trebuie extinsă progresiv asupra celorlalte ansambluri.

### 12. Căutarea inteligentă a pieselor

Aplicația va include un motor de căutare în limba română.

Acesta trebuie să recunoască atât denumiri tehnice, cât și denumiri populare sau sinonime. De exemplu: delcou, distribuitor, electromotor, demaror, alternator, planetară, pompă de apă.

Atunci când caut o componentă, aplicația trebuie să poată:

1. Identifica piesa potrivită.
2. Orienta automat camera.
3. Deschide elementele necesare pentru vizualizare, cum ar fi capota.
4. Evidenția componenta căutată.
5. Estompa sau ascunde elementele care o acoperă.
6. Prezenta prinderile și conexiunile documentate.
7. Deschide fișa tehnică individuală.

Căutarea trebuie să funcționeze inclusiv pentru componentele interne ale ansamblurilor.

### 13. Fișele tehnice ale componentelor

Fiecare componentă va avea o fișă proprie, cu cât mai multe informații disponibile:

- Denumire tehnică.
- Denumire populară.
- Codul piesei, dacă este documentat.
- Rolul și principiul de funcționare.
- Localizarea în automobil.
- Ansamblul din care face parte.
- Componentele cu care este conectată.
- Tipul conexiunilor.
- Șuruburile, clemele, garniturile și celelalte prinderi.
- Modalitatea de acces.
- Elementele care trebuie îndepărtate anterior.
- Sculele necesare.
- Procedura documentată de demontare.
- Procedura documentată de montare.
- Simptomele unei defecțiuni.
- Modalitățile de verificare și diagnosticare.
- Dimensiunile, toleranțele și cuplurile de strângere confirmate.
- Compatibilitatea cu alte variante ale modelului.
- Sursele tehnice și paginile relevante.

Explicațiile trebuie să poată fi afișate pe două niveluri:

- **Începător**, cu explicații clare și accesibile.
- **Avansat**, cu informații și terminologie tehnică detaliată.

### 14. Demontarea și montarea virtuală

Vor exista trei moduri de utilizare.

**Explorare liberă**

Utilizatorul poate selecta, ascunde, izola sau separa orice componentă pentru studiu.

**Învățare asistată**

Aplicația indică ordinea operațiunilor, evidențiază prinderile, explică rolul pieselor și prezintă sculele necesare.

**Simulare manuală**

Utilizatorul selectează singur sculele și componentele, desfăcând virtual elementele de fixare. Aplicația verifică dependențele și semnalează dacă o piesă nu poate fi îndepărtată din cauza unei prinderi sau a unui element care blochează accesul.

De asemenea, aplicația trebuie să permită remontarea componentelor, anularea operațiunilor și solicitarea de indicii.

Unde ordinea demontării sau geometria prinderilor nu sunt documentate, simularea va fi marcată ca didactică sau aproximativă.

### 15. Bancul de lucru și sculele virtuale

Aplicația va include un banc de lucru virtual cu instrumente precum:

- Chei fixe și inelare.
- Chei tubulare și clichet.
- Șurubelnițe.
- Clești.
- Cheie dinamometrică.
- Extractoare.
- Compresmetru.
- Multimetru.
- Șubler.
- Alte instrumente specifice mecanicii auto.

Utilizatorul trebuie să poată alege între selectarea automată sau manuală a sculei.

În modul de învățare, aplicația poate sugera unealta potrivită. În modul de simulare, utilizatorul trebuie să o identifice singur, dacă specificația este documentată.

### 16. Simulatorul motorului

Motorul trebuie să devină un ansamblu virtual funcțional, animat și interactiv.

Doresc să pot observa:

- Mișcarea pistoanelor și bielelor.
- Rotirea arborelui cotit.
- Funcționarea arborelui cu came.
- Acționarea supapelor.
- Mecanismul distribuției.
- Cele patru cicluri ale motorului.
- Traseul amestecului aer-combustibil.
- Aprinderea.
- Evacuarea gazelor.
- Circulația lichidului de răcire.
- Circulația uleiului.
- Funcționarea carburatorului.
- Transmiterea mișcării către ambreiaj și cutia de viteze.

Simulatorul trebuie să permită pornirea, oprirea, accelerarea, modificarea parametrilor și secționarea motorului în timpul funcționării.

Panoul de control poate include:

- Cheie de contact.
- Demaror.
- Accelerație.
- Șoc manual, dacă este specific variantei.
- Turație.
- Temperatură.
- Presiunea uleiului.
- Tensiunea electrică.
- Nivelul combustibilului.

Doresc redare în timp real, redare lentă, pauză și analiză cadru cu cadru.

Valorile generate de simulator trebuie diferențiate clar de specificațiile tehnice reale.

Vor fi disponibile progresiv și scenarii cu defecțiuni simulate.

### 17. Instalația electrică interactivă

Acesta este unul dintre cele mai importante module educaționale.

Doresc o reprezentare cât mai detaliată a instalației electrice, care să permită:

- Afișarea traseelor cablurilor.
- Identificarea cablurilor individuale.
- Culori conforme schemei originale, dacă sunt documentate.
- Identificarea conectorilor și pinilor.
- Identificarea punctelor de masă.
- Vizualizarea cutiei de siguranțe.
- Vizualizarea releelor existente în configurația respectivă.
- Identificarea consumatorilor electrici.
- Urmărirea conexiunii dintre sursă, comandă, consumator și masă.
- Evidențierea circuitelor active.
- Vizualizarea simultană a instalației 3D și a schemei electrice 2D.
- Multimetru virtual.
- Măsurarea simulată a tensiunii, rezistenței și continuității.
- Simularea unor defecțiuni electrice.
- Exerciții de diagnosticare.

De exemplu, dacă selectez un far, aplicația trebuie să îmi permită să urmăresc circuitul electric aferent.

Dacă scot virtual o siguranță, trebuie să pot observa efectele asupra consumatorilor alimentați prin acel circuit.

Nu se vor inventa coduri de culoare, pinaje, scheme sau trasee fizice neconfirmate.

### 18. Celelalte sisteme mecanice

Trebuie implementate progresiv și simulări explicative pentru:

- Ambreiaj.
- Cutie de viteze.
- Diferențial.
- Planetare.
- Direcție.
- Suspensie.
- Frâne.
- Alimentare.
- Răcire.
- Lubrifiere.
- Evacuare.
- Încălzire și ventilație.

Fiecare ansamblu trebuie să permită explorarea internă și vizualizarea modului prin care mișcarea, forța, fluidele sau energia sunt transmise între componente.

De exemplu, acționarea pedalei de frână trebuie să permită observarea funcționării întregului lanț de frânare într-o simulare educațională.

### 19. Habitaclul și comenzile funcționale

Habitaclul trebuie modelat cât mai fidel configurației originale.

Doresc să pot intra virtual în automobil și să interacționez cu toate comenzile documentate:

- Volan.
- Pedale.
- Schimbător de viteze.
- Frână de mână.
- Manivele pentru geamuri.
- Claxon.
- Ștergătoare.
- Semnalizări.
- Faruri.
- Contact.
- Instrumentele de bord.
- Comenzile de încălzire și ventilație.

Acționarea comenzilor trebuie conectată progresiv cu simularea sistemelor mecanice sau electrice corespunzătoare.

### 20. Modul de diagnosticare

Aplicația va include o secțiune de diagnosticare educațională.

Utilizatorul poate selecta un simptom și poate explora posibilele cauze, componentele implicate și metodele de verificare.

Exemple de scenarii:

- Motorul se învârte, dar nu pornește.
- Bateria este descărcată.
- O bujie nu funcționează.
- Motorul se supraîncălzește.
- Termostatul este blocat.
- Alternatorul nu încarcă.
- Un far nu funcționează.
- O siguranță este arsă.
- Ambreiajul nu funcționează corespunzător.

Aplicația poate conține arbori de diagnostic, exerciții și defecțiuni simulate, evidențiind componentele în modelul tridimensional.

Diagnosticul virtual trebuie tratat ca instrument educațional și nu ca diagnostic confirmat pentru un automobil real.

### 21. Instrumente de măsurare

Doresc un modul virtual de măsurare care să permită analiza:

- Distanțelor dintre puncte.
- Lungimilor.
- Diametrelor.
- Dimensiunilor componentelor.
- Unghiurilor.
- Dimensiunilor elementelor de fixare.

Trebuie să existe o diferențiere foarte clară între dimensiunile confirmate prin documentație și cele estimate din geometria modelului.

### 22. Stări vizuale și degradare

Aspectul implicit al automobilului trebuie să fie cel original, de fabrică, într-o stare foarte bună.

Doresc să pot comuta ulterior între mai multe stări vizuale:

- Stare de fabrică.
- Stare de utilizare normală.
- Stare cu urme de uzură.
- Stare degradată.

În modul de diagnosticare pot fi reprezentate vizual:

- Rugina.
- Uzura mecanică.
- Degradarea garniturilor.
- Furtunurile deteriorate.
- Scurgerile.
- Oxidarea contactelor.
- Defecțiunile componentelor.

Acestea vor fi scenarii generice și educaționale.

### 23. Sunete

Aplicația trebuie să conțină progresiv efecte sonore cât mai apropiate de automobilul original:

- Pornirea motorului.
- Demarorul.
- Ralantiul.
- Accelerarea.
- Portierele.
- Capota și portbagajul.
- Comenzile din habitaclu.
- Ștergătoarele.
- Claxonul.
- Mecanismele și sculele.

Se vor prefera înregistrări autentice pentru care există drept de utilizare. Sunetele reconstruite sau aproximative vor fi diferențiate de cele autentice.

Sunetul trebuie să poată fi dezactivat complet.

### 24. Biblioteca tehnică

Aplicația trebuie să includă o bibliotecă tehnică accesibilă offline, care să asocieze componentele cu documentația relevantă.

Sursele urmărite includ:

- Manuale originale de întreținere Dacia 1310.
- Manuale de reparații.
- Cataloage de piese.
- Scheme electrice.
- Desene tehnice.
- Vederi explodate.
- Fotografii de referință.
- Documentație tehnică Renault 12, numai unde compatibilitatea cu varianta Dacia este confirmată.

Documentele vor fi integrate în măsura în care sunt disponibile și pot fi utilizate legal. În caz contrar, vor fi indicate referințele bibliografice.

Surse preliminare identificate:

- Fișa de omologare FIA A-5151 din 1983.
- Manualul Dacia 1310 din 1980.
- Catalogul de piese Dacia 1300/1310 din 1989.
- Manualul de reparații MR 150.
- Tehnologiile de reparații TR 1 din 1986.
- Arhiva Dacia Roșie.

### 25. Academia de mecanică auto

Aplicația va include un modul educațional cu lecții și exerciții interactive.

Exemple de lecții:

- Cum funcționează un motor pe benzină.
- Ce este și cum funcționează carburatorul.
- Cum funcționează aprinderea.
- Cum funcționează ambreiajul.
- Cum funcționează transmisia.
- Cum funcționează frânele.
- Cum se citește o schemă electrică.
- Cum se utilizează un multimetru.
- Cum se identifică o componentă defectă.

Lecțiile trebuie să utilizeze modelul tridimensional al Daciei, însoțit de animații, explicații și exerciții de verificare a cunoștințelor.

### 26. Precizia tehnică și validarea informațiilor

Nu doresc să fie inventate informații tehnice pentru a crea impresia unui model complet.

Fiecare componentă și informație relevantă va putea avea un indicator de precizie:

- **Documentată** — confirmată din documentația tehnică.
- **Reconstituită** — estimată din fotografii și referințe.
- **Didactică** — simplificată pentru explicarea funcționării.
- **Neverificată** — necesită documentare suplimentară.

Poziția șuruburilor, dimensiunile sculelor, cuplurile de strângere, toleranțele, schemele electrice și procedurile de service trebuie prezentate ca fiind certe numai dacă există confirmare documentară.

Când există diferențe între generații sau echipări, acestea trebuie indicate.

### 27. Organizarea aplicației

Structura propusă include opt module principale:

1. Atelier 3D.
2. Anatomie.
3. Mecanică.
4. Motor.
5. Electrică.
6. Diagnostic.
7. Catalog.
8. Academie.

Modulele trebuie să fie interconectate și să utilizeze, pe cât posibil, aceeași bază de date tehnică și același model tridimensional.

Aplicația trebuie să poată fi extinsă fără reconstruirea integrală a proiectului pentru fiecare nouă funcționalitate.

### 28. Funcționalități excluse

Nu doresc să fie incluse:

- Date personale despre exemplarul meu de Dacia.
- Geamănul digital al mașinii mele.
- Jurnalul restaurării reale.
- Inventarul personal de piese.
- Evidența cheltuielilor.
- Încărcarea fotografiilor sau videoclipurilor personale.
- Conturi.
- Funcționalități sociale.
- Conectarea la servicii online.

Restaurarea automobilului real reprezintă un proiect separat, gestionat într-o altă conversație ChatGPT.

Virtual Workshop va rămâne o aplicație generică, tehnică și educațională.

### 29. Dezvoltarea progresivă

Proiectul va fi dezvoltat în versiuni succesive.

Planul orientativ este:

| Versiune | Obiectiv principal |
|---|---|
| v0.1 | Caroserie, proporții, cameră și interfață |
| v0.2 | Rafinare vizuală, portiere, capotă, portbagaj și habitaclu |
| v0.3 | Structura internă a caroseriei |
| v0.4 | Compartimentul motor și accesoriile |
| v0.5 | Construcția internă și funcționarea motorului |
| v0.6 | Transmisie, suspensie, direcție și frânare |
| v0.7 | Instalația electrică |
| v0.8 | Demontare asistată și simulări |
| v0.9 | Diagnostic, catalog și academie |
| v1.0 | Integrarea modulelor, verificarea și optimizarea generală |

Acest plan este orientativ și poate fi adaptat în funcție de complexitate, documentație și rezultate.

Doresc să testez fiecare versiune intermediară și să ofer feedback înainte de trecerea la următoarea etapă importantă.

### 30. Arhivarea dezvoltării și capturile de ecran

Doresc să documentăm vizual întreaga evoluție a aplicației, pentru a putea realiza la final un montaj video cu toate etapele dezvoltării.

Pentru fiecare versiune trebuie:

- Realizate capturi de ecran la rezoluție de minimum 1920 × 1080.
- Păstrate aceleași unghiuri standard pentru comparații între versiuni.
- Realizate capturi suplimentare ale funcționalităților introduse.
- Salvate capturile într-un folder individual, denumit după versiune.
- Păstrate capturile originale fără suprascriere.
- Menținut un istoric al modificărilor.
- Păstrate versiunile precedente și codul sursă prin Git.

Cadrele standard includ perspectiva generală, profilul, partea din spate, detaliile frontale, modul tehnic, elementele deschise și exemplificarea căutării unei piese.

Doresc și posibilitatea de a salva manual capturi direct din aplicație.

### 31. Modul nostru de colaborare

Nu doresc ca dezvoltarea să se desfășoare fără consultare.

Înaintea fiecărei etape importante:

- Prezintă direcția propusă.
- Dacă există decizii importante neclarificate, pune-mi întrebările necesare.
- Propune îmbunătățiri și explică avantajele acestora.
- Semnalează limitările tehnice și alternativele.
- Respectă deciziile stabilite în etapele precedente.
- Începe implementarea după ce avem direcția clară.

După implementare, compilează aplicația, verifică funcționalitățile, testează interacțiunile, analizează capturile și comunică problemele rămase.

Doresc rezultate efectiv funcționale, cu interacțiuni reale, fără butoane decorative sau funcții care sunt prezentate ca disponibile, dar nu au fost implementate.

### 32. Stadiul actual al proiectului

Există deja o primă versiune, v0.1, dezvoltată local.

Aceasta utilizează WPF 3D și include:

- Un model tridimensional preliminar al automobilului.
- 30 de componente și ansambluri selectabile.
- Deschiderea portierelor, capotei și portbagajului.
- Controlul camerei.
- Căutarea și evidențierea pieselor.
- Modul tehnic.
- Transparență X-Ray.
- Trei medii de vizualizare.
- Capturi de ecran.

Geometria, compartimentul motor, habitaclul și structura mecanică sunt încă preliminare. Sunetele și simulările avansate nu sunt implementate.


Obiectivul pe termen lung este construirea unei reprezentări digitale cât mai fidele, detaliate, interactive și educaționale a automobilului Dacia 1310, care să permită studierea acestuia de la caroseria completă până la componentele individuale ale mecanismelor sale.
