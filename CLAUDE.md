# 30 Dni dla Siebie (repo: Licznik)

Minimalistyczny tracker nawyków na Androida. Interfejs po polsku, dane lokalnie, bez konta.

## Zasady pracy
- **Aplikację budujemy dopiero, gdy użytkownik napisze „robimy”.** Nigdy z własnej inicjatywy.
- Po zrobieniu etapu: od razu push na GitHub i aktualizacja tego pliku.
- Odpowiedzi krótkie: decyzje, problemy, wyniki. Bez pytań o oczywistości.
- Żadnych atrap: każdy przycisk ma działać.

## Stan
- [x] Etap 0: działająca makieta w `makieta/`
- [ ] Etapy 1-7: `docs/ETAPY.md` (czekają na „robimy”)

## Makieta
- `logic.js`: czysta logika bez UI, wzorzec dla `src/domain/`. `app.js`: ekrany. `index.html`: style.
- Testy: `node --test makieta/logic.test.js`. Podgląd: otwórz `makieta/index.html` (ikony wymagają internetu).
- Ikony: Material Design Icons, te same nazwy co `MaterialCommunityIcons` w Expo.

## Reguły domenowe
- Jeden model: `goals[]` + `entries[goalId][RRRR-MM-DD] = { s?: 'ok'|'fail', v?: liczba, apps?: { id: minuty } }`.
- Sposoby: `streak`, `check`, `limit`, `target`, `phone`, `custom`. Status dnia i statystyki są zawsze wyliczane, nigdy zapisywane.
- `streak`: minione dni bez wpisu liczą się jako udane; dzisiejszy po potwierdzeniu.
- Pozostałe: miniony dzień bez wpisu to „brak danych” i przerywa serię; można go uzupełnić.
- Potknięcie zeruje bieżącą serię, nie historię. Restart ustawia `restartAt`; historia zostaje.
- `phone`: suma aplikacji z `inTotal`; przekroczenie limitu łącznego lub limitu aplikacji = dzień nieudany.
- Daty to lokalne `RRRR-MM-DD`, nigdy `toISOString()`.

## Wygląd
Tło #070b0a, kafelki #121817, zieleń #2fdc78, przyciski #22cc69. Cele dotykowe min. 48 px, główne przyciski 56 px na dole.

## Ustalenia do wdrożenia (makieta jeszcze ich nie ma)
Użytkownik zbiera uwagi. Nie zmieniać makiety, dopóki o to nie poprosi.
- Media społecznościowe: jeden ogólny cel z łącznym czasem, bez rozbijania na Facebooka, Instagram itp.
- Własny typ: limit na dzień, tydzień lub miesiąc. Aplikacja sama sumuje wpisy i przelicza minuty na godziny.
- Cele tak/nie (np. papierosy): kliknięcie na kafelku od razu pyta „Udało się” / „Nie udało się”. Nie zalicza dnia samo.
- Cele tak/nie mają dwa rodzaje do wyboru:
  1. **Seria**: licznik dni, potknięcie zeruje go do 0 (jak w makiecie).
  2. **Kropki**: siatka kropek na cały okres (np. 30). Udany dzień zielony, nieudany czerwony, nic się nie zeruje. Wynik: udane / wszystkie, np. 20/30 dni.
  - Propozycja Claude, niepotwierdzona: dzień bez wpisu to szara kropka; przy celu bez limitu kropki pokazują bieżący miesiąc.
