# 30 Dni dla Siebie (repo: Licznik)

Minimalistyczny tracker nawyków na Androida. Interfejs po polsku, dane lokalnie, bez konta.

## Zasady pracy
- **Aplikację budujemy dopiero, gdy użytkownik napisze „robimy”.** Nigdy z własnej inicjatywy. Dotyczy to też poprawek błędów: najpierw sama przyczyna.
- Po zrobieniu etapu: od razu push na GitHub i aktualizacja tego pliku.
- Odpowiedzi krótkie: decyzje, problemy, wyniki. Bez pytań o oczywistości.
- Żadnych atrap: każdy przycisk ma działać.

## Stan
- [x] Etapy 0-5: makieta 0.2 w `makieta/` (zamrożony wzorzec), aplikacja Expo, APK z GitHub Actions
- Automatyczny pomiar czasu telefonu (UsageStats): **odrzucony przez użytkownika 2026-12-22**. Wszystko wpisuje się ręcznie, nie proponować ponownie.
- [x] Etap 6: 14 widgetów, wersja 1.1.0 (wzorzec: `makieta/widgety.html`)
- [x] 1.1.1: widgety reagują od razu po dotknięciu (moduł `modules/widgety`)
- [ ] Etap 7: dopracowanie po testach na prawdziwym telefonie

## Kod
- `src/domain/`: czysta logika bez React (statusy, serie, kropki, pochwały, kopia). `src/data/`: magazyn, SQLite kv-store, powiadomienia, pliki. `src/ui/`: motyw i komponenty. `src/screens/`: ekrany. `App.tsx`: własna, prosta nawigacja (stos + dolne menu).
- Cała zmiana danych idzie przez `change()` / `setDay()` w `src/data/store.ts` (zapis i „Cofnij”).
- Zapis czyta `restore()` z `src/domain/backup.ts`, ta sama funkcja co przywracanie kopii. Nowe pole celu: dodać w `types.ts` i z wartością domyślną w `restore()`, inaczej zniknie po restarcie.
- Sprawdzenie: `npm run check` (typy i testy). Podgląd w przeglądarce: `npm run web` (bez powiadomień, plików i wyboru daty).
- API Expo zmienia się co wersję: przed użyciem sprawdzić dokumentację SDK 58.

## APK
- Każdy push zmieniający aplikację buduje APK w Actions (`.github/workflows/apk.yml`). Plik na telefon (`apk`) ma tylko arm64, 28 MB. Emulator x86_64 go nie uruchomi (SoLoader szuka x86_64), do testów służy `apk-emulator` z tego samego kodu. Folder `android/` powstaje z `app.json`, nie jest w repo.
- Wydanie: podnieść `version` i `android.versionCode` w `app.json`, sprawdzić APK z Actions, dodać go do GitHub Releases.
- Podpis: klucz testowy z szablonu Expo, żeby aktualizacje instalowały się na starej wersji. Do Sklepu Play potrzebny własny klucz; zmiana klucza wymaga odinstalowania aplikacji (najpierw kopia zapasowa).

## Reguły domenowe
- Jeden model: `goals[]` + `entries[goalId][RRRR-MM-DD] = { s?: 'ok'|'fail', v?: liczba }`. Statusy i statystyki są zawsze wyliczane, nigdy zapisywane.
- Cele tak/nie (`streak`, `check`): kliknięcie zawsze pyta „Udało się” / „Nie udało się”, nigdy nie zalicza dnia samo.
- Cele liczbowe (`limit`, `target`, `phone`, `custom`): `period` = `day` | `week` (pn-nd) | `month`. Wpisuje się wartość dnia, aplikacja sumuje okres.
  - Limit: przekroczenie od razu daje niepowodzenie, sukces tygodnia lub miesiąca zapada po końcu okresu. Cel „co najmniej”: niepełny okres na początku i końcu nie jest porażką.
- Sposób liczenia wyniku (`view`) wybiera się tylko w celach tak/nie i we własnym typie:
  - **Seria** (`streak`): potknięcie zeruje licznik, nie historię. Przy „nie robię” minione dni bez wpisu liczą się jako udane.
  - **Kropki** (`dots`): zielona, czerwona, szara bez wpisu. Nic się nie zeruje, wynik np. 20/30. Jedna kropka = dzień, tydzień lub miesiąc. Bez limitu dni widać bieżący miesiąc.
