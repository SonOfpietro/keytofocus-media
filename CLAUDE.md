# keytofocus-media – rolki Instagram @key.to.focus

Repo z silnikiem animacji, muzyką i gotowymi rolkami dla Key to Focus. Zaplanowane zadania Claude robią tu rolki i publikują je przez Metricool. Wszystko w tym repo jest publiczne: żadnych sekretów, tokenów ani kodu aplikacji.

**Ten plik przepisano od zera 15.12.2026.** Poprzednia wersja rozrosła się z poprawek po każdej uwadze, a rolki próbowały spełnić wszystkie zasady naraz. Efekt: rolka 14.12 „Miałem ją tylko zeskanować” – według Dawida „bełkot”. Zasada nadrzędna: **jedna prosta historia, którą widz rozumie od razu.** Jeśli jakaś reguła niżej psuje prostotę, wygrywa prostota.

## Cel
- Skłonić do zainstalowania i używania Key to Focus (Android). Aplikacja wychodzi w Google Play jako płatna: 7 dni za darmo, potem subskrypcja roczna albo zakup na zawsze. Testerów już nie szukamy.
- Odbiorca: Polacy, którzy odruchowo sięgają po telefon. Język polski, naturalny.
- Tylko ruch organiczny. Mamy zachęcać, nie zniechęcać ani nie moralizować.

## Przepis na rolkę (najważniejsza sekcja)
Wzory: „Gitara w kącie” (4.12, rekord konta: 1396 wyświetleń, 30% przewinięć), „Bez powodu” (9.12, 213 wyświetleń po 1 dniu, 36% przewinięć).

0. **Pomysł musi coś w widzu poruszyć** (lekcja „Obok parku” 18.12 – Dawid: „dramat”, nijaka historia). Zanim napiszesz cokolwiek, nazwij emocję, którą rolka ma wywołać: uśmiech z rozpoznania („to ja”), wzruszenie, ulga, mała duma. Konkretny, osobisty szczegół zamiast ogólnika: dzwonię do mamy „bez powodu”, gitara zakurzona od trzech lat, spalone patelnie. Spacer „bo tak” albo pies, który pojawia się znikąd, to nie emocja.
1. **Jedna postać, jedna zwykła sytuacja, jeden zysk.** Zanim cokolwiek narysujesz, opisz rolkę jednym krótkim zdaniem (do 15 słów), np. „On sięga po telefon, klucz wisi w przedpokoju, więc w końcu gra na gitarze”. Jeśli potrzebujesz „ale”, „a”, „więc” więcej niż raz – za skomplikowane, zmień pomysł.
2. **Klatka 0: zwykłe zdanie z życia**, widoczne od pierwszej klatki. Ma brzmieć jak coś, co widz mógłby powiedzieć znajomemu: „Gitara czekała trzy lata. Telefon – ani sekundy.”, „Zadzwoniłam do mamy. Bez powodu.” Kontrast albo ciekawość, nie slogan.
3. **Przebieg w 3–4 krokach:**
   - sięga po telefon (odruch);
   - telefon jest zablokowany, a klucz leży daleko – w przedpokoju, w szufladzie, na półce. **Jeden prosty moment, ok. 2 s.** Na telefonie duża kłódka i duże słowo „Zablokowane”, czytelne z odległości kciuka. Jeśli używasz prawdziwego ekranu z `engine/screens/pl/`, pokaż go tak duży albo przybliżony, żeby napisy dało się przeczytać – maleńki zrzut to tylko szum;
   - robi to, co odkładał (pasja, rozmowa, sen, spacer, gotowanie) – najlepiej z upływem czasu: „dzień 2 → dzień 5 → dzień 12”;
   - mała, ciepła puenta, która wynika z sytuacji (kartka od sąsiada, mama w szoku). Bez morału.
   - **To jest kształt, nie szablon.** Dwie kolejne rolki nie mogą mieć tej samej konstrukcji („Szalik” i „Obok parku” różniły się tylko rekwizytem). Zmieniaj: gdzie jest klucz i czemu (w kuchni, w szufladzie w przedpokoju, został w domu, harmonogram nocny), czy jest upływ czasu („dzień 2 → 5 → 12” najwyżej co drugą rolkę), miejsce, porę dnia, rodzaj puenty. Zdanie „Klucz do Instagrama wisi w przedpokoju/przy drzwiach” nie może pojawić się w dwóch kolejnych rolkach.
