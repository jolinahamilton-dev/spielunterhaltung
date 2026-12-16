# Höher oder tiefer (id `hoeher-tiefer`)

Spielgeld-Kartenspiel. Ein gemischtes Blatt aus 52 Karten je Runde; 2 ist die niedrigste, Ass die höchste Karte.

- Einsatz wählen, erste Karte liegt offen, Topf = Einsatz. Tipp „höher“ oder „tiefer“.
- Treffer: Topf × Faktor. Faktor = (höhere + tiefere Karten) / passende Karten im Restblatt, auf 2 Stellen abgerundet (fair, Erwartungswert je Tipp 0,99–1,00).
- Gleichstand (gleicher Wert): Topf bleibt unverändert, weiter geht es mit der neuen Karte.
- Daneben: Einsatz verloren. „Münzen sichern“ geht jederzeit; ausgezahlt wird der abgerundete Topf.
- Ein Tipp ohne passende Karte im Rest ist gesperrt. Blatt leer oder Topf ab 1 000 000: automatisch gesichert.
- Bedienung: Knöpfe; Tasten Pfeil hoch/runter, S sichern, Enter Runde beginnen.
- Stand: `{ einsatz, runde: { nr, einsatz, deck[52], tipps['h'|'t'], gesichert } }`, alles Weitere wird nachgerechnet.
- Rundennummer in `ctx.speicher` (`runde`, `abgerechnet`): jede Runde wird genau einmal gebucht. „Neu“ gibt die offene Runde auf (Auszahlung 0).
- Tests: Faktoren, Gleichstand, Erwartungswert, Stand-Prüfung, keine Doppelbuchung.
