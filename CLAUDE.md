# keytofocus-media – rolki Instagram @key.to.focus

Repo z silnikiem animacji, muzyką i gotowymi rolkami dla Key to Focus. Zaplanowane zadania Claude robią tu rolki i publikują je przez Metricool. Wszystko w tym repo jest publiczne: żadnych sekretów, tokenów ani kodu aplikacji.

## Cel i odbiorca
- **Cel od 11.12.2026 (Dawid): skłonić do zainstalowania i używania Key to Focus.** Rekrutacja testerów zakończona – nigdzie nie piszemy „Szukam testerów” ani „testy są bezpłatne”. Aplikacja wychodzi w Google Play jako płatna (7 dni za darmo, potem subskrypcja roczna albo zakup na zawsze). Tylko ruch organiczny, bez reklam. Mamy zachęcać, nie zniechęcać.
- Odbiorca: Polacy, którzy odruchowo sięgają po telefon. Język polski, naturalny, konkretny.

## Kierunek v2 (ankieta Dawida, 18.11.2026) – OBOWIĄZUJE
Powód zmiany: rolki 15–16.11 były tym samym szablonem z podmienionym tekstem („licznik ×18 → zegar → przycisk w klucz → odmowa → puenta”), wymuszony humor, bez emocji. Tego nie powtarzamy.
- Inspiracja: konto dr Asi Wojsiat (neurobiolożka, @drjoanwojsiat) – spokój, rzetelność, jednolitość. Nie kopiujemy jej treści ani wyglądu, bierzemy spokojny, ludzki, naukowy ton.
- Ton: szczery i ludzki, spokojny i estetyczny, edukacyjny; humor tylko naturalny, sytuacyjny – nigdy puenta na siłę.
- Bohater: postać ze **stałej obsady** (sekcja niżej) w codziennej sytuacji widza; fizyczny klucz jako przyjemny gadżet (dotyk, dźwięk, satysfakcja).
- Stałe (jednolitość): wyłącznie paleta ciemna zieleń + mięta (#3CFFB0, szałwia #96D6BC, tło #05120D) i spokojny rytm. Wszystko inne (format, kompozycja, historia) zmienia się z rolki na rolkę – różnorodność 7/10.
- Rotacja formatów – nigdy ten sam dwa razy z rzędu, w każdych 4 kolejnych rolkach min. 3 różne:
  A) spokojna animacja-wyjaśnienie (diagram, jedna myśl, źródło),
  B) mem / POV (jedna sytuacja, 1–3 plansze, ludzki żart),
  C) ilustrowana mini-scenka (postać, mieszkanie, krótka historia),
  D) pokaz aplikacji krok po kroku (prawdziwe ekrany i klucz – z materiałów Dawida).
- Długość zależy od pomysłu (ok. 7–25 s). Lepiej krótko i spokojnie niż długo i gęsto.
- Edukacja tylko ze źródłem: nazwisko badacza / książka na ekranie lub w opisie. Bez statystyk bez źródła.
- Wzorzec stylu v2: `reels/2026-11-18-petla-nawyku/` (paleta, fonty Manrope + JetBrains Mono, łagodne przejścia, plansza końcowa, spokojny dźwięk). Z niego bierzesz WYŁĄCZNIE narzędzia stylu i planszę końcową. **Sceny, kompozycję i dźwiękowy motyw piszesz za każdym razem od nowa.** Kopiowanie scen z poprzedniej rolki = błąd.
- Zakazane efekty: glitch, RGB split, trzęsienie ekranu, błyski, licznik ×N, eksplodujący zegar, neonowy fiolet/czerwień, gęsty HUD.
- Co zadziałało – „Maszt Odyseusza” 25.11 (Dawid: „naprawdę w punkt”, 24.11):
  - Format A zbudowany na znanej historii (Odyseusz i syreny), a nie na suchym diagramie. Mit niesie emocję, a źródło (Homer + J. Elster) daje rzetelność.
  - Ludzkie hasło na klatce 0, w którym widz rozpoznaje siebie: „Odyseusz też nie ufał sobie.” Do tego mała etykieta źródła nad hasłem.
  - Jedna myśl prowadzona obrazem: morze → maszt → oś „spokój → pokusa” → dzisiejsza półka z kluczem. Nawiązanie do początku (statek za oknem) spina całość.
  - Jeden cichy żart na końcu, który wynika z historii: „Lina opcjonalna.”
  - Dźwięk opowiada razem z obrazem: fale, wiosła, pieśń syren dopiero po zawiązaniu liny.
