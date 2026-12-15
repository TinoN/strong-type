# HANDOFF.md

Stand: 2026-12-15. Branche `feat/german-layout`, HEAD `dc54860`, Working Tree sauber, alles gepusht. PR #1 bei `TinoN/strong-type` ist **offen**.

## Was die Branche bringt

Sieben Commits ueber `main` hinaus, alle German-Layout-Arbeit:

| Commit | Inhalt |
| --- | --- |
| `a697810` | Layout-Erkennung, US- + Deutsches Layout, Finger-Zonen |
| `f702fd0` | Test-Anleitung (`TEST-TOMORROW.md`) |
| `ab031cd` | Query-String umgeht die Harness-Weiche |
| `876cff9` | Doku dazu |
| `1882b2c` | Deutsche Tastenbreiten am physischen Apple-Board |
| `90f7529` | Deutsches Layout in Beat-Jump-Glyphen, Ink-Turf-Raster, Skill-Reihen |
| `4c06196` | `blocks-de.png` fuer Block Miner (`ö` statt `;` in Spalte 3) |
| `dc54860` | Hohe ISO-Return-Taste und `ß`-Cap |

## Verifiziert am 2026-12-15

- `npx tsc --noEmit`: sauber.
- `npm test`: 28/28.
- `npm run test:stage`: 9/9 (221 s).
- Screenshots: deutsches Board zeigt `ß` (nicht `SS`), hohe `continue`-Taste ueber Zeilen 2-3, Shift-Breiten 1.25 / 2.75. US-Board unveraendert (`\` auf Zeile 2 bei 1.5u, `continue` auf Zeile 3 bei 2.25u).

## Naechste Schritte

1. **PR #1 reviewen lassen und mergen.** Kein Merge-Kommentar noetig, aber die Branch ist nur lokal geprueft - ein Review-Durchgang fehlt.
2. **Offene Ideen aus der Analyse, noch nicht umgesetzt:**
   - `layoutText()` deckt nur `;` und `/` ab. Andere US-Zeichen in Prompts (z. B. `[`, `]`, `\`) haben keine deutsche Entsprechung und werden nicht geprueft.
   - Block-Miner-`layers`-Array (`['slsl', 'a;a;', 'ghgh', 'ded', 'kik']`) ist fest; neue Level brauchen manuelle Pflege.
   - `blocks-de.png` wurde von einem Wegwerf-Skript `/tmp/gen-blocks-de.py` erzeugt, das **nicht** im Repo liegt. Bei einer neuen Sheet-Variante das Skript neu anlegen oder den Weg dokumentieren.
3. **Diverses:** `TEST-TOMORROW.md` ist eine Ueberleitungs-Notiz aus der deutschen Arbeit und kann nach dem Merge geloescht werden.

## Befehle

```sh
npm run dev        # Dev-Server, baut einmalig, kein Watch -> bei Src-Aenderung neu starten
npm test           # Build + 28 Unit-Tests
npm run test:stage # Build + 9 e2e-Tests (Chrome, 4 Fenstergroessen)
npm run check      # tsc --noEmit + npm test + wrangler deploy --dry-run
```

## Arbeitsweise (von dir gelernt)

- Weniger nachdenken, mehr handeln: Der Nutzer will keine Endlosschleifen aus "ich ueberdenke das nochmal".
- Erst die Analyse festhalten, dann den Server neu starten - nicht per `curl`/`grep` verifizieren, wenn ein Screenshot reicht.
- Bei UI-Bugs: Screenshot machen und Pixel fur Pixel pruefen, nicht nur den Code lesen.