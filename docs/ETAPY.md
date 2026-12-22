# Etapy pracy

Każdy etap kończy się testami, pushem i aktualizacją `CLAUDE.md`. Start po słowie „robimy”.

| Etap | Zakres | Gotowe, gdy |
|---|---|---|
| 0. Makieta | Wszystkie ekrany i logika w przeglądarce | zrobione |
| 1. Fundament | Expo + TypeScript, nawigacja, motywy, SQLite z migracjami, logika z makiety w TS | testy przechodzą, dane zostają po restarcie |
| 2. Cele | Start, dodawanie, edycja, kolejność, usuwanie, archiwum, wpisy dzienne, seria i kropki, limity dzień/tydzień/miesiąc | da się używać na co dzień |
| 3. Historia i statystyki | Kalendarz, uzupełnianie dni, wykresy, osiągnięcia, pochwały, oszczędności | wyniki zgodne z testami makiety |
| 4. Ustawienia | Powiadomienia Androida, kopia i przywracanie, eksport CSV/JSON, jednostki, format daty | kopia z makiety wczytuje się w aplikacji |
| 5. Pierwszy APK | Ikona, ekran startowy, budowanie APK w GitHub Actions | APK do pobrania i instalacji z GitHuba |
| 6. Kontrola telefonu | Natywny moduł UsageStats, ekran zgody, łączny czas wybranych aplikacji, tryb ręczny | czas pobiera się sam po wyrażeniu zgody |
| 7. Dopracowanie | Dostępność, małe ekrany, testy na telefonie, poprawki | wersja 1.0 |

## Struktura od etapu 1

    app/              ekrany (Expo Router)
    src/domain/       modele, statusy, serie, statystyki (bez React)
    src/data/         SQLite, migracje, kopia zapasowa
    src/features/     cele, kalendarz, statystyki, telefon
    src/ui/           motyw i wspólne komponenty
    modules/usage-stats/   moduł Kotlin (etap 6)

## Ryzyka
- **UsageStats nie działa w Expo Go.** Od etapu 6 potrzebna jest własna kompilacja, stąd APK już w etapie 5.
- Zgodę „Dostęp do danych o użyciu” użytkownik włącza ręcznie w ustawieniach Androida.
- Android usuwa szczegółową historię użycia po kilku dniach, więc aplikacja musi zapisywać sumy dzienne u siebie.
- Niektórzy producenci usypiają aplikacje w tle, przez co przypomnienia mogą się opóźniać.
