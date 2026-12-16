# 21 (id `einundzwanzig`)

Spielgeld-Kartenspiel gegen den Geber (Computer), je Runde ein frisch gemischtes Blatt aus 52 Karten.

- 2–10 zählen ihren Wert, Bube/Dame/König 10, Ass 1 oder 11.
- Ziehen, Stehen, Verdoppeln (nur mit den ersten zwei Karten; genau eine Karte folgt). Kein Teilen, keine Versicherung.
- Geber zieht bis 16 und steht ab 17 (auch Ass + 6). Hat eine Seite mit zwei Karten 21, endet die Runde sofort.
- „Blatt 21“ (zwei Karten) zahlt 3:2 (2,5 × Einsatz, abgerundet), Sieg 2 ×, Gleichstand Einsatz zurück.
- Erwartungswert mit guter Strategie rund 0,99 (Test per Simulation).
- Bedienung: Knöpfe; Tasten K Karte ziehen, S stehen, V verdoppeln, Enter geben.
- Stand: `{ einsatz, runde: { nr, einsatz, deck[52], aktionen['k'|'s'|'v'] } }`, der Tisch wird daraus nachgerechnet.
- Buchung genau einmal je Rundennummer (`ctx.speicher`); „Neu“ gibt die offene Runde auf.
