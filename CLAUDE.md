# CLAUDE.md

Aktueller Arbeitsstand: siehe HANDOFF.md

## Fakten

- **Repo:** `strong-type`, TypeScript-Tippspiel (24 Mini-Games in einer Journey). Vite 8 + Cloudflare Workers (wrangler), Node >= 24, Tests mit `node --test`.
- **Doku-Landkarte:** `README.md` (Ueberblick, Quick Start), `docs/development.md` (Adapter-Contract, Storage, Deployment, Release-Checkliste), `TEST-TOMORROW.md` (German-Layout-Testanleitung). Nicht duplizieren, nur verlinken.
- **Ports:** `127.0.0.1:8787` = wrangler-dev-App. `127.0.0.1:9224` = chrome-devtools-axi-Bridge, **nicht** die App.
- **Dev-Server baut einmalig, kein Watch.** `npm run dev` = `npm run migrate && vite build --mode harness ... && wrangler dev`. Src-Aenderungen brauchen Restart oder manuellen Rebuild.
- **Harness-Umgehung:** Der Dev-Build laeuft mit `--mode harness` und zeigt ohne Query-String die Entwickler-Weiche statt dem Spiel. Jeder Query-String (`/?x=1`) schaltet auf das echte Spiel.

## Deutsches Layout (QWERTZ)

- **Erkennung:** automatisch ueber `navigator.languages` (`/^de(-|$)/i`), manuell ueberschreibbar per `localStorage`-Schluessel `strong-type-layout` (`'de'` / `'us'`). Umschalter + Badge in der Stage.
- **Physische Erkennung:** Discriminator-Tasten ueber `event.code` (`Semicolon`, `Quote`, `BracketLeft`) - die Taste zaehlt, nicht das Label.
- **`layoutText()`** in `src/keyboard.ts` mappt US-Prompt-Zeichen auf deutsche Tasten: `;` -> `ö`, `/` -> `ß`. Prompts werden US-weit geschrieben; der deutsche Drill unterrichtet dieselbe Fingerposition auf der deutschen Taste.
- **`pressChar()`** in `src/keyboard.ts` macht das rueckwaerts: Presses werden ueber die physikalische Tasten-Aequivalenz beider Boards in die Glyphe des aktiven Boards uebersetzt (z. B. `ö` -> `;` im US-Modus), eingehaengt in `deck.ts` vor `scene.onKey`. Entscheidung + Details: HANDOFF.md, Abschnitt "Tasten-Mapping".
- **Rasterbreite:** Deutsche Rows folgen dem physischen Apple-Board (links 1.25u Shift, ISO-Return als **eine hohe Taste** ueber Tab- und Caps-Zeile, rechts 2.75u). Die Return-Teile stehen in `layout.enter` als `[row, breite in Units]`; der Renderer zieht daraus **eine** Kontur (`rounded()`), nicht mehrere Rects.
- **`cap()`** laesst `ß` durch, weil `'ß'.toUpperCase()` = `SS` ist und keine Taste `SS` traegt.
- **Sprite-Sheets:** `blocks.png` ist ein 320x64-Sheet (10 Spalten x 2 Zeilen, 32x32 pro Zelle). Buchstaben nutzen eine 5x7-Pixel-Schrift, jedes Font-Pixel wird als 3x3 echte Pixel gezeichnet, Glyph-Origin (9, 6) in der Zelle. Spalte 3 ist `;` (US) bzw. `ö` (Deutsch). Deutsch braucht ein eigenes `blocks-de.png`; `mine.css` waehlt per `.block-mine.de`.
- **Index-Muster fuer Sheets:** `background: url(sheet) 0 0 / 1000% 200%` plus `backgroundPositionX = 100 * sheet.indexOf(key) / (sheet.length - 1) + '%'`.

## Fallstricke

- **`ink_of`-Reihenfolge** (Block-Miner-Sheet-Generierung): `draw(blank(original), glyph, ink_of(original))` wertet `blank(original)` zuerst aus und veraendert `original` inplace. Ink immer vorher berechnen.
- **Leere Zeile im Bitmap** laesst den Glyphen klein wirken; `ö` braucht eine volle 7-Zeilen-Form.
- **`chrome-devtools-axi eval`**: `setItem` + `reload` in einem Aufruf greift nicht. Getrennte Aufrufe mit Sleep dazwischen, dann verifizieren.
- **SVG-Koordinaten:** Keyboard hat `viewBox="0 0 750 312"`, Keys sind `<rect class="cap">` mit `width: units * 48`, `height: 43`, bei `y = 8 + row * 48`.

## Entscheidungen

- **Fork-Branch + PR statt Direkt-Commit:** Standard-Flow, weil kein Push-Zugriff auf das Original-Repo. Branch `feat/german-layout`, PR #1 bei `TinoN/strong-type`.
- **Deutsche Rows am physischen Board orientieren**, nicht an der US-Breite: Quality/Robustheit vor Dev-Kosten (Nutzer-Praeferenz aus `CLAUDE.md` des Elternprojekts).
- **Eigenes `blocks-de.png` statt JS-Sprite-Cutting:** Eine deutsche Sheet-Variante ist einfacher als eine Laufzeit-Umbiegung der Sheet-Spalten.