- **Test jakości – zanim zaczniesz rysować i po renderze** (lekcja „Pasta pilnuje” 30.11, Dawid: słaba). Rolka przechodzi tylko, jeśli na każde pytanie odpowiedź brzmi TAK; jeśli nie – zmień pomysł, nie łataj:
  1. Czy jest człowiek (albo postać) z zamiarem, a nie tylko przedmiot lub sceneria? Przedmiot nie może być bohaterem – nie ma myśli ani emocji, więc „POV: jesteś pastą/kluczem/telefonem” odpada.
  2. Czy coś się zmienia co 3–5 s (miejsce, kadr, stan, decyzja)? Ta sama nieruchoma scena dłużej niż ~5 s = nuda.
  3. Czy puenta wynika sama z sytuacji i jest zrozumiała bez dopowiadania? Jeśli trzeba ją tłumaczyć albo brzmi jak dopisany morał („wychodzi z umytymi zębami”) – odpada.
  4. **Czy aplikacja jest punktem zwrotnym historii?** (Dawid 11.12: „dramat, nie ma nic o aplikacji” o „To się ponudź”.) Bez blokady i klucza ta historia by się nie wydarzyła. Na ekranie, nie tylko w opisie, widać co najmniej 2 s: zablokowaną aplikację (najlepiej prawdziwy ekran blokady z `engine/screens/pl/02-ekran-blokady.png` w ramce telefonu) i klucz w innym miejscu (tag, kod na książce, wydruk QR) – a potem, co postać robi zamiast scrollowania. Widz ma zrozumieć, co robi aplikacja, bez czytania opisu. Ale nie reklama: jeden taki moment w służbie historii, bez wycieczki po funkcjach.
  5. Czy długość pasuje do pomysłu? Jedna sytuacja/żart (B): 7–12 s. Historia z rozwojem (A, C): do ~22 s. Słaby pomysł nie robi się lepszy od rozciągania.
  6. Plansza końcowa: cała widoczna w ≤ 0,6 s i trwa 2–2,5 s, bez pustych klatek z pojedynczym napisem.
  - Po renderze obejrzyj 8–10 klatek z całej długości i zapisz w commicie 1 zdanie krytyki: co jest najsłabsze. Jeśli to któryś z punktów 1–6 – popraw przed publikacją.
- **Kierunek: dalej eksperymentuj** (Dawid, 24.11). Powyższa lista to wskazówki, nie szablon. Nie rób z każdej rolki mitu ani tej samej struktury. Szukaj nowych źródeł historii (eksperyment, anegdota, codzienna scenka, obserwacja), nowych kompozycji i nowych dźwięków. Więcej prób daje większą szansę, że coś siądzie. Wynik każdej próby wpisuj do tabeli lekcji.
- Zatwierdzanie: pierwsze 3 rolki w nowym stylu Dawid zatwierdza przed publikacją (zadanie w panelu z linkiem do pliku; publikacja dopiero po jego „OK” w zakładce DLA CLAUDE). Potem publikacja automatyczna. Rytm: 3 rolki tygodniowo.
- Zatwierdzone przez Dawida w nowym stylu: 3/3 (Pętla nawyku 18.11 – format A, canvas; Po klucz 21.11 – format B, HyperFrames; Klucz ma Ola 23.11 – format C, HyperFrames, v2 z poprawioną ręką). Od teraz publikacja automatyczna.
- Silniki: canvas (`reels/2026-11-18-petla-nawyku/reel.mjs`) albo HyperFrames (HTML/CSS/GSAP → wideo; wzorzec techniczny `reels/2026-11-21-po-klucz/`). HyperFrames działa w chmurze: `export HYPERFRAMES_BROWSER_PATH=/usr/bin/google-chrome`, GSAP i fonty lokalnie w `assets/` (bez CDN), `npx --yes hyperframes@0.8.157 check`, potem `render -o video_noaudio.mp4 -q delivery` (~50 s na 15 s filmu); klatki kontrolne wyciągasz ffmpegiem z renderu. Ostrzeżenia `nested_structure_needs_subcomposition` są niegroźne; cutmate (github.com/wisniewskib/cutmate) to montaż nagrań z mówieniem do kamery – przyda się, jeśli Dawid zacznie nagrywać siebie.
- Materiał od Dawida: ok. 15 min nagrań tygodniowo (telefon, klucz, ręka, bez twarzy) – patrz lista ujęć w `NAGRANIA.md`.