- „Pilnuję limitu”: do wyboru „Wpisuję ilość” (`limit`: dzisiejsza ilość, pasek, seria) albo „Udało się lub nie” (`check`, zawsze kropki). Bez pytania o Kropki lub Serię.
- Cel ilościowy i czas telefonu: zawsze pasek i seria, jak w makiecie.
- Własny typ ma dodatkowo: dni tygodnia (`weekdays`), krok przycisku „+” (`step`), cel łączny (`sumGoal`).
- Czas zapisujemy w minutach, pokazujemy jako „1 h 20 min”, limit podaje się w godzinach i minutach.
- Media społecznościowe (`phone`): jeden cel z łącznym czasem, bez podziału na aplikacje.
- **Najpierw wczoraj**: bez wczorajszego wpisu aplikacja i okienko widgetu pytają „Jak Ci poszło wczoraj?”, dopiero potem o dzisiaj. „Pomiń” zapisuje `skip` i więcej o ten dzień nie pyta.
- Restart ustawia `restartAt`; historia zostaje. Kamienie 7/14/30/60/90: seria w dniach, w kropkach liczba udanych dni.
- Pochwały: krótkie po każdym sukcesie (losowe, bez powtórki, trochę konfetti, same znikają; bez urodzinowej oprawy), pełny ekran przy kamieniach, połowie i końcu celu. Po niepowodzeniu wsparcie, nigdy nagana. Można wyłączyć w Ustawieniach. Teksty bez form zależnych od płci.
- Daty to lokalne `RRRR-MM-DD`, nigdy `toISOString()`.
- Statystyki mają wyglądać jak w makiecie (wykres liniowy skuteczności). Suma, średnia, najwięcej i najmniej tylko we własnym typie.

## Widgety
- `src/widgets/`: `list.json` (spis, jedno źródło dla aplikacji i wtyczki), `model.ts` (logika, z testami), `views.tsx` (wygląd), `refresh.ts` (odświeżanie i przypisania widget → cel), `register.tsx` (kliknięcia, wybór celu, okienko), `Gallery.tsx` (Ustawienia → Widgety). Biblioteka: `react-native-android-widget`.
- `modules/widgety` (Kotlin) rysuje widgety i odbiera dotknięcia. JS przygotowuje z góry obrazki „po dotknięciu” (`refresh.ts`), więc moduł od razu podmienia obrazek, a wpis odkłada do kolejki na dysku. `drain()` w `store.ts` dopisuje kolejkę do bazy i ją potwierdza. Dopóki kolejka nie jest pusta, moduł odrzuca starsze obrazki.
- `AskActivity.kt`: okienko „Jak poszło?” działa bez silnika JS, dane na dziś i jutro daje `popup.ts`. Zmiana tekstów w `Sheets.tsx` lub `praise.ts` wymaga sprawdzenia także tam.
- Układ widgetu nie może używać dp ani px: launchery (HyperOS) przeliczają je inaczej niż aplikacja. Pola dotyku to ułamki szerokości, wiersz listy skaluje się z obrazkiem.
- React Native gubi część zadań w tle przy zimnym starcie („CatalystInstance not available”): nic ważnego nie może zależeć od pojedynczego zadania. Każdy start JS sam robi `drain()` i sprawdza wszystkie widgety; od nowa rysuje je tylko po aktualizacji lub restarcie telefonu (`stamp` w `Core.kt`), żeby nie migały. Po zmianach sprawdzić instalację na starszej wersji z kompletem widgetów.
- Czas odpowiedzi mierzyć z zamkniętą aplikacją; launcher o innej skali udaje `am compat enable DOWNSCALE_75`.
- `plugins/widgets.js` dopisuje do `android/` widgety i `QuickActivity`, czyli przezroczyste okienko nad pulpitem (`dlasiebie://wpis/<cel>`, `dlasiebie://widget/<nazwa>/<id>`). `expo prebuild` uruchamiać z głównego folderu repo.
- Widget to obrazek z polami do kliknięcia: bez stanu, hooków i animacji. Reakcję po wpisie pokazuje okienko.
- Klik pyta: tak/nie „Udało się” / „Nie udało się”, liczbowe o dzisiejszą ilość. Bez pytania zapisują tylko ✕ ✓ i „+1” na widgecie, a gdy brakuje wczoraj, też otwierają okienko.
- Nowy widget: wpis w `list.json`, przypadek w `views.tsx`, podgląd w `assets/widgets/`.
- Każda zmiana danych sama odświeża widgety. Po północy datę odświeża Android, może to potrwać do godziny.

## Wygląd
Tło #070b0a, kafelki #121817, zieleń #2fdc78, przyciski #22cc69. Cele dotykowe min. 48 px, główne przyciski 56 px na dole.