4. **Teksty na ekranie: najwyżej 5 plansz, każda to pełne, naturalne zdanie** (do ~6 słów), min. 1,5 s na przeczytanie.
   - **Test głośnego czytania (obowiązkowy):** przeczytaj wszystkie plansze po kolei, jakbyś opowiadał znajomemu. Jeśli brzmi jak zagadka, szyfr, nagłówek albo wymaga domyślania się – przepisz.
   - Zakazane konstrukcje: „X? Y. Y? Z.” („Przepis? W rolce. Rolka? Na klucz.”), skróty myślowe, gra słów, której trzeba się domyślać, wyliczanki funkcji.
5. **Aplikacja jest w historii, ale prosto:** odruch → blokada → klucz daleko → coś lepszego. To wystarcza, żeby widz zrozumiał, co robi Key to Focus. Szczegóły (kod kreskowy, ceny, funkcje) idą do opisu i na planszę końcową. Kod kreskowy w historii tylko wtedy, gdy nie dokłada żadnego kroku (np. kluczem po prostu jest książka na półce – bez skanowania na ekranie).
6. **Długość 10–18 s.** Lepiej krótko i spokojnie niż gęsto.
7. **Ruch od pierwszej sekundy, zmiana co 2–4 s** (kadr, miejsce, czas, stan). Ta sama nieruchoma scena dłużej niż ~4 s = nuda.
8. **Plansza końcowa:** cała widoczna w ≤ 0,6 s, trwa 2–2,5 s (treść: sekcja „Status wydania”).

**Kontrola po renderze (obowiązkowa):** obejrzyj 10–12 klatek z całej długości narzędziem Read i odpowiedz w commicie na 3 pytania: (1) jedno zdanie, o czym jest rolka; (2) czy wszystkie plansze przeczytane po kolei brzmią jak naturalna opowieść; (3) czy napisy na telefonie są czytelne. Jeśli odpowiedź na (2) albo (3) to „nie” – popraw przed publikacją.

## Akceptacja i publikacja (zadanie zaplanowane „KTF rolka Instagram”)
- Rytm publikacji: pon 18:30, śr 19:00, pt 18:00 (Europe/Warsaw). Zadanie startuje nd–pt o 14:43: nd/wt/czw = produkcja rolki na następny dzień, pn/śr/pt = publikacja.
- **Najpierw pomysły (decyzja Dawida 18.12):** każda rolka zaczyna się od zadania w panelu `tasks/pomysly-<RRRR-MM-DD najbliższego wolnego terminu>` z **3 pomysłami** (różne postacie albo różne konstrukcje). Każdy pomysł: postać, hasło na klatkę 0, 2 zdania przebiegu, emocja i puenta. Dawid wybiera numer w zakładce DLA CLAUDE (albo odhacza zadanie i pisze numer). Dopiero wybrany pomysł idzie do produkcji. „Żaden” albo uwagi → nowe 3 pomysły z uwzględnieniem uwag.
- **Zatwierdzone przez Dawida: 3/3 („Książka” 20.12, „Prezenty” 22.12, „Buty do biegania” 24.12; reset 18.12.2026 – odrzucona „Obok parku”; wcześniej zatwierdzony „Szalik”).** Dopóki licznik < 3/3, gotowa rolka z wybranego pomysłu też czeka na OK. Od 3/3 wystarcza wybór pomysłu – gotowa rolka idzie do publikacji bez drugiej akceptacji.
- Terminy publikacji to sloty, nie obowiązek: jeśli pomysł albo rolka nie jest zatwierdzona na czas, slot przepada i rolka idzie na najbliższy wolny. Lepiej opuścić slot niż wypuścić słabą rolkę.
- Dopóki licznik < 3/3: produkcja kończy się zadaniem w panelu `tasks/rolka-<data publikacji>` (link do MP4, opis, zdanie „o czym jest rolka”, instrukcja). W history.json wpis ze `status: "czeka"`. Publikacja planuje post tylko po OK Dawida: wiadomość w zakładce DLA CLAUDE (inbox) z „OK” albo odhaczone zadanie rolki. Prośba o poprawki → poprawiasz, wypychasz (nowy plik z sufiksem -v2), aktualizujesz zadanie, nie publikujesz. Brak odpowiedzi → nie publikujesz, zadanie dostaje priorytet „pilne”.
- Po OK: createScheduledPost, `status: "zaplanowana"` + metricool_id w history.json, licznik +1, zadanie w panelu `done`. Odrzucona rolka zeruje licznik.
- Od 3/3: produkcja od razu planuje post na następny dzień (bez panelu), publikacja tylko sprawdza, że post jest w Metricool.