## Stała obsada (decyzja Dawida 3–4.12.2026) – OBOWIĄZUJE od rolki 7.12
Cel: powtarzalne postacie, z którymi widz się utożsamia i które rozpoznaje jak bohaterów serialu (wzór: konta, gdzie ta sama postać wraca w każdej rolce).
- **Trzy osobne postacie, niepowiązane ze sobą.** Nigdy nie występują razem, nie są rodziną, parą ani znajomymi. W rolce gra jedna z nich.
  - **ON** (ok. 30 lat): rozczochrane włosy, zarost, bluza z kapturem. Świat: kawalerka – biurko do pracy z domu, kanapa wieczorem, łóżko o 1:00, kuchnia.
  - **ONA** (ok. 25 lat): jaśniejsze włosy w koku, golf, kolczyki-kółka. Świat: pokój we wspólnym mieszkaniu – nauka, ambitne plany, tramwaj, siłownia.
  - **DZIECKO** (ok. 7 lat): duża głowa, dwa sterczące kosmyki, koszulka w paski. Świat: szkoła, plac zabaw, swój pokój, nuda, z której rodzą się zabawy. **Nie ma telefonu ani tabletu.** Aplikacja wchodzi do jego historii tylko przez telefon dorosłego, którego widać poza kadrem albo częściowo (głos, ręce, telefon na stole): np. dorosły odkłada klucz do szuflady i nagle ma czas na budowanie z dzieckiem. Dorosły blokuje **swój** telefon – nigdy nie sugeruj, że aplikacja jest dla dzieci albo do kontroli rodzicielskiej. Rolka z dzieckiem bez momentu z aplikacją = błąd (lekcja 11.12).
- Bez imion na ekranie (widz ma widzieć w postaci siebie).
- **Wygląd tylko z `engine/cast/cast.mjs`** (wzór: `engine/cast/obsada.png`). `castSVG(kto, {pose, expr, seat})` zwraca SVG; pozy: stand, phone, reach, shrug, point, sit, sitphone, hold (dłonie przed sobą – talerz, kubek), call / sitcall (telefon przy uchu), sitreach (siedząc, prawa ręka w górę), draw (prawa ręka w bok na wysokości pasa – rysuje po kartonie/ścianie), book (obie dłonie szerzej przed sobą, wzrok w dół – otwarta książka, gazeta); `castHands(kto, pose)` zwraca pozycje dłoni do przyczepiania rekwizytów; miny: neutral, happy, surprised, tired, focused, sheepish, down, thinking; seat: couch | chair. Nie przerysowuj postaci, nie zmieniaj twarzy, fryzur ani ubrań. Brakującą pozę dodaj do `POSES` w cast.mjs (ten sam szkielet) i zacommituj – nie rysuj postaci od zera w rolce.
  - canvas: `const img = await loadImage(Buffer.from(castSVG(...)))`, potem `drawImage`. HyperFrames: wstaw SVG do HTML (lub zapisz jako pliki w `assets/`) i przełączaj pozy/miny opacity w czasie.
  - Ruch: oddech (skala Y 1,00–1,01), mrugnięcie (krótko mina z zamkniętymi oczami, np. happy/down), przejścia między pozami (krótkie przenikanie), przesuwanie całej postaci. Tło, meble i rekwizyty rysujesz wokół postaci w danej rolce.
- Postać duża, z przodu, w centrum, twarz czytelna: ok. 40–55% wysokości kadru (poza planszami tekstu i planszą końcową).
- Rotacja: nie ta sama postać dwa razy z rzędu; ON i ONA min. raz w każdych 6 rolkach, DZIECKO tylko wtedy, gdy jest dobry pomysł z aplikacją dorosłego (punkt wyżej). Format A może użyć postaci jako ilustracji, format D (nagrania Dawida) – bez postaci.
- Test jakości (punkt 1) jest spełniony tylko wtedy, gdy postać ma zamiar i emocję – sama obecność postaci nie wystarcza.

## Akceptacja i publikacja (zadanie zaplanowane „KTF rolka Instagram”)
- Rytm publikacji: pon 18:30, śr 19:00, pt 18:00 (Europe/Warsaw). Zadanie startuje nd–pt o 14:43.
- Nd/wt/czw = PRODUKCJA rolki na następny dzień. Pn/śr/pt = PUBLIKACJA.
- Dopóki licznik „Zatwierdzone przez Dawida” < 3/3: produkcja kończy się zadaniem w panelu `tasks/rolka-<data publikacji>` (link do MP4, opis, instrukcja). W history.json wpis ze `status: "czeka"`. Publikacja planuje post tylko, jeśli Dawid dał OK: wiadomość w zakładce DLA CLAUDE (inbox) z „OK” albo odhaczone zadanie rolki. Prośba o poprawki → poprawiasz, wypychasz, aktualizujesz zadanie, nie publikujesz. Brak odpowiedzi → nie publikujesz, zadanie dostaje priorytet „pilne”.
- Po OK: createScheduledPost, `status: "zaplanowana"` + metricool_id w history.json, licznik w tym pliku +1, zadanie w panelu `done`.
- Od 3/3: produkcja od razu planuje post na następny dzień (bez zadania w panelu), publikacja tylko sprawdza, że post jest w Metricool.

