/* Lingua Latina — tłumaczenie gry na łacinę.
   Gra jest napisana po polsku; ten plik zamienia teksty na stronie na łacińskie
   (słownik nazw i zdań + wzorce dla zdań z liczbami). Polski włącza się przyciskiem na dole. */
(function () {
  'use strict';
  // ---------- nazwy ----------
  const N = {
    // rośliny
    'Rzodkiewka': 'Raphanus', 'Pszenica': 'Triticum', 'Marchew': 'Carota', 'Ziemniak': 'Pomum terrae', 'Kukurydza': 'Zea', 'Pomidor': 'Lycopersicum',
    'Truskawka': 'Fragum', 'Dynia': 'Cucurbita', 'Słonecznik': 'Helianthus', 'Szop pracz': 'Procyon', 'Alpaka': 'Alpaca', 'Łoś': 'Alces', 'Kangur': 'Macropus', 'Panda': 'Panda', 'Bóbr': 'Castor', 'Ryś': 'Lynx', 'Struś': 'Struthio', 'Niedźwiedź polarny': 'Ursus maritimus', 'Wół piżmowy': 'Ovibos', 'Rosomak': 'Gulo', 'Koala': 'Koala', 'Pantera śnieżna': 'Uncia', 'Rzepak': 'Napus', 'Winogrono': 'Uva', 'Sałata': 'Lactuca', 'Cebula': 'Cepa', 'Ogórek': 'Cucumis',
    'Kapusta': 'Brassica', 'Papryka': 'Capsicum', 'Bakłażan': 'Melongena', 'Arbuz': 'Citrullus', 'Tulipan': 'Tulipa', 'Róża': 'Rosa', 'Lawenda': 'Lavandula',
    'Piwonia': 'Paeonia', 'Lilia': 'Lilium',
    // produkty i przetwory
    'Jajko': 'Ovum', 'Wełna': 'Lana', 'Mleko': 'Lac', 'Trufla': 'Tuber', 'Miód': 'Mel', 'Mąka': 'Farina', 'Chleb': 'Panis', 'Ciasto truskawkowe': 'Placenta fragorum',
    'Sok marchwiowy': 'Sucus carotarum', 'Frytki domowe': 'Poma terrae frixa', 'Przecier pomidorowy': 'Pulpa lycopersici', 'Dżem truskawkowy': 'Conditura fragorum',
    'Zupa dyniowa': 'Ius cucurbitae', 'Masło': 'Butyrum', 'Ser': 'Caseus', 'Włóczka': 'Filum laneum', 'Olej słonecznikowy': 'Oleum helianthi', 'Olej rzepakowy': 'Oleum napi', 'Pierniki': 'Crustula mellita',
    'Pralinki truflowe': 'Bellaria tuberum', 'Wino': 'Vinum', 'Jabłko': 'Malum', 'Gruszka': 'Pirum', 'Śliwka': 'Prunum', 'Wiśnie': 'Cerasa', 'Brzoskwinia': 'Persicum',
    'Ogórki kiszone': 'Cucumeres conditi', 'Kapusta kiszona': 'Brassica condita', 'Sałatka': 'Acetaria', 'Leczo': 'Pulmentum capsici', 'Powidła śliwkowe': 'Defrutum prunorum',
    'Konfitura wiśniowa': 'Conditura cerasorum', 'Szarlotka': 'Placenta malorum', 'Sok jabłkowy': 'Sucus malorum', 'Nektar gruszkowy': 'Nectar pirorum',
    'Kompot brzoskwiniowy': 'Persica condita', 'Bukiet tulipanów': 'Fasciculus tuliparum', 'Bukiet róż': 'Fasciculus rosarum', 'Bukiet polny': 'Fasciculus agrestis',
    'Bukiet piwonii': 'Fasciculus paeoniarum', 'Bukiet ślubny': 'Fasciculus nuptialis', 'Wianek lawendowy': 'Corolla lavandulae',
    // drzewa
    'Jabłoń': 'Malus', 'Grusza': 'Pirus', 'Śliwa': 'Prunus', 'Wiśnia': 'Cerasus',
    // zwierzęta i zagrody
    'Kura': 'Gallina', 'Owca': 'Ovis', 'Krowa': 'Vacca', 'Świnka': 'Porcella', 'Rój pszczół': 'Examen apium',
    'Kurnik': 'Gallinarium', 'Zagroda dla owiec': 'Ovile', 'Obora': 'Bubile', 'Chlewik': 'Hara', 'Pasieka': 'Apiarium',
    // maszyny
    'Młyn': 'Mola', 'Kuchnia przetworów': 'Culina', 'Kociokręt': 'Rota netoria', 'Piec chlebowy': 'Furnus', 'Maselnica': 'Vas butyrarium', 'Serowarnia': 'Casearia',
    'Tłocznia oleju': 'Trapetum', 'Pracownia słodkości': 'Officina dulciaria', 'Winiarnia': 'Cella vinaria', 'Beczka do kiszenia': 'Dolium', 'Prasa do owoców': 'Torcular',
    'Kwiaciarnia': 'Officina florum',
    // dom
    'Stara ruina': 'Vetus ruina', 'Odnowiony dom': 'Domus refecta', 'Dom z piętrem': 'Domus contignata', 'Willa': 'Villa', 'Pałac': 'Palatium', 'Zamek': 'Castellum',
    // ozdoby
    'Krasnal ogrodowy': 'Nanus hortensis', 'Różowy flaming': 'Phoenicopterus roseus', 'Budka dla ptaków': 'Casula avium', 'Klomb kwiatowy': 'Areola florum',
    'Ławka': 'Scamnum', 'Taczka z kwiatami': 'Carrulus florum', 'Strach na wróble': 'Terriculum', 'Huśtawka': 'Oscillum', 'Studnia': 'Puteus', 'Fontanna': 'Fons saliens',
    'Altana': 'Pergula', 'Rzymska amfora': 'Amphora Romana', 'Kolumna': 'Columna', 'Marmurowy posąg': 'Statua marmorea', 'Rydwan': 'Currus',
    'Łuk triumfalny': 'Arcus triumphalis', 'Akwedukt': 'Aquaeductus', 'Świątynia': 'Templum', 'Koloseum': 'Colosseum',
    // stroje
    'Ogrodniczki': 'Vestis rustica', 'Sukienka w kwiaty': 'Stola florida', 'Letnia sukienka': 'Stola aestiva', 'Żółta bluzka i spódniczka': 'Tunicula lutea et castula',
    'Czarna bluzka i dżinsy': 'Tunica nigra et bracae', 'Kurtka zimowa': 'Paenula hiberna', 'Strój piłkarski': 'Vestis pedilusoris', 'Strój cesarza rzymskiego': 'Vestis imperatoria',
    // ludzie z zamówień
    'Pani Halina': 'Domina Halina', 'Pan Zdzisiek': 'Dominus Zdislaus', 'Babcia Jadzia': 'Avia Hedvigis', 'Sołtys Marek': 'Vilicus Marcus', 'Kasia z piekarni': 'Catharina pistrix',
    'Łatwe': 'Facile', 'Średnie': 'Medium', 'Duże zamówienie': 'Magnum mandatum',
    // narzędzia, zakładki
    'Motyka': 'Ligo', 'Konewka': 'Nassiterna', 'Konewka+': 'Nassiterna+', 'Sadzenie': 'Satio',
    'Sklep': 'Taberna', 'Spichlerz': 'Horreum', 'Sad': 'Pomarium', 'Zwierzęta': 'Animalia', 'Maszyny': 'Machinae', 'Zadania': 'Mandata',
    // ulepszenia
    'Miedziana konewka — podlewa 3 grządki w rzędzie': 'Nassiterna aenea — tres areolas in ordine rigat', 'Miedziana konewka': 'Nassiterna aenea',
    'Większe pole (6 rzędów)': 'Ager maior (VI ordines)', 'Termos z kawą — 40 energii zamiast 30': 'Lagoena caffeae — XL vires pro XXX', 'Termos z kawą': 'Lagoena caffeae',
    'Ogromne pole (8 rzędów)': 'Ager ingens (VIII ordines)', 'Większe pole': 'Ager maior', 'Ogromne pole': 'Ager ingens',
    // 3D
    'Latarnia': 'Lucerna', 'Drzewo': 'Arbor', 'Farmerka': 'Agricola', 'Choinka': 'Abies Natalicia', 'Choinka w zagrodzie': 'Abies Natalicia in saepto', 'Staw': 'Stagnum',
    'Trawa': 'Herba', 'Zaorana ziemia': 'Terra arata', 'Ozdoba': 'Ornamentum',
    // pogoda
    'słonecznie': 'serenum', 'pogodnie': 'serenum', 'trochę chmur': 'paulum nubilum', 'pochmurno': 'nubilum', 'mgła': 'nebula', 'mżawka': 'pluvia tenuis', 'deszcz': 'pluvia',
    'śnieg': 'nix', 'burza': 'tempestas',
    'Cicha noc': 'Nox silens', 'Jingle Bells': 'Tintinnabula', 'We Wish You a Merry Christmas': 'Felicem Natalem Optamus'
  };
  // ---------- całe zdania i napisy ----------
  const X = {
    '🌾 Farma': '🌾 Villa', 'Mini zoo': 'Vivarium parvum', 'Eukaliptus': 'Eucalyptus', '🦝 Zoo': '🦝 Vivarium', '⇆ przesuń': '⇆ trahe', 'Zje:': 'Edit:', 'Nakarm': 'Ciba', 'Głodny!': 'Esurit!', 'Bez jedzenia ucieknie w nocy.': 'Sine cibo nocte fugiet.',
    'Najedzony ✓ Bilety zebrane — jutro znowu.': 'Satur ✓ Tesserae collectae — cras iterum.', 'Najedzony ✓ Goście czekają!': 'Satur ✓ Hospites exspectant!', 'Uciekł! Zniknie na dobre za': 'Fugit! In perpetuum abibit post',
    'Wieści z zoo': 'Nuntii e vivario', 'Rozumiem': 'Intellego', 'Brakuje jedzenia — wyhoduj je na farmie': 'Cibus deest — eum in villa cole', 'Zoo ma teraz mocne ogrodzenie': 'Vivarium nunc saepem firmam habet', 'Kup pierwsze zwierzę na dole ↓': 'Eme primum animal infra ↓',
    'Karm zwierzęta codziennie plonami z farmy — najedzone przyciągają gości, a bilety zbierasz raz dziennie. Zwierzę, które przez dzień nic nie zje, ucieknie w nocy (bez mocnego ogrodzenia czasem ucieka nawet najedzone). Uciekiniera możesz złapać w ciągu 3 dni.': 'Ciba animalia cotidie fructibus villae — satura hospites alliciunt, tesseras semel in die colligis. Animal quod per diem nihil edit nocte fugiet (sine saepe firma interdum etiam saturum fugit). Fugitivum intra tres dies capere potes.',
    'Karm zwierzęta codziennie plonami z farmy — najedzone przyciągają gości, a bilety zbierasz raz dziennie. Zwierzę, które przez dzień nic nie zje, ucieknie w nocy. Uciekiniera możesz złapać w ciągu 3 dni.': 'Ciba animalia cotidie fructibus villae — satura hospites alliciunt, tesseras semel in die colligis. Animal quod per diem nihil edit nocte fugiet. Fugitivum intra tres dies capere potes.',
    'Jeden palec: przesuń · dwa palce: obróć i przybliż · stuknij coś, żeby zobaczyć nazwę': 'Unus digitus: move · duo digiti: verte et appropinqua · tange aliquid ut nomen videas', '🌾 Farma ': '🌾 Villa',
    'Na farmie Julii': 'In villa Iuliae', 'Juleczki': 'Iuliolae', 'Zbierz wszystko, co dojrzało': 'Collige omnia matura', 'Nic jeszcze nie dojrzało': 'Nihil adhuc maturum est',
    '💾 Zapisz grę': '💾 Serva ludum', '📂 Wczytaj grę': '📂 Revoca ludum', 'Zapisz grę': 'Serva ludum', 'Wczytaj grę': 'Revoca ludum',
    'Rośliny, zwierzęta i maszyny pracują w prawdziwym czasie, także gdy gra jest zamknięta. Roślina zaczyna rosnąć dopiero po podlaniu i zwiędnie, jeśli przez 3 dni jej nie podlejesz albo nie zbierzesz (pomarańczowa ramka = zostało mniej niż 1 dzień). XP dostajesz za sianie, zbiory, sprzedaż, zwierzęta, przetwory i zamówienia. Pogoda i pora dnia na obrazku są takie jak teraz w Poznaniu. Postęp zapisuje się sam w tej przeglądarce. Zaloguj się (☁️ w prawym górnym rogu), a farma będzie się sama zapisywać na wszystkich Twoich urządzeniach. Bez logowania możesz przenieść grę przyciskami 💾 i 📂.':
      'Plantae, animalia et machinae tempore vero laborant, etiam cum ludus clausus est. Planta demum post rigationem crescere incipit et marcescet, si per 3 dies eam non rigaveris nec messueris (margo aurantius = minus quam unus dies superest). XP accipis pro satione, messe, venditione, animalibus, condituris et mandatis. Caelum et hora diei in imagine talia sunt qualia nunc Posnaniae. Progressus in hoc navigatro sponte servatur. Inscribe te (☁️ in angulo dextro superiore), et villa in omnibus tuis machinis sponte servabitur. Sine inscriptione ludum globulis 💾 et 📂 transferre potes.',
    'Nasiona warzyw i owoców': 'Semina holerum et fructuum', 'Kwiaty': 'Flores',
    'Kwiaty sprzedasz od razu albo ułożysz z nich bukiet w Kwiaciarni (zakładka Maszyny). Ścięte kwiaty więdną po 2 dniach.': 'Flores statim vendere potes aut ex eis fasciculum in Officina florum (tabula Machinae) componere. Flores secti post 2 dies marcescunt.',
    'Twój dom': 'Domus tua', 'Ulepszenia': 'Instrumenta meliora', 'Garderoba farmerki': 'Vestiarium agricolae',
    'Kupiony strój zostaje na zawsze — możesz się przebierać, kiedy chcesz.': 'Vestis empta in perpetuum tua manet — vestem mutare potes, quando vis.',
    'Masz na sobie': 'Geris', 'Załóż': 'Indue', 'Masz już': 'Iam habes', 'Ozdoby ogrodu': 'Ornamenta horti',
    'Ozdoby stają na farmie — zobaczysz je w widoku 3D (kliknij obrazek farmy).': 'Ornamenta in villa stant — ea in conspectu 3D videbis (tange imaginem villae).',
    'Imperium rzymskie': 'Imperium Romanum', 'Zbuduj na farmie kawałek starożytnego Rzymu — aż po wielkie Koloseum!': 'Aedifica in villa partem Romae antiquae — usque ad magnum Colosseum!',
    'Wartość spichlerza': 'Pretium horrei', 'Sprzedaj 1': 'Vende 1',
    'Pusto. Zbieraj plony, a potem sprzedawaj je tutaj albo przerabiaj w maszynach na droższe przetwory.': 'Vacuum est. Collige fructus, deinde eos hic vende aut in machinis in pretiosiores condituras converte.',
    'Za sprzedaż dostajesz 1 XP za każde 10 Jl. Jedzenie się psuje: owoce i warzywa po 3 dniach, przetwory z nich (soki, frytki, przeciery, dżemy, zupa) po tygodniu, jajka i mleko po 2 dniach. Dzień wcześniej pojawi się ostrzeżenie. Sprzedajesz i przerabiasz zawsze najpierw najstarsze sztuki.':
      'Pro venditione 1 XP accipis pro singulis 10 Jl. Cibus corrumpitur: fructus et holera post 3 dies, conditurae ex eis (suci, frixa, pulpae, conditurae, ius) post hebdomadem, ova et lac post 2 dies. Pridie monitio apparebit. Semper prius vetustissima vendis et conficis.',
    'Sad owocowy': 'Pomarium', 'Załóż sad': 'Conde pomarium', 'Powiększ sad': 'Amplifica pomarium', 'Sadzonki': 'Surculi', 'Wolne miejsce': 'Locus vacuus',
    'Kup sadzonkę poniżej': 'Eme surculum infra', 'Zbierz wszystkie owoce': 'Collige omnes fructus', 'Na pewno wyciąć?': 'Certe caedere?', 'Wytnij': 'Caede',
    'Drzewko sadzisz tylko raz. Gdy urośnie, samo co jakiś czas daje owoce — nie trzeba go podlewać ani kupować nasion.': 'Arbusculam semel tantum seris. Cum creverit, sponte identidem fructus dat — neque rigare neque semina emere opus est.',
    'Drzewko rośnie raz, potem samo daje owoce. Zbiór kosztuje 1 energii, a owoce poczekają na drzewie, aż je zerwiesz.': 'Arbuscula semel crescit, deinde sponte fructus dat. Messis unum punctum virium constat, et fructus in arbore exspectabunt, donec eos decerpseris.',
    'Brak wolnego miejsca w sadzie — powiększ go albo wytnij drzewko.': 'Nullus locus vacuus in pomario — amplifica id aut arbusculam caede.',
    'Nakarm zwierzę swoim plonem, a po pewnym czasie da produkt. Zwierzę, którego nie nakarmisz przez miesiąc, ucieknie z farmy.': 'Pasce animal fructibus tuis, et post aliquod tempus productum dabit. Animal, quod per mensem non paveris, e villa aufugiet.',
    'Odbierz i nakarm wszystkie': 'Accipe et pasce omnia', 'Odbierz': 'Accipe', 'Nakarm': 'Pasce', 'głoduje': 'esurit', 'produkuje…': 'producit…',
    'głodna — potrzebuje': 'esurit — eget', 'głodny — potrzebuje': 'esurit — eget', '— potrzebuje': '— eget',
    'Maszyny i przetwory': 'Machinae et conditurae', 'Przetwory są warte więcej niż surowce. Każda maszyna robi jedną rzecz naraz.': 'Conditurae pluris valent quam materiae. Quaeque machina unam rem simul facit.',
    'Robi:': 'Facit:', 'Zrób': 'Fac', 'Sprzedasz za': 'Vendes pro',
    'Zadania na dziś': 'Mandata hodierna', 'Codziennie o północy pojawiają się 3 nowe zamówienia. Niezrobione przepadają o północy. Nowe zadania za': 'Cotidie media nocte tria nova mandata veniunt. Infecta media nocte pereunt. Nova mandata post',
    'Oddaj': 'Trade', 'nagroda': 'praemium', 'Zrobione ✓': 'Factum ✓', 'oddane': 'tradita', 'Wszystkie dzisiejsze zadania zrobione!': 'Omnia mandata hodierna facta!',
    'Nowe pojawią się o północy.': 'Nova media nocte venient.', 'Twoja farma': 'Villa tua', 'Poziom:': 'Gradus:', 'Zebrane plony:': 'Fructus collecti:', 'Zarobione łącznie:': 'Lucrum totum:',
    'Dom:': 'Domus:', '— najwspanialszy na wsi!': '— splendidissima in pago!', 'Wkrótce odblokujesz:': 'Mox recludes:', 'Zacznij od nowa': 'Incipe denuo',
    'Zacząć od nowa?': 'Denuone incipere?', 'Stracisz całą farmę.': 'Totam villam amittes.', 'Tak, od nowa': 'Ita, denuo', 'Anuluj': 'Omitte',
    'Witaj na farmie, farmerze!': 'Salve in villa, agricola!',
    'Dziadek zostawił Ci zarośnięte pole i starą ruinę. Odbuduj dom, a potem rozbudowuj go w willę, pałac i zamek. Płacisz juleczkami (Jl).': 'Avus tibi agrum incultum et veterem ruinam reliquit. Domum refice, deinde eam in villam, palatium et castellum amplifica. Iuliolis (Jl) solvis.',
    'Motyką zaorz trawę, a potem posiej nasiona.': 'Ligone herbam ara, deinde semina sere.', 'Podlej konewką. Od tej chwili roślina rośnie naprawdę: rzodkiewka 30 s, dynia 45 min.': 'Nassiterna riga. Ex eo tempore planta vere crescit: raphanus 30 s, cucurbita 45 min.',
    'Za sianie, zbiory i sprzedaż dostajesz XP. Nowe poziomy odblokowują rośliny, zwierzęta i maszyny.': 'Pro satione, messe et venditione XP accipis. Novi gradus plantas, animalia et machinas recludunt.',
    'Energia odnawia się sama: 1 punkt co 15 s.': 'Vires sponte renovantur: unum punctum quaque 15 s.',
    'Uważaj: roślina niepodlana albo niezebrana przez 3 dni zwiędnie, a zwierzę niekarmione przez miesiąc ucieknie.': 'Cave: planta per 3 dies non rigata aut non messa marcescet, et animal per mensem non pastum aufugiet.',
    'Do roboty!': 'Ad opus!', 'Super!': 'Optime!', 'Hura!': 'Io!', 'Rozumiem': 'Intellego', 'Brawo, farmerze! Odblokowano:': 'Euge, agricola! Reclusa sunt:',
    'Brawo, farmerze! Zdobywaj dalej XP, a odblokujesz kolejne rzeczy.': 'Euge, agricola! Collige plus XP, et alia recludes.',
    'Ojej, farmerze!': 'Eheu, agricola!', 'W spichlerzu zepsuło się jedzenie, bo nikt go nie sprzedał ani nie przerobił:': 'In horreo cibus corruptus est, quia nemo eum vendidit nec confecit:',
    'Z farmy uciekło zwierzę, bo nikt go nie karmił przez miesiąc:': 'E villa animal aufugit, quia nemo id per mensem pavit:', 'Z farmy uciekły zwierzęta, bo nikt ich nie karmił przez miesiąc:': 'E villa animalia aufugerunt, quia nemo ea per mensem pavit:',
    'Zapis zawiera całą farmę: poziom': 'Hoc exemplar totam villam continet: gradus', ', dom:': ', domus:', '. Zapisz go do pliku albo skopiuj kod, a na innym urządzeniu kliknij': '. Serva id in fasciculum aut codicem exscribe, et in alia machina tange',
    'Zapisz do pliku': 'Serva in fasciculum', 'Kopiuj kod': 'Exscribe codicem', 'Zamknij': 'Claude', 'Wczytaj': 'Revoca', 'Wybierz plik zapisu': 'Elige fasciculum',
    'Wybierz plik zapisu albo wklej skopiowany kod. Wczytany zapis zastąpi farmę na tym urządzeniu.': 'Elige fasciculum aut codicem exscriptum insere. Exemplar revocatum villam in hac machina substituet.',
    'albo wklej kod:': 'aut codicem insere:', 'To nie wygląda na zapis farmy. Sprawdź, czy skopiowałeś cały kod.': 'Hoc non videtur exemplar villae. Inspice, num totum codicem exscripseris.',
    'Znaleziono zapis:': 'Exemplar inventum:', 'Tak, wczytaj ten zapis': 'Ita, hoc exemplar revoca', 'Wczytano zapis farmy ✔': 'Exemplar villae revocatum ✔',
    'Plik zapisany (zwykle w folderze Pobrane). Wyślij go sobie na drugie urządzenie albo skopiuj kod.': 'Fasciculus servatus (plerumque in folle «Downloads»). Mitte eum tibi in aliam machinam aut codicem exscribe.',
    'Ta przeglądarka nie zapisuje plików — skopiuj kod.': 'Hic navigatrum fasciculos non servat — codicem exscribe.', 'Kod skopiowany ✔': 'Codex exscriptus ✔',
    'Kod skopiowany ✔ Wklej go np. w wiadomości do siebie, a na drugim urządzeniu w 📂 Wczytaj grę.': 'Codex exscriptus ✔ Insere eum e.g. in nuntium tibi ipsi, et in altera machina in 📂 Revoca ludum.',
    'Zaznacz kod w polu i skopiuj go ręcznie.': 'Signa codicem in campo et manu exscribe.',
    'Brak energii, farmerze — odnowi się za': 'Vires desunt, agricola — renovabuntur post', 'Coś się zepsuło, zwiędło albo uciekło — sprawdź farmę': 'Aliquid corruptum est, marcuit aut aufugit — inspice villam',
    'Grządka oczyszczona': 'Areola purgata', 'Kup nasiona w sklepie': 'Eme semina in taberna', 'Mniam! · +1 XP': 'Suave! · +1 XP', 'Najpierw zaoraj motyką': 'Primum ligone ara',
    'Nie udało się otworzyć widoku 3D': 'Conspectus 3D aperiri non potuit', 'Podlane — zaczyna rosnąć!': 'Rigatum — crescere incipit!', 'Podlej konewką, żeby zaczęło rosnąć': 'Nassiterna riga, ut crescere incipiat',
    'Sad powiększony · +20 XP': 'Pomarium amplificatum · +20 XP', 'Sad założony! Posadź pierwsze drzewko · +15 XP': 'Pomarium conditum! Planta primam arbusculam · +15 XP',
    'Ta roślina zwiędła, farmerze — oczyść grządkę motyką': 'Haec planta marcuit, agricola — purga areolam ligone', 'Ulepszenie kupione · +10 XP': 'Instrumentum emptum · +10 XP',
    'Za mało Juleczek na ten strój': 'Iuliolae ad hanc vestem desunt', 'Za mało Juleczek': 'Iuliolae desunt', 'Tu już coś posiano': 'Hic iam aliquid satum est', 'Już zaorane': 'Iam aratum est',
    'Najpierw posiej nasiona, potem podlej': 'Primum semina sere, deinde riga', 'Zobacz farmę w 3D': 'Vide villam in 3D', 'Świąteczna muzyka': 'Musica Natalicia',
    'zarośnięta ruina po dziadku': 'ruina inculta ab avo relicta', 'Farma Julii w 3D': 'Villa Iuliae in 3D', 'Podejdź do farmerki': 'Accede ad agricolam', 'Kaczuchy': 'Saltatio anaticula', 'Pajacyki': 'Saltus histrionici', 'Balet': 'Ballatio', 'Tańcz': 'Salta', 'Taniec': 'Saltatio', 'Odgłosy': 'Soni', 'Muzyka': 'Musica',
    'Zamknij widok 3D': 'Claude conspectum 3D', 'Zmień strój': 'Muta vestem', 'Zmień strój farmerki': 'Muta vestem agricolae',
    'Przeciągnij, żeby obracać · dwa palce lub kółko myszy: przybliż · stuknij coś, żeby zobaczyć nazwę': 'Trahe ut vertas · duo digiti aut rota muris: appropinqua · tange aliquid ut nomen videas',
    'To urządzenie nie obsługuje grafiki 3D.': 'Hoc instrumentum graphicam 3D non sustinet.', 'Kup nowe stroje w garderobie (Sklep)': 'Eme novas vestes in vestiario (Taberna)',
    'pracuje': 'laborat', 'gotowe do odebrania!': 'paratum ad accipiendum!', 'gotowe do zbioru!': 'maturum ad messem!', 'gotowa do zbioru': 'matura ad messem', 'trzeba podlać': 'rigare oportet',
    'zwiędła': 'marcuit', 'zwiędła, oczyść motyką': 'marcuit, purga ligone', 'głodna': 'esurit', 'głodny': 'esurit', 'najedzona': 'satiata', 'produkt gotowy!': 'productum paratum!',
    'rośnie': 'crescit', 'trawa': 'herba', 'zaorana ziemia': 'terra arata', 'Rośnie ·': 'Crescit ·', 'Owoce za': 'Fructus post', 'Wszystkie': 'Omnia',
    'nie psuje się': 'non corrumpitur', '· nie psuje się': '· non corrumpitur', '· świeże jeszcze': '· recens adhuc', '(reszta później)': '(reliqua postea)',
    '⚠️ zepsuje się za': '⚠️ corrumpetur post', 'potrzebuje': 'eget',
    // opisy maszyn i domów
    'Miele pszenicę na mąkę. Mąka przyda się w piecu i w pracowni słodkości.': 'Triticum in farinam molit. Farina in furno et in officina dulciaria usui erit.',
    'Gotuje soki, frytki, przeciery, dżemy i zupy z Twoich warzyw i owoców.': 'Sucos, frixa, pulpas, condituras et iura ex holeribus fructibusque tuis coquit.',
    'Przędzie wełnę od owiec na kolorową włóczkę.': 'Lanam ovium in filum coloratum net.', 'Piecze chleb z mąki i ciasto z mąki, jajek i truskawek.': 'Panem ex farina et placentam ex farina, ovis fragisque coquit.',
    'Ubija mleko od krowy na masło.': 'Lac vaccae in butyrum agitat.', 'Robi dojrzewający ser z mleka.': 'Caseum maturum ex lacte facit.', 'Tłoczy złoty olej z nasion słonecznika.': 'Oleum aureum ex seminibus helianthi premit.', 'Tłoczy złoty olej z nasion słonecznika i rzepaku.': 'Oleum aureum ex seminibus helianthi et napi premit.',
    'Piecze pierniki z miodem i robi pralinki z trufli.': 'Crustula mellita coquit et bellaria ex tuberibus facit.', 'Robi wino z winogron. To najdroższy przetwór na farmie.': 'Vinum ex uvis facit. Haec est pretiosissima conditura in villa.',
    'Kisi ogórki i kapustę. Kiszonki nigdy się nie psują!': 'Cucumeres et brassicam condit. Condita numquam corrumpuntur!', 'Wyciska soki, nektary i kompoty z owoców z sadu.': 'Sucos, nectaria et composita ex fructibus pomarii exprimit.',
    'Układa piękne bukiety i wianki z Twoich kwiatów. Bukiety są warte dużo więcej niż kwiaty.': 'Pulchros fasciculos et corollas ex floribus tuis componit. Fasciculi multo pluris valent quam flores.',
    'Stary dom dziadka znów nadaje się do mieszkania.': 'Vetus domus avi iterum habitari potest.', 'Przestronny dom z balkonem i drugim piętrem.': 'Domus spatiosa cum maeniano et altera contignatione.',
    'Biała willa z kolumnami i basenem.': 'Villa alba cum columnis et piscina.', 'Okazały pałac ze złotą kopułą.': 'Palatium magnificum cum tholo aureo.',
    'Kamienny zamek z wieżami. Największe marzenie każdego farmera!': 'Castellum lapideum cum turribus. Maximum somnium cuiusque agricolae!',
    // logowanie w chmurze
    '☁️ Zaloguj': '☁️ Inscribe te', '☁️ Zalogowano': '☁️ Inscriptus', '☁️ Zapisano': '☁️ Servatum', '☁️ Zapisuję…': '☁️ Servo…', '⚠️ Błąd zapisu': '⚠️ Error servandi', '⚠️ Za duży zapis': '⚠️ Exemplar nimis magnum',
    'Zaloguj przez Google': 'Inscribe te per Google', 'Wyloguj': 'Exscribe te', 'Zalogowano jako': 'Inscriptus ut', 'brak połączenia': 'nexus deest',
    'Zaloguj się kontem Google, a gry będą się same zapisywać i wczytywać na każdym urządzeniu, na którym się zalogujesz.': 'Inscribe te ratione Google, et ludi sponte servabuntur et revocabuntur in omni machina, in qua te inscripseris.',
    'Gry na tej stronie zapisują się same w chmurze.': 'Ludi huius paginae sponte in nube servantur.', 'Ta gra zapisuje się sama w chmurze.': 'Hic ludus sponte in nube servatur.',
    'Wczytano zmiany z innego urządzenia ☁️': 'Mutationes ex alia machina revocatae ☁️', 'Wylogowano. Gra zapisuje się teraz tylko na tym urządzeniu.': 'Exscriptus es. Ludus nunc tantum in hac machina servatur.',
    'Który zapis zachować?': 'Utrum exemplar servare vis?', 'Na Twoim koncie jest już zapis tej gry, a na tym urządzeniu jest inny.': 'In ratione tua iam est exemplar huius ludi, in hac machina vero aliud.',
    'Drugi zapis zostanie zastąpiony.': 'Alterum exemplar substituetur.', '☁️ Zapis z konta': '☁️ Exemplar rationis', '📱 Zapis z tego urządzenia': '📱 Exemplar huius machinae',
    'Zbierz': 'Collige', 'Większy sad (8 drzew)': 'Pomarium maius (VIII arbores)',
    'Polski': 'Polski'
  };
  const has = Object.prototype.hasOwnProperty, D = {};
  const lowFirst = s => s.charAt(0).toLowerCase() + s.slice(1);
  for (const [k, v] of Object.entries(N)) { D[k] = v; if (!has.call(D, lowFirst(k))) D[lowFirst(k)] = lowFirst(v); if (!has.call(D, k.toLowerCase())) D[k.toLowerCase()] = v.toLowerCase(); }
  for (const [k, v] of Object.entries(X)) D[k] = v;
  const nm = s => has.call(D, s) ? D[s] : s;
  const list = s => s.split(' + ').map(p => { const m = p.match(/^(\d+)× (.+)$/); return m ? m[1] + '× ' + nm(m[2]) : nm(p); }).join(' + ');
  const T = s => tr(s);
  // ---------- wzorce zdań z liczbami ----------
  const P = [
    [/^(.+) — uciekł! Złap go w zoo \(w widoku 2D\)$/, m => `${nm(m[1])} — fugit! Cape eum in vivario (in conspectu 2D)`], [/^(.+) — najedzony, goście kupują bilety$/, m => `${nm(m[1])} — satur, hospites tesseras emunt`], [/^(.+) — głodny! Nakarm go w zoo$/, m => `${nm(m[1])} — esurit! Ciba eum in vivario`],
    [/^🦝 Mini zoo · (\d+)\/(\d+)$/, m => `🦝 Vivarium parvum · ${m[1]}/${m[2]}`], [/^Zbierz bilety \+(.+)$/, m => `Collige tesseras +${m[1]}`], [/^Mocne ogrodzenie zoo (.+)$/, m => `Saepes firma vivarii ${m[1]}`],
    [/^Bilety: (.+) dziennie\. Zje:$/, m => `Tesserae: ${m[1]} in diem. Edit:`], [/^Złap (.+)$/, m => `Cape ${m[1]}`], [/^Bilety \+(.+)$/, m => `Tesserae +${m[1]}`],
    [/^(.+) zamieszkał w zoo! \+(\d+) XP$/, m => `${nm(m[1])} in vivario habitat! +${m[2]} XP`], [/^(.+): mniam! Goście już kupują bilety\. \+(\d+) XP$/, m => `${nm(m[1])}: iam satur! Hospites tesseras emunt. +${m[2]} XP`],
    [/^Bilety z zoo: \+(.+)$/, m => `Tesserae vivarii: +${m[1]}`], [/^(.+) złapany i wraca do zoo\. Nakarm go dziś!$/, m => `${nm(m[1])} captus in vivarium redit. Ciba eum hodie!`],
    [/^(.+) uciekł z głodu! Złap go w zoo w ciągu (\d+) dni\.$/, m => `${nm(m[1])} fame fugit! Cape eum in vivario intra ${m[2]} dies.`], [/^(.+) uciekł przez dziurę w płocie! Złap go w zoo w ciągu (\d+) dni\.$/, m => `${nm(m[1])} per foramen saepis fugit! Cape eum intra ${m[2]} dies.`],
    [/^(.+) uciekł na dobre\. Możesz kupić nowego\.$/, m => `${nm(m[1])} in perpetuum fugit. Novum emere potes.`], [/^Nowe zwierzę w zoo: (.+)$/, m => `Novum animal in vivario: ${nm(m[1])}`],
    [/^Mini zoo! Przesuń obrazek farmy w lewo\. Pierwsze zwierzę: (.+)$/, m => `Vivarium parvum! Imaginem villae sinistrorsum trahe. Primum animal: ${nm(m[1])}`],
    [/^potem co (.+?) daje (\d+)× (.+?) \((.+?) \/ szt\.\) · \+(\d+) XP$/, m => `deinde quaque ${m[1]} dat ${m[2]}× ${nm(m[3])} (${m[4]} / frustum) · +${m[5]} XP`],
    [/^(.+) · rośnie (.+)$/, m => `${nm(m[1])} · crescit ${m[2]}`],
    [/^sprzedaż (.+) · \+(\d+) XP za zbiór · masz (\d+)$/, m => `pretium ${m[1]} · +${m[2]} XP pro messe · habes ${m[3]}`],
    [/^Wszystkie ×(\d+)$/, m => `Omnia ×${m[1]}`],
    [/^(.+?) \/ szt\.(.*)$/, m => `${m[1]} / frustum${m[2].replace(' · nie psuje się', ' · non corrumpitur').replace(' · świeże jeszcze', ' · recens adhuc')}`],
    [/^\((\d+) szt\.\)(.*)$/, m => `(${m[1]} frust.)${m[2].replace('(reszta później)', '(reliqua postea)')}`],
    [/^⚠️ (\d+) szt\. zepsuje się za$/, m => `⚠️ ${m[1]} frust. corrumpentur post`],
    [/^Kup: (.+?) (\d[\d\s ]* Jl)$/, m => `Eme: ${nm(m[1])} ${m[2]}`],
    [/^Kup strój: (.+)$/, m => `Eme vestem: ${nm(m[1])}`], [/^Załóż strój: (.+)$/, m => `Indue vestem: ${nm(m[1])}`],
    [/^Kup: (.+)$/, m => `Eme: ${nm(m[1])}`], [/^Kup (\d.*)$/, m => `Eme ${m[1]}`], [/^Posadź (\d.*)$/, m => `Planta ${m[1]}`],
    [/^(.+) rośnie$/, m => `${nm(m[1])} crescit`],
    [/^(.+) — rośnie \((\d+)%\)$/, m => `${nm(m[1])} — crescit (${m[2]}%)`],
    [/^(.+) — owoce za (.+)$/, m => `${nm(m[1])} — fructus post ${m[2]}`],
    [/^(.+) — gotowe (\d+)× (.+)!$/, m => `${nm(m[1])} — parata ${m[2]}× ${nm(m[3])}!`],
    [/^Miejsca: (.+)$/, m => `Loca: ${m[1]}`], [/^Miejsce na (\d+) drzewa owocowe$/, m => `Locus pro ${m[1]} arboribus fructiferis`],
    [/^Miejsce na (\d+) drzew zamiast (\d+)$/, m => `Locus pro ${m[1]} arboribus, non ${m[2]}`],
    [/^(.+?): zjada 1× (.+?) \((.+?)\), po (.+?) daje 1× (.+?) wart (.+?)\. \+(\d+) XP$/, m => `${nm(m[1])}: edit 1× ${nm(m[2])} (${m[3]}), post ${m[4]} dat 1× ${nm(m[5])} pretii ${m[6]}. +${m[7]} XP`],
    [/^Nie karmion[ay] od (\d+) dni — ucieknie za (.+)!$/, m => `Non pasta per ${m[1]} dies — aufugiet post ${m[2]}!`],
    [/^Z: (.+) \(warte (.+?)\) robi 1× (.+) w (.+)\.$/, m => `Ex: ${list(m[1])} (pretium ${m[2]}) fit 1× ${nm(m[3])} intra ${m[4]}.`],
    [/^Energia (\d+)\/(\d+)( · \+1 za)?$/, m => `Vires ${m[1]}/${m[2]}${m[3] ? ' · +1 post' : ''}`],
    [/^Poziom (\d+) · (.+) XP$/, m => `Gradus ${m[1]} · ${m[2]} XP`], [/^Poziom (\d+)!$/, m => `Gradus ${m[1]}!`],
    [/^Sprzedaj wszystko · (.+)$/, m => `Vende omnia · ${m[1]}`], [/^Sprzedano za (.+) · \+(\d+) XP$/, m => `Venditum pro ${m[1]} · +${m[2]} XP`],
    [/^masz (\d+) z (\d+)$/, m => `habes ${m[1]} ex ${m[2]}`], [/^\(masz (\d+)\)$/, m => `(habes ${m[1]})`],
    [/^od poziomu (\d+)$/, m => `a gradu ${m[1]}`], [/^zysk (.+)$/, m => `lucrum ${m[1]}`],
    [/^Zbierz wszystko, co dojrzało \((\d+)\)$/, m => `Collige omnia matura (${m[1]})`],
    [/^Zebrano (\d+) plonów · \+(\d+) XP$/, m => `Collecti fructus: ${m[1]} · +${m[2]} XP`],
    [/^Zebrano (\d+) owoców z (\d+) (drzewa|drzew)$/, m => `Collecti fructus: ${m[1]} ex arboribus: ${m[2]}`],
    [/^Odebrano (\d+), nakarmiono (\d+)$/, m => `Accepta: ${m[1]}, pasta: ${m[2]}`],
    [/^(.+): jeszcze (.+), potem zbierz w ciągu 3 dni$/, m => `${nm(m[1])}: adhuc ${m[2]}, deinde collige intra 3 dies`],
    [/^(.+?) \+(\d+)( — podwójny plon!)? · \+(\d+) XP$/, m => `${nm(m[1])} +${m[2]}${m[3] ? ' — messis duplex!' : ''} · +${m[4]} XP`],
    [/^\+(\d+) (.+?) · \+(\d+) XP$/, m => `+${m[1]} ${nm(m[2])} · +${m[3]} XP`],
    [/^Witaj, (.+)! · \+(\d+) XP$/, m => `Salve, ${m[1]}! · +${m[2]} XP`],
    [/^Uwaga! W ciągu doby zepsuje się: (.+) — sprzedaj albo przerób!$/, m => `Cave! Intra diem corrumpentur: ${m[1].split(', ').map(p => { const q = p.match(/^(\d+)× (.+)$/); return q ? q[1] + '× ' + nm(q[2]) : nm(p); }).join(', ')} — vende aut confice!`],
    [/^(.*?) ?Premia \+5% do cen sprzedaży\.(?: Potem: (.+)\.)?$/, m => `${m[1] ? T(m[1]) + ' ' : ''}Praemium +5% ad pretia.${m[2] ? ' Deinde: ' + m[2].split(' → ').map(nm).join(' → ') + '.' : ''}`],
    [/^premia \+(\d+)% do wszystkich cen sprzedaży$/, m => `praemium +${m[1]}% ad omnia pretia`],
    [/^· następny: (.+)$/, m => `· proxima: ${nm(m[1])}`],
    [/^Gratulacje, farmerze! (.+) Od teraz sprzedajesz wszystko o (\d+)% drożej\.( Zostałeś panem zamku!)?$/, m => `Gratulamur, agricola! ${T(m[1])} Ab hoc tempore omnia ${m[2]}% carius vendis.${m[3] ? ' Dominus castelli factus es!' : ''}`],
    [/^Wszystkie zadania na dziś zrobione! (.+)$/, m => `Omnia mandata hodierna facta! ${m[1]}`],
    [/^(.+) dziękuje, farmerze! (.+)$/, m => `${nm(m[1])} tibi gratias agit, agricola! ${m[2]}`],
    [/^(\d+) (roślina zwiędła|rośliny zwiędły|roślin zwiędło), bo przez 3 dni nikt (jej|ich) nie podlał ani nie zebrał\. Oczyść grządki motyką\.$/, m => `${m[1]} ${m[1] === '1' ? 'planta marcuit, quia eam' : 'plantae marcuerunt, quia eas'} per 3 dies nemo rigavit nec messuit. Purga areolas ligone.`],
    [/^poz\. (\d+): (.+)$/, m => `grad. ${m[1]}: ${T(m[2])}`],
    [/^Start: (.+) — gotowe za (.+)$/, m => `Initium: ${nm(m[1])} — paratum post ${m[2]}`],
    [/^Kupiono: (.+) · \+5 XP — zobacz w widoku 3D!$/, m => `Emptum: ${nm(m[1])} · +5 XP — vide in conspectu 3D!`],
    [/^Gotowe: (\d+)× (.+)!$/, m => `Parata: ${m[1]}× ${nm(m[2])}!`], [/^Gotowe: (.+)!$/, m => `Paratum: ${nm(m[1])}!`],
    [/^Sad owocowy z pierwszym drzewkiem: (.+)$/, m => `Pomarium cum prima arbuscula: ${nm(m[1])}`],
    [/^Strój: (.+)$/, m => `Vestis: ${nm(m[1])}`],
    [/^Taniec: (.+)$/, m => `Saltatio: ${nm(m[1])}`],
    [/^(.+) \((.+)\)$/, m => `${T(m[1])} (${nm(m[2])})`],
    [/^(\d+)× (.+)$/, m => `${m[1]}× ${nm(m[2])}`], [/^(.+) ×(\d+)$/, m => `${nm(m[1])} ×${m[2]}`]
  ];
  // prefiksy przed dwukropkiem
  const PRE = { 'Nowa roślina': 'Nova planta', 'Nowe drzewko': 'Nova arbuscula', 'Nowy kwiat': 'Novus flos', 'Nowy przepis': 'Nova ratio', 'Nowy strój': 'Nova vestis', 'Rozbuduj': 'Amplifica',
    'Teraz': 'Nunc', 'Wycięto': 'Caesa', 'Posadzono': 'Plantata', 'Posiano': 'Satum', 'Kupiono': 'Emptum', 'Kupiono strój': 'Vestis empta', 'Zbudowano': 'Aedificatum', 'Maszyna': 'Machina',
    'Ulepszenie': 'Instrumentum', 'Rozbudowa domu': 'Amplificatio domus', 'Dom': 'Domus', 'Robi': 'Facit' };
  let depth = 0;
  function tr(s) {
    if (!s) return s;
    const m0 = s.match(/^(\s*)([\s\S]*?)(\s*)$/), core = m0[2];
    if (!core || !/[A-Za-zÀ-žĄ-ż]/.test(core)) return s;
    const out = core2(core);
    return out === core ? s : m0[1] + out + m0[3];
  }
  function core2(c) {
    if (has.call(D, c)) return D[c];
    if (depth > 6) return c;
    depth++;
    try {
      for (const [re, f] of P) { const m = c.match(re); if (m) { const r = f(m); if (r !== c) return r; } }
      const ci = c.indexOf(': ');
      if (ci > 0 && has.call(PRE, c.slice(0, ci))) return PRE[c.slice(0, ci)] + ': ' + core2(c.slice(ci + 2));
      for (const sep of [' · ', ' — ', ': ', ', ', ' → ']) if (c.includes(sep)) { const parts = c.split(sep), t = parts.map(core2); if (t.some((x, i) => x !== parts[i])) return t.join(sep); }
      return c;
    } finally { depth--; }
  }
  // ---------- tłumaczenie strony na żywo ----------
  const done = new WeakMap(), ATTR = ['aria-label', 'title', 'placeholder'];
  const skip = n => n && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.nodeName);
  function walk(n) {
    if (n.nodeType === 3) { if (skip(n.parentNode)) return; const v = n.nodeValue; if (done.get(n) === v) return; const t = tr(v); if (t !== v) n.nodeValue = t; done.set(n, n.nodeValue); return; }
    if (n.nodeType !== 1 || skip(n)) return;
    for (const a of ATTR) { const v = n.getAttribute(a); if (v) { const t = tr(v); if (t !== v) n.setAttribute(a, t); } }
    for (let c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function start() {
    document.documentElement.lang = 'la';
    document.title = tr(document.title);
    walk(document.body);
    new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') walk(m.target); else if (m.type === 'attributes') { const v = m.target.getAttribute(m.attributeName); if (v) { const t = tr(v); if (t !== v) m.target.setAttribute(m.attributeName, t); } } else m.addedNodes.forEach(walk); } })
      .observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTR });
  }
  window.LINGUA = { tr, nm, start };
})();
