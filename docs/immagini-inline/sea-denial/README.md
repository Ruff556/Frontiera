# Frontiera · Sea denial · matrice comparativa

## File

- `matrice.json`: fonte modificabile. Per ogni caso conserva il rapporto di forze e, per tutte e cinque le dimensioni, rilevanza, qualificazione, motivazione e rinvii all'articolo, ai dossier o alla verifica comparativa.
- `render.mjs`: genera l'originale SVG, la prova PNG e il WebP lossless da 2400 × 1841 px. L'originale incorpora Archivo dalla dipendenza già presente nel sito; la sua licenza OFL è in `node_modules/@fontsource/archivo/LICENSE`. Nessuna generazione d'immagini tramite modelli.
- `matrice-sea-denial.svg`: originale vettoriale.
- `src/immagini/strategia/sea-denial/matrice-confronto-storico.webp`: versione per l'inline 4/4. La riga Ucraina ha un filetto editoriale, ma le celle usano gli stessi colori di tutti gli altri casi.

## Rigenerare

I comandi seguenti partono dalla radice del repository. Installare prima le dipendenze esistenti con `npm ci`. Per il solo originale vettoriale non serve Chromium:

```sh
node docs/immagini-inline/sea-denial/render.mjs --svg-only
```

Per ottenere anche PNG e WebP usare Node.js 22+ e ImageMagick (`convert` nel PATH):

```sh
npx playwright install chromium
node docs/immagini-inline/sea-denial/render.mjs
cp docs/immagini-inline/sea-denial/matrice-sea-denial.webp src/immagini/strategia/sea-denial/matrice-confronto-storico.webp
```

Si può usare un eseguibile Chromium già installato via `CHROMIUM=/percorso/chromium node docs/immagini-inline/sea-denial/render.mjs`. L'esportazione raster verifica che i testi restino entro gli ingombri previsti. È possibile passare il percorso del dataset e il prefisso d'uscita come argomenti allo script. Le voci della matrice sono nel JSON; i colori e l'impaginazione sono nello script.

## Lettura e scelte di attribuzione

Le intestazioni abbreviate indicano, nell'ordine: estensione geografica, persistenza temporale, effetti funzionali, riproducibilità delle capacità e onere economico per chi esercita la contestazione. Il rapporto di forze è descritto, non valutato cromaticamente. La scala ordina il peso di una dimensione **nel caso**, non forza, successo o risorse in termini assoluti. I livelli non vanno sommati. «≈» circoscrive il perimetro di un giudizio senza modificarne l'intensità; «?» significa che non è attribuibile alcun livello.

La revisione recepisce il controllo editoriale di Ruby. Il confronto con la prova precedente modifica cinque celle: Bab el-Mandeb (persistenza media senza qualificazione), Guerra delle petroliere (estensione alta, rinnovo non attribuibile), Sri Lanka (estensione media) e Ucraina (estensione alta, con riscontro circoscritto). Le motivazioni analitiche e i riferimenti di tutte le attribuzioni restano nel dataset.

L'articolo di riferimento è fissato al commit indicato nel dataset.