## Status wydania i wezwanie do działania – SPRAWDŹ NA STARCIE KAŻDEGO URUCHOMIENIA
**STATUS: PRZED PUBLIKACJĄ** (stan 11.12.2026: wersja płatna 1.0.0 gotowa, Google rozpatruje dostęp do produkcji i wydanie; termin nieznany, szacunek 18–25.12).
- Sprawdzenie: WebFetch `https://play.google.com/store/apps/details?id=app.keytofocus`. Zmień status na **PO PUBLIKACJI (data)** tylko wtedy, gdy strona publicznie pokazuje kartę Key to Focus (nazwa, opis, cena lub przycisk instalacji) albo gdy Dawid napisze o publikacji w panelu (DLA CLAUDE). Błąd, 404 albo „nie znaleziono” = nadal PRZED. Po zmianie: zacommituj ten plik i dodaj w panelu zadanie „Zmień link w bio na sklep Google Play”.
- **PRZED PUBLIKACJĄ:**
  - Plansza końcowa: logo, „Key to Focus”, „Wkrótce w Google Play”, „Android 8+”, „NFC albo kod kreskowy”, „link w bio” (wzór: `reels/2026-12-11-to-sie-ponudz/` v2).
  - Opis, 3. akapit: „Key to Focus już wkrótce w Google Play. Android 8+, z NFC albo bez – wtedy kluczem jest kod kreskowy z dowolnej rzeczy. Więcej: link w bio.”
  - Bez daty premiery, bez cen, bez „pobierz/zainstaluj teraz”.
- **PO PUBLIKACJI:**
  - Pierwsza rolka po publikacji = premiera: spokojnie i konkretnie, co to jest, jak zacząć (klucz z rzeczy w domu albo wydruk), 7 dni za darmo, link w bio. Bez fajerwerków i „tylko dziś”.
  - Plansza końcowa: logo, „Key to Focus”, „Już w Google Play”, „7 dni za darmo”, „link w bio”.
  - Opis, 3. akapit: „Key to Focus jest w Google Play: 7 dni za darmo, potem subskrypcja roczna albo zakup na zawsze – subskrypcję anulujesz w Google Play w każdej chwili. Android 8+, z NFC albo bez. Link w bio.” Ceny (59,99 zł rocznie, 119,99 zł na zawsze) podawaj tylko wtedy, gdy zgadzają się z kartą sklepu.
- Zawsze: bez odliczania, fałszywych promocji i straszenia („ostatnia szansa”). Aplikacja jest płatna – nigdy „darmowa” ani „bezpłatnie” (wyjątek: „7 dni za darmo”).

## Co ma skłaniać do używania (od 11.12.2026)
Widz ma po rolce pomyśleć „chcę tak mieć” i wiedzieć, jak zacząć. Test jakości nadal obowiązuje – żadnych rolek-reklam.
- **Każda rolka pokazuje aplikację w historii** (test jakości, punkt 4). Plansza końcowa i opis to za mało – „To się ponudź” (11.12) bez aplikacji w historii Dawid ocenił jako „dramat”.
- **Główny nurt (ok. 2 z 3 rolek): historia postaci z obsady, w której klucz oddaje jej kawałek życia** – wzór „Gitara w kącie” (rekord konta: 1396 wyświetleń, 30% przewinięć): sięga po telefon → blokada → klucz wisi w przedpokoju → wybiera gitarę. Puenta pokazuje zysk (pasja, rozmowa, sen, nuda, która staje się pomysłem), a nie samą walkę z telefonem.
- **Ok. 1 z 3 rolek: jedna konkretna rzecz z aplikacji pokazana jako korzyść albo odpowiedź na obawę przed zakupem.** Jedna rzecz na rolkę, w sytuacji postaci albo jako format D. Tematy:
  - „Muszę kupić tag?” – nie: kod kreskowy z rzeczy w domu albo własny kod QR do wydruku (dwie kopie, jedna zapasowa).
  - „Co, jeśli zgubię klucz?” – tag NFC / YubiKey: godzina oczekiwania i nowy klucz, bez utraty historii; kod-klucz: poczekalnia 10 min w skanerze. Wyjście jest, ale trudniejsze niż wstać po klucz.
  - Klucz zamiast PIN-u: PIN wpisujesz z pamięci w sekundę, klucz w innym pokoju daje chwilę na decyzję.
  - Odzyskany czas: porównanie z własną średnią sprzed Key to Focus (nie z innymi ludźmi), podsumowanie tygodnia w poniedziałek.
  - Klucz dnia: każde 30 minut z ochroną to ząbek, 7 ząbków to gotowy klucz; seria dni i cel tygodnia. Klucz rośnie – nie „topnieje”, bez straszenia utratą.
  - „Twoja umowa”: własne słowa na ekranie blokady.
  - Prywatność: bez konta, bez dostępu do internetu, dane zostają na telefonie.
  - Od 1.01 (jeśli aplikacja będzie już w sklepie): „Nowy rok, czysta tablica” – postanowienie jako mały krok (pierwsze 30 minut), bez „tym razem musisz”.