## Status wydania – sprawdź na starcie każdego uruchomienia
**STATUS: PRZED PUBLIKACJĄ** (stan 15.12.2026: wersja płatna 1.0.0 gotowa, Google rozpatruje dostęp do produkcji i wydanie; szacunek 18–25.12).
- Sprawdzenie: WebFetch `https://play.google.com/store/apps/details?id=app.keytofocus`. Zmień status na **PO PUBLIKACJI (data)** tylko wtedy, gdy strona publicznie pokazuje kartę Key to Focus (nazwa, opis, cena lub przycisk instalacji) albo gdy Dawid napisze o publikacji w panelu. Błąd, 404 albo „nie znaleziono” = nadal PRZED. Po zmianie: zacommituj ten plik i dodaj w panelu zadanie „Zmień link w bio na sklep Google Play”.
- **PRZED PUBLIKACJĄ:**
  - Plansza końcowa: logo, „Key to Focus”, „Wkrótce w Google Play”, „Android 8+”, „NFC albo kod kreskowy”, „link w bio” (wzór: `reels/2026-12-11-to-sie-ponudz/` v2, funkcja `endCard`).
  - Opis, 3. akapit: „Key to Focus już wkrótce w Google Play. Android 8+, z NFC albo bez – wtedy kluczem jest kod kreskowy z dowolnej rzeczy. Więcej: link w bio.”
  - Bez daty premiery, bez cen, bez „pobierz teraz”.
- **PO PUBLIKACJI:**
  - Pierwsza rolka po publikacji = premiera: spokojnie i konkretnie – co to jest, jak zacząć (klucz z rzeczy w domu albo wydruk), 7 dni za darmo, link w bio. Bez fajerwerków.
  - Plansza końcowa: logo, „Key to Focus”, „Już w Google Play”, „7 dni za darmo”, „link w bio”.
  - Opis, 3. akapit: „Key to Focus jest w Google Play: 7 dni za darmo, potem subskrypcja roczna albo zakup na zawsze – subskrypcję anulujesz w Google Play w każdej chwili. Android 8+, z NFC albo bez. Link w bio.” Ceny (59,99 zł rocznie, 119,99 zł na zawsze) tylko wtedy, gdy zgadzają się z kartą sklepu.
- Zawsze: bez odliczania, fałszywych promocji i straszenia. Aplikacja jest płatna – nigdy „darmowa” ani „bezpłatnie” (wyjątek: „7 dni za darmo”).

