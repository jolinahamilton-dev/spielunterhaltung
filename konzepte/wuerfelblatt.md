# Würfelblatt (id `wuerfelblatt`)

Eigenes Würfelspiel mit Spielgeld: ein Einsatz je Partie, elf Runden, elf Felder, jedes genau einmal.

- Je Runde bis zu drei Würfe mit fünf Würfeln; Würfel festhalten durch Antippen (Tasten 1–5, W würfelt).
- Felder: Kleine Augen (Summe 1–3), Große Augen (Summe 4–6), Zwei Paare (20), Trio (3 gleiche: Summe), Quartett (40), Volles Haus (30), Stufen (4 in Folge: 25), Leiter (5 in Folge: 40), Parade (alle gerade oder ungerade: 30), Fünferpack (60), Freistil (Summe). Höchstens 350 Punkte.
- Auszahlung (Einsatz × Faktor, abgerundet): ab 325: 2,5 · ab 300: 1,6 · ab 275: 1,3 · ab 250: 0,9 · ab 220: 0,7 · ab 200: 0,5 · ab 175: 0,4 · darunter 0. Tabelle steht im Spiel.
- Erwartungswert: vorausschauende einfache Strategie rund 0,95; rechnerisch punkte-optimales Spiel rund 1,01 (einmalig per dynamischer Programmierung ermittelt).
- Zufall: seeded, Generatorzustand im Stand (Neuladen ändert keinen Wurf).
- Stand: `{ einsatz, partie: { nr, einsatz, seed, rng[4], wuerfel[5], halten[5], wurf, felder } }`, streng geprüft.
- Buchung genau einmal je Partienummer (`ctx.speicher`); „Neu“ gibt die offene Partie auf.