- **Prawdziwe ekrany:** `engine/screens/pl/01–09` to zrzuty z karty sklepu (1080×1920, stan demonstracyjny): Start z kluczem dnia, ekran blokady, odblokowanie, lista aplikacji, harmonogram, Skupienie, ochrona przed odinstalowaniem, prywatność, wybór klucza (z „Utwórz własny kod QR do wydruku”). Używaj ich w ramce telefonu zamiast rysować własny interfejs aplikacji. Liczby na nich to przykład – nie podawaj ich jako wyniku prawdziwego użytkownika (mały dopisek „przykład”, gdy liczba jest tematem).

## Klucz z kodem kreskowym (od 26.11, polecenie Dawida) – WSPOMINAJ W KAŻDEJ ROLCE
- Telefon bez NFC też wystarczy: kluczem może być kod kreskowy albo QR z dowolnej rzeczy w domu (np. pasta do zębów, książka, opakowanie herbaty) albo wydrukowany kod QR. Odblokowujesz, skanując go aparatem. Działa offline, aplikacja zapisuje tylko skrót kodu, nie jego treść.
- Każda rolka od 27.11: wzmianka w opisie (szablon niżej) i na planszy końcowej (przed publikacją). Kod albo tag może być kluczem w historii (np. książka z kodem na półce w innym pokoju) – to dobry punkt zwrotny (test jakości, punkt 4), ale bez pokazu działania aplikacji krok po kroku.
- **Nie rób rolki-reklamy funkcji** (lekcja „Pasta pilnuje” 30.11): żadnych sekwencji skanowania, ekranów „otwarte · 15 min”, powtarzania skanu. Pokaz skanowania tylko w formacie D z prawdziwym nagraniem Dawida (`NAGRANIA.md`).
- Uczciwie: w trybie kodu jest poczekalnia awaryjna. Bez kodu pod ręką dostęp do aplikacji jest dopiero po 10 min czekania (zmiany ustawień ochrony po 15 min). Nie przedstawiaj trybu kodu jako „bez wyjścia”.

## Co aplikacja NAPRAWDĘ robi (wolno mówić)
- Android 8+, z NFC albo bez (wtedy kluczem jest kod kreskowy/QR). Blokuje wybrane aplikacje i strony (strony przez lokalny filtr DNS).
- Dostęp czasowy po przyłożeniu fizycznego klucza: zgodny tag NFC, YubiKey NFC (FIDO2), Galaxy Watch 4 z WearAuthn albo po zeskanowaniu kodu-klucza aparatem.
- Klucz (tag albo rzecz z kodem) można odłożyć w innym miejscu, więc trzeba po niego wstać.
- Na ekranie blokady nie ma przycisku „jeszcze chwilę” / odroczenia. (Wyjątek: poczekalnia 10 min w trybie kodu kreskowego – patrz wyżej.)
- Harmonogram blokady, czas dostępu po odblokowaniu, opcjonalna ochrona przed odinstalowaniem (administrator urządzenia).
- Odzyskany czas (opcjonalny dostęp do danych o użyciu): czas w aplikacjach z listy porównany z Twoją średnią sprzed Key to Focus; tylko dzienne sumy, tylko na telefonie. Opcjonalne podsumowanie tygodnia w poniedziałek.
- Klucz dnia (30 min z ochroną = ząbek, 7 ząbków = klucz), seria dni, cel tygodnia, Twoja umowa, widżety.
- Własny kod QR do wydruku jako klucz. Zgubiony tag/YubiKey: godzina oczekiwania i zapis nowego klucza bez utraty historii.
- Bez konta, bez dostępu do internetu, dane na telefonie. Ustawienia systemu nigdy nie są blokowane.
- Model płatności: 7 dni za darmo przez Google Play, potem subskrypcja roczna albo zakup na zawsze; ochrona działa z aktywnym planem. Mówić o tym wolno dopiero PO PUBLIKACJI (sekcja „Status wydania”).

## Czego NIE mówić
- „Nie da się obejść”, „niemożliwe do wyłączenia” – aplikacja sama pisze, że to dodatkowa bariera, nie blokada nie do obejścia.
- PRZED PUBLIKACJĄ: „dostępna w Google Play”, „pobierz teraz”, data premiery, ceny. Zawsze: „Szukam testerów”, „testy bezpłatne”, „darmowa aplikacja”.
- Statystyki bez źródła (ile razy dziennie, ile godzin), obietnice zdrowotne, „wyleczysz uzależnienie”.
- Blokowanie samych Reels/Shorts – blokuje się całą aplikację.
- Logotypy i wierne kopie interfejsu Instagrama/TikToka/Google, prawdziwe osoby, cudza muzyka.