## Stała obsada
Trzy osobne postacie, niepowiązane ze sobą (nigdy razem, nie są rodziną ani znajomymi). W rolce gra jedna. Bez imion na ekranie.
- **ON** (ok. 30 lat): rozczochrane włosy, zarost, bluza z kapturem. Kawalerka: biurko do pracy z domu, kanapa, łóżko o 1:00, kuchnia.
- **ONA** (ok. 25 lat): jaśniejsze włosy w koku, golf, kolczyki-kółka. Pokój we wspólnym mieszkaniu: nauka, plany, tramwaj, siłownia.
- **DZIECKO** (ok. 7 lat): duża głowa, dwa kosmyki, koszulka w paski. **Bez telefonu.** Gra tylko wtedy, gdy aplikacja jest w historii przez telefon dorosłego poza kadrem (głos, ręce): dorosły blokuje **swój** telefon i nagle ma czas dla dziecka. Nigdy nie sugeruj aplikacji dla dzieci ani kontroli rodzicielskiej. Bez takiego prostego pomysłu – nie używaj dziecka.
- Rotacja: nie ta sama postać dwa razy z rzędu.
- Wygląd tylko z `engine/cast/cast.mjs` (wzór: `engine/cast/obsada.png`): `castSVG(kto, {pose, expr, seat})`; pozy: stand, phone, reach, shrug, point, sit, sitphone, hold, call, sitcall, sitreach, draw, floor, floorphone, floorhold, floorshrug (po turecku na podłodze); `castHands(kto, pose)` – pozycje dłoni do rekwizytów; płynny ruch rąk klatka po klatce: `hands: {l, r}`, `tilt`, `elbow`, a rekwizyt między tułowiem a rękami: `part: 'body' | 'arms'` (wzór: `reels/2026-12-23-prezenty/`, funkcja `actor`); miny: neutral, happy, surprised, tired, focused, sheepish, down, thinking; seat: couch | chair. Nie przerysowuj postaci. Brakującą pozę dodaj do `POSES` (ten sam szkielet) i zacommituj.
  - canvas: `loadImage(Buffer.from(castSVG(...)))` → `drawImage`. HyperFrames: SVG w HTML, przełączanie póz przez opacity.
  - Ruch: oddech (skala Y 1,00–1,01), mrugnięcie, przenikanie póz, przesuwanie postaci. Postać duża, z przodu, ok. 40–55% wysokości kadru.

