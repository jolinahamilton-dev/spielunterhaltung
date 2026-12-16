# Kugelfall

Reines Spielgeld. Nagelbrett mit 8 Reihen und 9 Fächern; man wählt eine von 9 Abwurfstellen.

- Je Reihe geht die Kugel eine halbe Fachbreite nach links oder rechts (je 1/2), an der Wand immer nach innen.
- Fächer (Faktor): 2,6 · 0 · 0,8 · 1,8 · 0 · 1,8 · 0,8 · 0 · 2,6.
- Die Abwurfstelle ändert die Verteilung; Erwartungswert je Stelle zwischen 95,9 % und 99,8 % (Test zählt alle 256 Wege je Stelle auf).
- Die Chance je Fach wird für die gewählte Stelle angezeigt.
- Bedienung: Abwurfknöpfe (auch Pfeiltasten), Knopf „Fallen lassen“.
- Stand: `{ einsatz, stelle, letzte: { einsatz, stelle, wege: [0|1 × 8] } | null, seed, rng }`.