## Format (twarde zasady)
- 1080×1920, 30 fps, długość wg pomysłu (ok. 7–25 s), H.264 + AAC, głośność −14 LUFS, true peak ≤ −1,5 dB.
- **Klatka 0 musi być od razu czytelna**: hasło wprowadzające widoczne bez animacji „dekodowania” i bez glitchu. (Rolka „14 kroków” miała rozsypany tekst na starcie i 67% przewinięć w 3 s.)
- Plansza tekstu: maks. ~6 słów, min. ~1,2 s na przeczytanie.
- Bezpieczna strefa tekstu: x 90–850, y 230–1440 (prawa krawędź i dół zajęte przez UI Instagrama).
- Ostatnia plansza (styl v2): wg sekcji „Status wydania” (przed publikacją: „Wkrótce w Google Play”; po: „Już w Google Play” + „7 dni za darmo”).
- Muzyka i efekty tylko syntezowane w kodzie (numpy/scipy), zsynchronizowane z wydarzeniami z timeline.json. Nigdy cudzych utworów.
- Styl: patrz „Kierunek v2” – ciemna zieleń + mięta, spokojny ruch, fonty Manrope + JetBrains Mono (engine/fonts). Unbounded/Chakra Petch i futurystyczny HUD tylko jako rzadki akcent formatu A, nigdy jako szablon.

