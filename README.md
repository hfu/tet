# tet — test equal tiles

A minimal test site for **EqualTiles**, Kenji Yoshida's tiling of the Earth
with HEALPix equal-area cells, one PMTiles archive per base face.

The page renders the public EqualTiles bundles with the
[`@ortho-earth/globe`](https://www.npmjs.com/package/@ortho-earth/globe)
engine (version 2.5.1, pinned). Tiles are read over HTTP Range requests;
no tile server and no API key are involved.

- Basemap: `https://tiles.equaltiles.org/osm-world-base/` (MVT edition, with place names; the MLT edition `osm-world-base-mlt` cannot be decoded by @ortho-earth/core 2.5.1, whose EqualTiles reader always decodes as MVT)
- Terrain: `https://tiles.equaltiles.org/dem-world/`

The wiring follows Yoshida's own demo app (`apps/unmap-equaltiles` in the
[ortho-earth monorepo](https://github.com/kenjiyoshidahome2026-bit/ortho-earth)),
reduced to the minimum. The engine's built-in EqualTiles style is used.

EqualTiles specification and data catalog:
<https://github.com/kenjiyoshidahome2026-bit/equaltiles> ·
<https://equaltiles.org/>

## Build

Sources are in `src/`; the entry page is `index.html` at the root.

```sh
npm install
npm run build   # writes a single self-contained docs/index.html
npm run dev     # local development server
```

The build uses Vite with the single-file plugin, so `docs/index.html`
carries the page's own JS and CSS inline. The engine's worker scripts
and lazy-loaded chunks cannot be inlined; they are emitted as separate
`.js` files next to `index.html` in `docs/` and served from there.

The site is hosted with GitHub Pages from the `docs/` folder of the
`main` branch: <https://hfu.github.io/tet/>

## Data attribution

- Vector tiles: © OpenStreetMap contributors, available under the
  [Open Database License (ODbL)](https://www.openstreetmap.org/copyright).
- Elevation tiles: the attribution text of the bundle's own `index.json`
  applies (shown on the page; sources include Smart Maps GEL (CC0),
  GEBCO, Copernicus WorldDEM-30, and GSI elevation tiles DEM10B).
  The page carries a constant copy of that text so engine startup does
  not wait on the catalog; the catalog is read in parallel and, if its
  wording has moved on, the page shows the catalog's text in a note.

## License

GPL-3.0-or-later. The `@ortho-earth/globe` engine is GPL-3.0, so the
JavaScript of this page is published under the GPL as well. See
[LICENSE](LICENSE) for the full text.
