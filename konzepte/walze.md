# Walze

Reines Spielgeld. Drei Walzen mit je einer sichtbaren Reihe (keine Nachbarsymbole, keine Beinahe-Treffer).

- Symbole je Walze (Gewicht von 20): Tropfen 7, Blatt 5, Mond 4, Stern 3, Krone 1; Walzen unabhängig.
- Auszahlung (Vielfaches des Einsatzes): drei gleiche 5 / 10 / 20 / 50 / 200; genau zwei Tropfen 1 (Einsatz zurück).
- Erwartungswert exakt 7706/8000 = 96,3 % (Test zählt alle 8000 Fälle auf).
- Ablauf: würfeln, buchen, speichern, dann 500 ms Drehung (alle Walzen halten gleichzeitig). Kein Autoplay, gehaltene Taste löst nur eine Runde aus.
- Stand: `{ einsatz, letzte: { einsatz, walzen: [a,b,c] } | null, seed, rng }`.