## Lekcje z wyników (aktualizuj po każdej analizie)
| data | rolka | wyświetlenia | przewinięcia w 3 s | wniosek |
|---|---|---|---|---|
| 03.11 | Gol. Obiad. Randka (plansze) | 141 | 59% | relatable sytuacje działają najlepiej |
| 05.11 | Tylko sprawdzę godzinę (plansze) | 114 | 59% | śr. 5,9 s; plansze trzymają widza najdłużej |
| 09.11 | 14 kroków (animacja) | 62 | 67% | nieczytelna klatka 0 = przewinięcie |
| 11.11 | Jeszcze 15 minut (animacja) | 5 | 100% | podejrzenie ograniczenia zasięgu konta, nie samej treści – sprawdzić Stan konta |
| 15.11 | Najpierw wstań (animacja) | 60 | 83% | śr. 3,3 s (plansze 5,9–7,6 s); zasięg wrócił, ale neutralne „Budzik: 06:30.” nad gęstą animacją nie zatrzymuje → na klatce 0 duże hasło-sytuacja z ukrytym żartem, tekst ważniejszy od animacji |
| 16.11 | Na 2 minuty (animacja, stary szablon) | 80 | 74% | śr. 2,9 s – ten sam szablon co 15.11 już nie trzyma; potwierdza decyzję o kierunku v2 |
| 18.11 | Pętla nawyku (A, v2) | 199 | 76% | śr. 5,3 s – rekord wyświetleń; spokojne wyjaśnienie ze źródłem trzyma dłużej niż stary szablon, ale start wciąż do poprawy |
| 21.11 | Po klucz (B, POV, v2) | 164 (po 3 dniach) | 63% | śr. 5,0 s – ludzka sytuacja + jasne hasło „POV” na klatce 0 działa |
| 23.11 | Klucz ma Ola (C, mini-scenka, v2) | 165 (po 3 dniach) | 56% | śr. 6,1 s – najlepsza animacja jak dotąd (najmniej przewinięć, najdłużej oglądana); konkretna postać i zdanie-sytuacja z ukrytym uśmiechem na klatce 0 |
| 25.11 | Maszt Odyseusza (A, mit + źródło, v2) | 167 (po 4 dniach; po ~1 dniu 133 / 54%) | 58% | śr. 6,6 s – najlepsze wyświetlenia z rolek v2 po Pętli; znana historia + ludzkie hasło „też nie ufał sobie” trzyma lepiej niż suchy diagram; przewinięcia z czasem wzrosły do poziomu Oli |
| 27.11 | Pierwszy śnieg (C, mini-scenka + chwila sezonowa, v2) | 155 (po 4 dniach; po ~2 dniach 114 / 50,5%) | 56% | śr. 6,6 s – po 4 dniach na poziomie Masztu i Oli (przewinięcia z czasem rosną u wszystkich rolek v2 do ~56–58%); zdanie-kontrast na klatce 0 i prawdziwa chwila z życia trzymają, ale sufitem jest dziś ~150–170 wyświetleń organicznie |
| 30.11 | Pasta pilnuje (B, POV + klucz z kodem kreskowym, v2) | 135 (po 3 dniach; po ~1 dniu 133) | 57% | śr. 5,7 s – start jak Maszt po 1 dniu (133), więc motyw kodu kreskowego nie zaszkodził zasięgowi; POV trzyma krócej niż historie A/C (6,6 s) – historia z narracją > sam żart z perspektywy. **Dawid (1.12): słaba** – nic się nie dzieje (15 s tej samej półki, bez człowieka), żart z perspektywy przedmiotu nie działa, wyszła reklama skanowania kodu, za długa i pusta końcówka → „Test jakości” w Kierunku v2 |
| 02.12 | Zakryta pianka (A, eksperyment + źródło, v2) | 178 (po 4 dniach; po ~1 dniu 151 / 42%) | 48% | śr. 8,5 s (po 1 dniu 9,2 s) – najlepszy start ze wszystkich rolek (najmniej przewinięć, najdłużej oglądana; Maszt po 1 dniu: 133 / 54%); znany eksperyment z dziećmi (Mischel, Stanford) + ludzki szczegół na środku („jedna dziewczynka po prostu zasnęła”) + puenta wynikająca z historii („Raczej przykrywka.”); pierwsza rolka po „Teście jakości” – postać z zamiarem i zmiana co 3–5 s działają |
| 04.12 | Gitara w kącie (C, mini-scenka, v2) | **1396** (po 4 dniach; po ~2 dniach 1391) | **30%** | **Rekord konta: ~8× dotychczasowy sufit (150–180), najmniej przewinięć i najdłużej oglądana (śr. 11,2 s przy 20 s rolki).** Historia z postępem w czasie i odzyskaną pasją wyraźnie przebiła wszystkie wcześniejsze formaty. **Dawid (4.12): „zrobiła robotę” – zasięg i polubienia.** Co zadziałało: odzyskana pasja zamiast samego problemu (zakurzona gitara), hasło-kontrast na klatce 0 („Gitara czekała trzy lata. Telefon – ani sekundy.”), postęp w czasie (dzień 2 → 5 → 9 → 12), cichy żart z historii na końcu (kartka od sąsiada), dźwięk z historii (gitara coraz pewniejsza) |
| 07.12 | Od poniedziałku (A, efekt nowego początku + źródło; pierwsza rolka ze stałą obsadą – ON) | 114 (po 3 dniach; po ~1 dniu 93 / 61%) | 60% | śr. 3,9 s – najsłabszy start od 16.11 (po 1 dniu: Maszt 133 / 54%, Pianka 151 / 42%). Hipoteza: hasło-frazes bez kontrastu („Od poniedziałku. Tym razem naprawdę.” – każdy to już słyszał) i statyczne pierwsze 3 s (postać stoi przy kalendarzu); postęp w czasie z Gitary nie przeniósł się do formatu A z planszą-źródłem. → klatka 0: zdanie z ciekawością albo kontrastem (jak Gitara), ruch od pierwszej sekundy, nie deklaracja |
| 09.12 | Bez powodu (B, jedna sytuacja + żart; obsada – ONA, jej pierwsza rolka) | 320 (po 4 dniach; po ~1 dniu 213 / 36%) | 35% | śr. 7,1 s przy 12,9 s rolki (55% długości; po 1 dniu 7,0 s) – drugi najlepszy start po Gitarze (po 1 dniu: Pianka 151 / 42%, Maszt 133 / 54%, Od poniedziałku 93 / 61%). Test potwierdzony: hasło-ciekawość z ukrytym uśmiechem na klatce 0 („Zadzwoniłam do mamy. Bez powodu.”), ruch od pierwszej sekundy, krótko i jedna ciepła puenta znana każdemu („Dziecko, co się stało?!”) trzymają lepiej niż deklaracja + plansza-źródło. → klatka 0: zdanie, w którym widz słyszy swoją rodzinę/swoje życie |
| 11.12 | To się ponudź (C, mini-scenka; obsada – DZIECKO, jego pierwsza rolka) | 143 (po ~2 dniach) | 35,5% | śr. 10,2 s przy 20,8 s rolki (49%) – start i oglądalność na poziomie najlepszych (dialog na klatce 0 trzyma), ale zasięg słaby (Bez powodu po 1 dniu: 213), a historia bez aplikacji nie prowadzi do instalacji. Test: dialog, który zna każdy Polak, na klatce 0 („– Mamo, nudzi mi się.” / „– To się ponudź.”), zmiana co 1,3–2 s (sufit z góry → wyścig kropel zza szyby → karton → okno, dziób, kask z durszlaka → kosmos), puenta z sytuacji („– Obiad!” / „– Nie mogę. Jestem na Marsie.”). Aplikacji w historii nie ma (dziecko bez telefonu) – most tylko w opisie (nuda → kreatywność, S. Mann i R. Cadman 2014) i na planszy końcowej. **Dawid (11.12): „dramat, nie ma nic o aplikacji”.** → każda rolka musi mieć aplikację jako punkt zwrotny na ekranie (test jakości, punkt 4); dziecko tylko z telefonem dorosłego |
| 14.12 | Miałem ją tylko zeskanować (B, jedna sytuacja + żart; obsada – ON) | (liczby dopisze kolejne uruchomienie) | – | Pierwsza rolka po „dramat, nie ma nic o aplikacji”: aplikacja jest punktem zwrotnym – prawdziwy ekran blokady w ramce telefonu (2,2 s), klucz = kod kreskowy z książki kucharskiej na półce (podpis „KLUCZ”), a sięgnięcie po klucz zamienia się w czytanie i gotowanie. Test: hasło-kontrast z liczbą z własnego życia na klatce 0 („214 zapisanych przepisów. Ugotowane: zero.”), puenta-echo hasła („Ugotowane: jeden. Z książki.”), korzyść „nie musisz kupować tagu” pokazana w historii, nie w pokazie skanowania |

