# Glücksrad

Reines Spielgeld. 25 gleich große Segmente, man setzt auf eine Farbe und dreht.

- Blau 12 Segmente (×2), Orange 8 (×3), Grün 4 (×6), Violett 1 (×24). Jede Farbe hat damit exakt 24/25 = 96 % Erwartungswert.
- Faktor steht in jedem Segment (Farbe nie alleinige Information), bei Mustern zusätzlich Symbole.
- Ergebnis: gleichverteiltes Segment aus seeded Zufall; 700 ms auslaufende Drehung.
- Bedienung: Farbknöpfe (auch Pfeiltasten), Knopf „Drehen“.
- Stand: `{ einsatz, farbe, letzte: { einsatz, farbe, segment } | null, seed, rng }`.
