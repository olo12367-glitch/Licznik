# 30 Dni dla Siebie (repo: Licznik)

Minimalistyczny tracker nawyków na Androida. Interfejs po polsku, dane lokalnie, bez konta.

## Zasady pracy
- **Aplikację budujemy dopiero, gdy użytkownik napisze „robimy”.** Nigdy z własnej inicjatywy.
- Po zrobieniu etapu: od razu push na GitHub i aktualizacja tego pliku.
- Odpowiedzi krótkie: decyzje, problemy, wyniki. Bez pytań o oczywistości.
- Żadnych atrap: każdy przycisk ma działać.

## Stan
- [x] Etap 0: działająca makieta 0.2 w `makieta/`
- [ ] Etapy 1-7: `docs/ETAPY.md` (czekają na „robimy”)

## Makieta
- `logic.js`: czysta logika bez UI, wzorzec dla `src/domain/`. `app.js`: ekrany. `index.html`: style.
- Testy: `node --test makieta/logic.test.js`. Podgląd: otwórz `makieta/index.html` (ikony wymagają internetu).
- Ikony: Material Design Icons, te same nazwy co `MaterialCommunityIcons` w Expo.

## Reguły domenowe
- Jeden model: `goals[]` + `entries[goalId][RRRR-MM-DD] = { s?: 'ok'|'fail', v?: liczba }`. Statusy i statystyki są zawsze wyliczane, nigdy zapisywane.
- Cele tak/nie: kliknięcie zawsze pyta „Udało się” / „Nie udało się”, nigdy nie zalicza dnia samo.
  - **Seria** (`streak` dla „nie robię”, `check` dla „robię”): potknięcie zeruje licznik, nie historię. W `streak` minione dni bez wpisu liczą się jako udane, w `check` przerywają serię.
  - **Kropki** (`dots`): zielona, czerwona, szara bez wpisu. Nic się nie zeruje, wynik np. 20/30 dni. Bez limitu (lub powyżej 100 dni) widać bieżący miesiąc.
- Cele liczbowe (`limit`, `target`, `phone`, `custom`): `period` = `day` | `week` (pn-nd) | `month`. Wpisuje się wartość dnia, aplikacja sumuje okres.
  - Limit: przekroczenie od razu daje niepowodzenie, sukces zapada po końcu okresu. Cel „co najmniej”: niepełny tydzień lub miesiąc na początku i końcu nie jest porażką.
- Czas zapisujemy w minutach, pokazujemy jako „1 h 20 min”, limit podaje się w godzinach i minutach.
- Media społecznościowe (`phone`): jeden cel z łącznym czasem, bez podziału na aplikacje.
- Restart ustawia `restartAt`; historia zostaje. Kamienie 7/14/30/60/90: seria w dniach, w kropkach liczba udanych dni.
- Pochwały: krótkie po każdym sukcesie (losowe, bez powtórki), pełny ekran przy kamieniach, połowie i końcu celu. Po niepowodzeniu wsparcie, nigdy nagana. Można wyłączyć w Ustawieniach. Teksty bez form zależnych od płci.
- Daty to lokalne `RRRR-MM-DD`, nigdy `toISOString()`.

## Wygląd
Tło #070b0a, kafelki #121817, zieleń #2fdc78, przyciski #22cc69. Cele dotykowe min. 48 px, główne przyciski 56 px na dole.

## Ustalenia do wdrożenia (makieta 0.2 jeszcze ich nie ma)
Użytkownik zbiera uwagi. Nie zmieniać makiety, dopóki o to nie poprosi.
- Własny typ: brakuje wyboru sposobu liczenia. Dodać **Seria** (potknięcie zeruje licznik) albo **Kropki** (nic się nie zeruje), tak jak w celach tak/nie.
  - Propozycja Claude, niepotwierdzona: przy limicie tygodniowym lub miesięcznym jedna kropka to jeden tydzień lub miesiąc.
- Cele liczbowe dzienne (np. maks. 2 kawy, 1 h mediów społecznościowych): wpisuje się ilość, ale zamiast paska postępu kafelek pokazuje kropki. Dzień w limicie zielony, przekroczony czerwony.
  - Propozycja Claude, niepotwierdzona: dzisiejsza ilość zostaje jako liczba nad kropkami (np. 1 / 2 kawy); przy limicie tygodniowym i miesięcznym pasek sumy zostaje, bo pokazuje, ile jeszcze można.