## Jak powstaje rolka (procedura dla zaplanowanego zadania)
1. `npm ci` w katalogu głównym (ffmpeg, python3, numpy, scipy muszą być dostępne; doinstaluj pip install --break-system-packages, jeśli brak).
2. Przeczytaj `history.json` – nowy pomysł nie może powtarzać hasła ani motywu z ostatnich 6 rolek.
3. Sprawdź wyniki ostatnich rolek w Metricool (getAnalyticsDataByMetrics, metryki IGRE02, IGRE06, IGRE23, IGRE24, IGRE28, IGRE30) i dopisz wiersz do tabeli lekcji.
4. Wybierz format wg rotacji (sprawdź pole `format` w history.json) i jeden pomysł: codzienna sytuacja lub jedna rzetelna myśl + klucz. Sprawdź każde zdanie z sekcjami „wolno / nie wolno”.
5. Utwórz `reels/<RRRR-MM-DD>-<slug>/`. Narzędzia stylu i planszę końcową weź z `reels/2026-11-18-petla-nawyku/`; sceny, kompozycję, ruch i motyw dźwiękowy napisz od nowa pod wybrany format.
6. Wyrenderuj klatki kontrolne (`node reel.mjs --still=0,1,…`), obejrzyj je narzędziem Read: czytelność, polskie znaki, bezpieczna strefa, brak nakładania się tekstu. Poprawiaj aż do skutku.
   - Dłonie, twarze i postacie w zbliżeniu oglądaj w pełnej rozdzielczości (wycinek kadru), nie tylko na zmniejszonych arkuszach. (22.11: ręka w zbliżeniu w „Klucz ma Ola” była kanciastą plamą – Dawid kazał poprawić.)
   - Unikaj rysowanych rąk w dużym zbliżeniu. Jeśli są nagrania Dawida (Dysk Google „KeyToFocus nagrania”, lista w `NAGRANIA.md`: ręka, klucz, telefon), zbliżenia bierz z nich. Jeśli nie ma, pokaż rękę mniejszą albo narysuj ją starannie (paznokieć, kostki, podwinięte palce, mankiet, cień) – wzór: `reels/2026-11-23-klucz-ma-ola/` (v2).
7. Render: `node reel.mjs --out=video_noaudio.mp4`, dźwięk: `python3 sound.py` (pisze mix.wav lub mix2.wav), złożenie:
   `ffmpeg -i video_noaudio.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-2:LRA=11 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart ../../media/<RRRR-MM-DD>-<slug>.mp4`
   oraz okładka `../../media/<RRRR-MM-DD>-<slug>.jpg` (najmocniejsza klatka z czytelnym hasłem).
8. Sprawdź gotowy plik: ffprobe (1080×1920, 30 fps, audio), ebur128, 6–9 klatek z gotowego MP4.
9. Commit na `main` (to repo z mediami, nie aplikacja – push do main jest tu OK), `git push`.
10. Link do filmu: `https://raw.githubusercontent.com/SonOfpietro/keytofocus-media/main/media/<plik>.mp4`. Sprawdź, że odpowiada 200 (curl -sI).
11. Metricool: createScheduledPost, blogId 7991235, providers [{"network":"instagram"}], instagramData {"type":"REEL","showReelOnFeed":true,"isAiGenerated":false}, autoPublish true, videoCoverMilliseconds = moment okładki, publicationDate w strefie Europe/Warsaw. Opis wg szablonu niżej.
12. Dopisz rolkę do `history.json` (data, slug, hasło, motyw, plik, opis, id posta Metricool) i wypchnij.

## Szablon opisu
```
<1–2 zdania: sytuacja z rolki, pierwsza osoba lub „ty”>

<1–2 zdania: jak działa Key to Focus – tylko fakty z sekcji „wolno”>

<akapit wezwania wg sekcji „Status wydania” – przed albo po publikacji>

<pytanie do widza, na które łatwo odpowiedzieć>

#KeyToFocus #mniejscrollowania #cyfrowenawyki #skupienie #Android
```
