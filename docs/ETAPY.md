# Etapy pracy

Każdy etap kończy się testami, pushem i aktualizacją `CLAUDE.md`. Start po słowie „robimy”.

| Etap | Zakres | Gotowe, gdy |
|---|---|---|
| 0. Makieta | Wszystkie ekrany i logika w przeglądarce | zrobione |
| ✅ 1. Fundament | Expo + TypeScript, nawigacja, motywy, SQLite z migracjami, logika z makiety w TS | testy przechodzą, dane zostają po restarcie |
| ✅ 2. Cele | Start, dodawanie, edycja, kolejność, usuwanie, archiwum, wpisy dzienne, seria i kropki, limity dzień/tydzień/miesiąc | da się używać na co dzień |
| ✅ 3. Historia i statystyki | Kalendarz, uzupełnianie dni, wykresy, osiągnięcia, pochwały, oszczędności | wyniki zgodne z testami makiety |
| ✅ 4. Ustawienia | Powiadomienia Androida, kopia i przywracanie, eksport CSV/JSON, jednostki, format daty | kopia z makiety wczytuje się w aplikacji |
| ✅ 5. Pierwszy APK | Ikona, ekran startowy, budowanie APK w GitHub Actions | APK do pobrania i instalacji z GitHuba |
| ✅ 6. Widgety | Według `makieta/widgety.html`: okienko z pytaniem, lista z przyciskami, widgety 1×1, 2×1, 2×2, 4×1, 4×2, 4×3 | wpis z widgetu od razu widać w aplikacji i odwrotnie |
| ✅ 1.1.1 | Natychmiastowa reakcja widgetów, lekkie okienko, lista na całą szerokość bez migania, wybór postanowienia w szerokim widgecie | widget zmienia się od razu także przy zamkniętej aplikacji |
| 7. Dopracowanie | Dostępność, małe ekrany, testy na telefonie, poprawki | wersja 1.0 |

## Ryzyka
- Niektórzy producenci usypiają aplikacje w tle, przez co przypomnienia mogą się opóźniać.
