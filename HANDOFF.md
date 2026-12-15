# HANDOFF.md

Stand: 2026-12-15. Branche `feat/german-layout`, HEAD `3de4724`, Working Tree sauber, alles gepusht. PR #1 bei `TinoN/strong-type` ist **offen**.

## Was die Branche bringt

Zwoelf Commits ueber `main` hinaus, alle German-Layout-Arbeit:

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
| `d918e83` | Doku: CLAUDE.md + HANDOFF.md |
| `7269ca3` | Return-Taste als ein L-foermiger Cap gezeichnet |
| `e140973` | Ein Label auf dem L-Cap |
| `591bbfb` | Doku: Return-Geometrie in HANDOFF.md |
| `22a9b04` | Return als eine Kontur gezeichnet, nicht als gestapelte Rects |
| `7cfe5e6` | Presses uebers physikalische Tasten-Aequivalenz beider Boards mappen (`pressChar`) |
| `3de4724` | Doku: Stand + Tasten-Mapping-Entscheidung in HANDOFF.md |

## Tasten-Mapping (Entscheidung)

Zwei Richtungen, beide noetig: `layoutText()` uebersetzt Prompts ins aktive Board (`;` -> `ö`),
und `pressChar()` uebersetzt **Presses** zurueck: pro physikalischer Position gleiches Keycap,
unterschiedliche
Glyphen (`;` <-> `ö`, `'` <-> `ä`, `[` <-> `ü`, `]` <-> `+`, `y` <-> `z` usw.), abgeleitet aus
`rows[i][2]` beider Layouts. Nur aktiv wenn OS- und Board-Sprache auseinanderliegen
(`osGerman !== isGerman()`); bei gleicher Sprache ist der Weg identity. Eingehängt in
`deck.ts` vor `scene.onKey`, damit kein Scene-Rohchar mehr vom OS durchrutscht.

## Return-Taste (Entscheidung)

Die Rueckgabe ist in beiden Layouts **ein** Element, kein Teil der Zeile:
`layout.enter` traegt pro Teile `[row, breite in Units]`.
Der Renderer zeichnet **ein** `<path>` (eine Kontur durch die Ecken der Teile, `rounded()` rundet
jede Ecke), gruppiert in einem `<g class="modifier">` mit genau einem Klickziel und genau einem
Label auf dem Fuss. Kopf und Fuss sind so ein einziger Keycap, keine zwei uebereinanderliegenden Tasten.

Breiten, damit jede Zeile genau 15 units ergibt:

- DE Zeile 2 (tab): tab 1.5 + 12 Tasten + Kopf 1.5 = 15.
- DE Zeile 3 (caps): caps 1.75 + 12 Tasten + Fuss 1.25 = 15.
- US Zeile 3 (caps): caps 1.75 + 11 Tasten + Return 2.25 = 15.

Der Kopf (1.5u) steht ueber den letzten 1.5u der Zeile, der Fuss (1.25u) ueber den letzten 1.25u -
ein umgekehrtes L, wie am physischen Apple-Board. Vorher war der Fuss 1.25u aber als eigener Cap
gezeichnet und deckelte das `#` ab; jetzt ist alles eine Kontur.

## Verifiziert am 2026-12-15

- `npx tsc --noEmit`: sauber.
- `npm test`: 28/28.
- `npm run test:stage`: 9/9 (222 s), erneut nach `22a9b04` gruen.
- Browser (Chrome, `/?j`): DE-Board zeigt eine L-foermige Rueckgabe, `+` und `#` sichtbar;
  DE-Block-Miner-Warm-up fordert `aö` und nimmt `ö` an; US-Board zeigt `;`/`'` auf Zeile 3 und
  Return bei 2.25u, Warm-up nimmt `a;` an. Keine Konsolen-Fehler.
- Screenshots: deutsches Board zeigt `ß` (nicht `SS`), L-foermige Rueckgabe ueber Zeilen 2-3 umschliesst `+` und `#`, Shift-Breiten 1.25 / 2.75. US-Board unveraendert (`\` auf Zeile 2 bei 1.5u, `continue` auf Zeile 3 bei 2.25u).
- Nach `7cfe5e6` erneut: `npx tsc --noEmit` sauber, `npm test` 28/28. Browser-e2e fuer `pressChar`:
  US-Modus + deutsches OS akzeptiert Press `ö` auf Target `;` (Runde läuft weiter, Streak zaehlt);
  DE-Modus akzeptiert Press `;` auf Target `ö`. Keine Konsolen-Fehler.

## Naechste Schritte

1. **PR #1 reviewen lassen und mergen.** Kein Merge-Kommentar noetig, aber die Branch ist nur lokal geprueft - ein Review-Durchgang fehlt.
2. **Offene Ideen aus der Analyse, noch nicht umgesetzt:**
   - `layoutText()` deckt nur `;` und `/` ab (Prompt-Seite). Die Eingabeseite deckt `pressChar()` jetzt
     fuer alle gepaarten Positionen beider Boards ab; Prompts mit `[`, `]`, `\` brauchen weiterhin keine
     deutsche Entsprechung, weil das Glyph identisch ist.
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