## Styl (stały)
- Paleta wyłącznie: ciemna zieleń + mięta (#3CFFB0, szałwia #96D6BC, tło #05120D). Fonty: Manrope + JetBrains Mono (`engine/fonts`).
- Ton: spokojny, ciepły, ludzki; humor tylko z sytuacji.
- Narzędzia stylu i plansza końcowa: `reels/2026-11-18-petla-nawyku/` i `reels/2026-12-11-to-sie-ponudz/`. **Sceny, kompozycję i dźwięk piszesz za każdym razem od nowa.**
- Zakazane: glitch, RGB split, trzęsienie, błyski, licznik ×N, eksplodujący zegar, neonowy fiolet/czerwień, gęsty HUD, rolka z perspektywy przedmiotu („POV: jesteś pastą”), wycieczka po funkcjach aplikacji, sekwencje skanowania.
- Edukacja (rzadko): tylko ze źródłem (badacz/książka w opisie), i dalej jako historia postaci – wzór „Maszt Odyseusza” (25.11) i „Zakryta pianka” (2.12).
- Silniki: canvas (`reels/2026-12-11-to-sie-ponudz/reel.mjs`) albo HyperFrames (wzorzec `reels/2026-11-21-po-klucz/`; `export HYPERFRAMES_BROWSER_PATH=/usr/bin/google-chrome`, GSAP i fonty lokalnie w `assets/`, `npx --yes hyperframes@0.8.157 check`, potem `render -o video_noaudio.mp4 -q delivery`).
- Dźwięk: tylko syntezowany w kodzie (numpy/scipy), zsynchronizowany z wydarzeniami z timeline.json, opowiada razem z obrazem. Nigdy cudzych utworów.

## Format (twarde zasady)
- 1080×1920, 30 fps, H.264 + AAC, −14 LUFS, true peak ≤ −1,5 dB.
- Klatka 0 czytelna od razu, bez animacji wejścia tekstu.
- Bezpieczna strefa tekstu: x 90–850, y 230–1440.

## Co aplikacja naprawdę robi (wolno mówić)
- Android 8+, z NFC albo bez. Blokuje wybrane aplikacje i strony.
- Dostęp na ustalony czas po przyłożeniu fizycznego klucza: tag NFC, YubiKey NFC, Galaxy Watch 4 z WearAuthn albo kod kreskowy/QR z dowolnej rzeczy zeskanowany aparatem (też własny kod QR do wydruku). Klucz można odłożyć daleko, więc trzeba po niego wstać.
- Na ekranie blokady nie ma przycisku „jeszcze chwilę”. Wyjścia awaryjne są, ale trudniejsze niż wstać po klucz: w trybie kodu poczekalnia 10 min; zgubiony tag/YubiKey – godzina oczekiwania i nowy klucz bez utraty historii.
- Harmonogram, czas dostępu po odblokowaniu, ochrona przed odinstalowaniem, klucz dnia (30 min z ochroną = ząbek, 7 ząbków = klucz), seria dni, cel tygodnia, „Twoja umowa” (własne słowa na ekranie blokady), odzyskany czas (porównanie z własną średnią sprzed Key to Focus, tylko na telefonie).
- Bez konta, bez dostępu do internetu, dane zostają na telefonie.
- Płatność (mówić dopiero PO PUBLIKACJI): 7 dni za darmo przez Google Play, potem subskrypcja roczna albo zakup na zawsze.

## Czego nie mówić
- „Nie da się obejść”, „niemożliwe do wyłączenia”.
- Przed publikacją: „dostępna w Google Play”, „pobierz teraz”, data premiery, ceny. Zawsze: „Szukam testerów”, „testy bezpłatne”, „darmowa aplikacja”.
- Statystyki bez źródła, obietnice zdrowotne, „wyleczysz uzależnienie”.
- Blokowanie samych Reels/Shorts (blokuje się całą aplikację).
- Logotypy i wierne kopie interfejsu Instagrama/TikToka/Google, prawdziwe osoby, cudza muzyka.

## Szablon opisu
```
<1–2 zdania: sytuacja z rolki, pierwsza osoba lub „ty”, naturalnie>

<1–2 zdania: jak działa Key to Focus – tylko fakty z sekcji „wolno”; tu można wspomnieć kod kreskowy lub jedną funkcję>

<akapit wezwania wg sekcji „Status wydania”>

<proste pytanie do widza>

#KeyToFocus #mniejscrollowania #cyfrowenawyki #skupienie #Android
```

## Procedura (zaplanowane zadanie)
1. `npm ci` w katalogu głównym (ffmpeg, python3, numpy, scipy; doinstaluj pip install --break-system-packages, jeśli brak).
2. Sprawdź status wydania (sekcja wyżej) i panel (inbox).
3. Przeczytaj `history.json` – nie powtarzaj hasła ani motywu z ostatnich 6 rolek.
4. Wyniki ostatnich rolek z Metricool (getAnalyticsDataByMetrics: IGRE02, IGRE06, IGRE23, IGRE24, IGRE28, IGRE30) → jeden wiersz w tabeli lekcji.
5. Pomysł według „Przepisu na rolkę”: najpierw jedno zdanie streszczenia i lista plansz z tekstami. Zrób test głośnego czytania, zanim zaczniesz rysować.
6. `reels/<RRRR-MM-DD>-<slug>/`: sceny, ruch i dźwięk od nowa.
7. Klatki kontrolne (`node reel.mjs --still=…`) obejrzane narzędziem Read: czytelność, polskie znaki, bezpieczna strefa, napisy na telefonie. Postacie i dłonie w zbliżeniu oglądaj w pełnej rozdzielczości.
8. Render `node reel.mjs --out=video_noaudio.mp4`, dźwięk `python3 sound.py`, złożenie:
   `ffmpeg -i video_noaudio.mp4 -i mix.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-2:LRA=11 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart ../../media/<RRRR-MM-DD>-<slug>.mp4` + okładka `.jpg` (klatka z czytelnym hasłem).
9. Kontrola gotowego pliku: ffprobe (1080×1920, 30 fps, audio), ebur128, kontrola po renderze (3 pytania).
10. Commit na `main` (to repo z mediami – push do main jest tu OK), `git push`. Link `https://raw.githubusercontent.com/SonOfpietro/keytofocus-media/main/media/<plik>.mp4` musi zwracać 200.
11. Dalej wg „Akceptacji i publikacji”. Metricool: createScheduledPost, blogId 7991235, providers [{"network":"instagram"}], instagramData {"type":"REEL","showReelOnFeed":true,"isAiGenerated":false}, autoPublish true, videoCoverMilliseconds = moment okładki, publicationDate w strefie Europe/Warsaw.
12. Wpis w `history.json` (data, slug, hasło, motyw, format, postać, plik, opis, status, id posta Metricool) i push.

## Lekcje z wyników (krótko; aktualizuj po każdej analizie)
- Najlepsze: „Gitara w kącie” 4.12 (1396 wyśw., 30% przewinięć, śr. 11,2 s) – odzyskana pasja, postęp w czasie, cichy żart z sytuacji. „Bez powodu” 9.12 (213 po 1 dniu, 36%) – ciepłe zdanie z życia na klatce 0, krótko. „Zakryta pianka” 2.12 (42% po 1 dniu) – znany eksperyment jako historia.
- Słabe: „Od poniedziałku” 7.12 (61%) – hasło-frazes, statyczny start. „Pasta pilnuje” 30.11 – przedmiot jako bohater, reklama funkcji, 15 s tej samej sceny. „To się ponudź” 11.12 – brak aplikacji w historii („dramat”). „Miałem ją tylko zeskanować” 14.12 – trzy przeskoki logiczne w 13 s, plansze jak szyfr, nieczytelny zrzut ekranu („bełkot”).
- Wcześniej: nieczytelna klatka 0 = przewinięcie (9.11); ten sam szablon w kółko traci widzów (15–16.11).

| data | rolka | wyświetlenia | przewinięcia w 3 s | wniosek |
|---|---|---|---|---|
| 04.12 | Gitara w kącie (C, ON) | 1396 | 30% | wzór |
| 07.12 | Od poniedziałku (A, ON) | 116 | 60% | frazes na start |
| 09.12 | Bez powodu (B, ONA) | 320 (6 dni) | 35% | ciepłe zdanie z życia |
| 11.12 | To się ponudź (C, DZIECKO) | 143 (4 dni) | 36% | widzowie zostają (śr. 10,2 s), ale bez aplikacji w historii nie sprzedaje – Dawid: „dramat” |
| 14.12 | Miałem ją tylko zeskanować (B, ON) | – | – | Dawid: „bełkot”, za skomplikowana |
| 17.12 | Szalik (C, ONA) | 161 (7 dni) | 43% | zatwierdzona przez Dawida; śr. oglądanie 6,6 s z 16,9 s, więcej przewinięć na starcie niż „Bez powodu” |
| 18.12 | Obok parku (C, ON) | – | – | odrzucona – Dawid: „dramat”, nijaka historia bez emocji; ta sama konstrukcja co Szalik |
| 21.12 | Książka (C, ON) | 143 (3 dni) | 43% | najlepsze utrzymanie: śr. oglądanie 12,7 s z 15,9 s (Szalik 6,6 s) – noc w łóżku, rozpoznanie „to ja”, bez upływu dni; start nadal traci ok. 43% |
| 23.12 | Prezenty (C, ONA) | – | – | pomysł 1 wybrany przez Dawida 21.12; zatwierdzona 22.12, opublikowana śr 23.12 19:00; 25.12 Metricool nadal bez statystyk rolki |
| 25.12 | Buty do biegania (C, ON) | – | – | pomysł 3 wybrany przez Dawida 23.12; Książka po 2 dniach nadal 143 – zasięg staje po 1. dniu; zatwierdzona 24.12 (3/3), opublikowana pt 25.12 18:00 |
